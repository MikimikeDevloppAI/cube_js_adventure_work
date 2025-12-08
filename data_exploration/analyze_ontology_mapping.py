"""
AdventureWorks - Analyse du Mapping Ontologie vs Donnees
=========================================================

Ce script analyse les donnees generees et compare avec l'ontologie
pour identifier les differences et generer les corrections.

Output:
- Rapport d'analyse detaille
- Fichier de corrections pour l'ontologie
- Formules KPI corrigees
"""

import os
import pandas as pd
import json
from datetime import datetime
from typing import Dict, List, Tuple

# =============================================================================
# CONFIGURATION
# =============================================================================

DATA_DIR = os.path.join(os.path.dirname(__file__), "raw_data")
OUTPUT_DIR = os.path.dirname(__file__)
ONTOLOGY_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "ontology")

# =============================================================================
# MAPPINGS ATTENDUS ONTOLOGIE -> DONNEES
# =============================================================================

# Mapping des classes de l'ontologie vers les tables de donnees
ONTOLOGY_CLASS_TO_TABLE = {
    # Person Domain
    "aw:Person": "Person.Person",
    "aw:Address": "Person.Address",
    "aw:AddressType": "Person.AddressType",
    "aw:StateProvince": "Person.StateProvince",
    "aw:CountryRegion": "Person.CountryRegion",
    "aw:BusinessEntity": "Person.BusinessEntity",

    # HR Domain
    "aw:Employee": "HumanResources.Employee",
    "aw:Department": "HumanResources.Department",
    "aw:Shift": "HumanResources.Shift",

    # Production Domain
    "aw:Product": "Production.Product",
    "aw:ProductCategory": "Production.ProductCategory",
    "aw:ProductSubcategory": "Production.ProductSubcategory",
    "aw:ProductModel": "Production.ProductModel",
    "aw:ProductInventory": "Production.ProductInventory",
    "aw:Location": "Production.Location",
    "aw:WorkOrder": "Production.WorkOrder",
    "aw:BillOfMaterials": "Production.BillOfMaterials",
    "aw:ScrapReason": "Production.ScrapReason",
    "aw:UnitMeasure": "Production.UnitMeasure",

    # Purchasing Domain
    "aw:Vendor": "Purchasing.Vendor",
    "aw:PurchaseOrder": "Purchasing.PurchaseOrderHeader",
    "aw:PurchaseOrderLine": "Purchasing.PurchaseOrderDetail",
    "aw:ShipMethod": "Purchasing.ShipMethod",

    # Sales Domain
    "aw:Customer": "Sales.Customer",
    "aw:Store": "Sales.Store",
    "aw:SalesOrder": "Sales.SalesOrderHeader",
    "aw:SalesOrderLine": "Sales.SalesOrderDetail",
    "aw:SalesPerson": "Sales.SalesPerson",
    "aw:SalesTerritory": "Sales.SalesTerritory",
    "aw:SpecialOffer": "Sales.SpecialOffer",
    "aw:Currency": "Sales.Currency",
    "aw:CreditCard": "Sales.CreditCard",
}

# Mapping des proprietes de l'ontologie vers les colonnes
ONTOLOGY_PROPERTY_TO_COLUMN = {
    # Person
    "aw:firstName": "FirstName",
    "aw:lastName": "LastName",
    "aw:middleName": "MiddleName",
    "aw:emailAddress": "EmailAddress",

    # Address
    "aw:addressLine1": "AddressLine1",
    "aw:addressLine2": "AddressLine2",
    "aw:city": "City",
    "aw:postalCode": "PostalCode",

    # Employee
    "aw:jobTitle": "JobTitle",
    "aw:hireDate": "HireDate",
    "aw:birthDate": "BirthDate",
    "aw:gender": "Gender",
    "aw:vacationHours": "VacationHours",
    "aw:sickLeaveHours": "SickLeaveHours",

    # Product
    "aw:productName": "Name",
    "aw:productNumber": "ProductNumber",
    "aw:color": "Color",
    "aw:size": "Size",
    "aw:weight": "Weight",
    "aw:listPrice": "ListPrice",
    "aw:standardCost": "StandardCost",
    "aw:safetyStockLevel": "SafetyStockLevel",
    "aw:reorderPoint": "ReorderPoint",

    # Orders
    "aw:orderNumber": "SalesOrderNumber / PurchaseOrderID",
    "aw:orderDate": "OrderDate",
    "aw:dueDate": "DueDate",
    "aw:shipDate": "ShipDate",
    "aw:status": "Status",
    "aw:totalDue": "TotalDue",
    "aw:subTotal": "SubTotal",
    "aw:taxAmount": "TaxAmt",
    "aw:freight": "Freight",

    # Order Lines
    "aw:quantity": "OrderQty",
    "aw:unitPrice": "UnitPrice",
    "aw:lineTotal": "LineTotal",
    "aw:discount": "UnitPriceDiscount",

    # Sales Territory
    "aw:territoryName": "Name",
    "aw:salesQuota": "SalesQuota",
    "aw:salesYTD": "SalesYTD",

    # Vendor
    "aw:vendorName": "Name",
    "aw:creditRating": "CreditRating",
    "aw:activeFlag": "ActiveFlag",

    # Work Order
    "aw:scrappedQty": "ScrappedQty",
    "aw:stockedQty": "StockedQty",
}


# =============================================================================
# DATA LOADER
# =============================================================================

def load_all_csv_data() -> Dict[str, pd.DataFrame]:
    """Charge tous les fichiers CSV generes"""
    data = {}

    if not os.path.exists(DATA_DIR):
        print(f"[ERROR] Dossier non trouve: {DATA_DIR}")
        return data

    for filename in os.listdir(DATA_DIR):
        if filename.endswith('.csv'):
            filepath = os.path.join(DATA_DIR, filename)
            # Convertir nom fichier en format table
            table_name = filename.replace('.csv', '').replace('_', '.')
            data[table_name] = pd.read_csv(filepath)

    print(f"[OK] {len(data)} tables chargees")
    return data


# =============================================================================
# ANALYSE DES COLONNES
# =============================================================================

def analyze_table_columns(data: Dict[str, pd.DataFrame]) -> Dict[str, Dict]:
    """Analyse detaillee de chaque table et ses colonnes"""

    analysis = {}

    for table_name, df in data.items():
        table_info = {
            'row_count': len(df),
            'columns': {},
            'primary_key_candidates': [],
            'foreign_key_candidates': []
        }

        for col in df.columns:
            col_info = {
                'original_name': col,
                'dtype': str(df[col].dtype),
                'non_null_count': df[col].notna().sum(),
                'null_count': df[col].isna().sum(),
                'null_pct': round(df[col].isna().mean() * 100, 2),
                'unique_count': df[col].nunique(),
                'is_unique': df[col].nunique() == len(df),
                'sample_values': df[col].dropna().head(3).tolist()
            }

            # Stats pour colonnes numeriques
            if df[col].dtype in ['int64', 'float64']:
                col_info['min'] = df[col].min()
                col_info['max'] = df[col].max()
                col_info['mean'] = round(df[col].mean(), 2)
                col_info['sum'] = df[col].sum()

            # Detecter les cles primaires potentielles
            if col.endswith('ID') and col_info['is_unique'] and col_info['null_count'] == 0:
                table_info['primary_key_candidates'].append(col)

            # Detecter les cles etrangeres potentielles
            if col.endswith('ID') and not col_info['is_unique']:
                table_info['foreign_key_candidates'].append(col)

            table_info['columns'][col] = col_info

        analysis[table_name] = table_info

    return analysis


def find_ontology_mismatches(analysis: Dict[str, Dict]) -> Dict:
    """Compare l'analyse des donnees avec l'ontologie"""

    mismatches = {
        'missing_tables': [],  # Tables dans l'ontologie mais pas dans les donnees
        'extra_tables': [],    # Tables dans les donnees mais pas dans l'ontologie
        'column_issues': [],   # Colonnes mal mappees ou manquantes
        'property_corrections': [],  # Corrections de proprietes
        'new_properties_needed': []  # Nouvelles proprietes a ajouter
    }

    # Tables presentes dans les donnees
    data_tables = set(analysis.keys())

    # Tables attendues par l'ontologie
    ontology_tables = set(ONTOLOGY_CLASS_TO_TABLE.values())

    # Tables manquantes dans les donnees
    for ont_class, table in ONTOLOGY_CLASS_TO_TABLE.items():
        normalized_table = table.replace('.', '_')
        found = False
        for dt in data_tables:
            if dt.replace('.', '_') == normalized_table or dt == table:
                found = True
                break
        if not found:
            mismatches['missing_tables'].append({
                'ontology_class': ont_class,
                'expected_table': table
            })

    # Tables supplementaires dans les donnees (non mappees)
    for dt in data_tables:
        found = False
        for table in ontology_tables:
            if dt.replace('_', '.') == table or dt == table.replace('.', '_'):
                found = True
                break
        if not found:
            mismatches['extra_tables'].append(dt)

    # Analyser les colonnes de chaque table
    for table_name, table_info in analysis.items():
        for col_name, col_info in table_info['columns'].items():
            # Verifier si la colonne est mappee dans l'ontologie
            mapped = False
            for ont_prop, expected_col in ONTOLOGY_PROPERTY_TO_COLUMN.items():
                if col_name in expected_col or expected_col == col_name:
                    mapped = True
                    break

            # Si colonne importante non mappee
            if not mapped and not col_name.endswith('ID') and col_name not in ['rowguid', 'ModifiedDate']:
                mismatches['new_properties_needed'].append({
                    'table': table_name,
                    'column': col_name,
                    'dtype': col_info['dtype'],
                    'sample': col_info['sample_values']
                })

    return mismatches


# =============================================================================
# ANALYSE DES COLONNES REELLES
# =============================================================================

def generate_real_column_mapping(analysis: Dict[str, Dict]) -> Dict:
    """Genere le mapping reel des colonnes basé sur les donnees"""

    mapping = {
        'tables': {},
        'all_columns': {},
        'kpi_formulas': {}
    }

    for table_name, table_info in analysis.items():
        schema, name = table_name.split('.') if '.' in table_name else ('', table_name)

        mapping['tables'][table_name] = {
            'schema': schema,
            'name': name,
            'row_count': table_info['row_count'],
            'columns': list(table_info['columns'].keys()),
            'primary_keys': table_info['primary_key_candidates'],
            'foreign_keys': table_info['foreign_key_candidates']
        }

        for col_name, col_info in table_info['columns'].items():
            full_col = f"{table_name}.{col_name}"
            mapping['all_columns'][full_col] = {
                'table': table_name,
                'column': col_name,
                'dtype': col_info['dtype'],
                'is_numeric': col_info['dtype'] in ['int64', 'float64'],
                'is_key': col_name.endswith('ID'),
                'stats': {
                    'min': col_info.get('min'),
                    'max': col_info.get('max'),
                    'sum': col_info.get('sum'),
                    'mean': col_info.get('mean')
                } if col_info['dtype'] in ['int64', 'float64'] else None
            }

    return mapping


# =============================================================================
# GENERATION DES FORMULES KPI CORRIGEES
# =============================================================================

def generate_corrected_kpi_formulas(analysis: Dict[str, Dict], data: Dict[str, pd.DataFrame]) -> Dict:
    """Genere les formules KPI corrigees basees sur les vraies colonnes"""

    kpis = {
        'sales': {},
        'production': {},
        'purchasing': {},
        'hr': {},
        'customer': {},
        'inventory': {},
        'financial': {}
    }

    # ==== SALES KPIs ====
    if 'Sales.SalesOrderHeader' in data:
        soh = data['Sales.SalesOrderHeader']
        sod = data.get('Sales.SalesOrderDetail', pd.DataFrame())

        kpis['sales'] = {
            'S001_TotalRevenue': {
                'formula': 'SUM(Sales.SalesOrderHeader.TotalDue)',
                'real_columns': ['Sales.SalesOrderHeader.TotalDue'],
                'calculation': f"SUM(TotalDue) = {soh['TotalDue'].sum():,.2f}",
                'sql': 'SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader'
            },
            'S002_RevenueYTD': {
                'formula': "SUM(Sales.SalesOrderHeader.TotalDue) WHERE YEAR(OrderDate) = YEAR(GETDATE())",
                'real_columns': ['Sales.SalesOrderHeader.TotalDue', 'Sales.SalesOrderHeader.OrderDate'],
                'sql': "SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader WHERE YEAR(OrderDate) = YEAR(GETDATE())"
            },
            'S005_AverageOrderValue': {
                'formula': 'SUM(Sales.SalesOrderHeader.TotalDue) / COUNT(DISTINCT Sales.SalesOrderHeader.SalesOrderID)',
                'real_columns': ['Sales.SalesOrderHeader.TotalDue', 'Sales.SalesOrderHeader.SalesOrderID'],
                'calculation': f"AVG = {soh['TotalDue'].sum() / len(soh):,.2f}",
                'sql': 'SELECT SUM(TotalDue) / COUNT(DISTINCT SalesOrderID) FROM Sales.SalesOrderHeader'
            },
            'S008_RevenueByTerritory': {
                'formula': 'SUM(Sales.SalesOrderHeader.TotalDue) GROUP BY Sales.SalesOrderHeader.TerritoryID',
                'real_columns': ['Sales.SalesOrderHeader.TotalDue', 'Sales.SalesOrderHeader.TerritoryID'],
                'sql': 'SELECT TerritoryID, SUM(TotalDue) FROM Sales.SalesOrderHeader GROUP BY TerritoryID'
            },
            'S011_TotalOrders': {
                'formula': 'COUNT(DISTINCT Sales.SalesOrderHeader.SalesOrderID)',
                'real_columns': ['Sales.SalesOrderHeader.SalesOrderID'],
                'calculation': f"COUNT = {len(soh):,}",
                'sql': 'SELECT COUNT(DISTINCT SalesOrderID) FROM Sales.SalesOrderHeader'
            },
            'S013_TotalUnitsSold': {
                'formula': 'SUM(Sales.SalesOrderDetail.OrderQty)',
                'real_columns': ['Sales.SalesOrderDetail.OrderQty'],
                'calculation': f"SUM = {sod['OrderQty'].sum():,}" if len(sod) > 0 else "N/A",
                'sql': 'SELECT SUM(OrderQty) FROM Sales.SalesOrderDetail'
            },
            'S025_GrossProfit': {
                'formula': 'SUM(Sales.SalesOrderDetail.LineTotal) - SUM(Sales.SalesOrderDetail.OrderQty * Production.Product.StandardCost)',
                'real_columns': [
                    'Sales.SalesOrderDetail.LineTotal',
                    'Sales.SalesOrderDetail.OrderQty',
                    'Sales.SalesOrderDetail.ProductID',
                    'Production.Product.StandardCost'
                ],
                'sql': '''
                    SELECT SUM(sod.LineTotal) - SUM(sod.OrderQty * p.StandardCost)
                    FROM Sales.SalesOrderDetail sod
                    JOIN Production.Product p ON sod.ProductID = p.ProductID
                '''
            },
            'S026_GrossMarginPct': {
                'formula': '(SUM(LineTotal) - SUM(OrderQty * StandardCost)) / SUM(LineTotal) * 100',
                'real_columns': [
                    'Sales.SalesOrderDetail.LineTotal',
                    'Sales.SalesOrderDetail.OrderQty',
                    'Production.Product.StandardCost'
                ],
                'sql': '''
                    SELECT (SUM(sod.LineTotal) - SUM(sod.OrderQty * p.StandardCost)) / SUM(sod.LineTotal) * 100
                    FROM Sales.SalesOrderDetail sod
                    JOIN Production.Product p ON sod.ProductID = p.ProductID
                '''
            },
            'S032_OnTimeDeliveryRate': {
                'formula': 'COUNT(CASE WHEN ShipDate <= DueDate THEN 1 END) / COUNT(*) * 100',
                'real_columns': ['Sales.SalesOrderHeader.ShipDate', 'Sales.SalesOrderHeader.DueDate'],
                'sql': '''
                    SELECT CAST(SUM(CASE WHEN ShipDate <= DueDate THEN 1 ELSE 0 END) AS FLOAT)
                           / COUNT(*) * 100
                    FROM Sales.SalesOrderHeader
                    WHERE ShipDate IS NOT NULL
                '''
            }
        }

    # ==== PRODUCTION KPIs ====
    if 'Production.WorkOrder' in data:
        wo = data['Production.WorkOrder']

        kpis['production'] = {
            'P002_ProductionVolume': {
                'formula': 'SUM(Production.WorkOrder.OrderQty)',
                'real_columns': ['Production.WorkOrder.OrderQty'],
                'calculation': f"SUM = {wo['OrderQty'].sum():,}",
                'sql': 'SELECT SUM(OrderQty) FROM Production.WorkOrder'
            },
            'P009_ScrapRate': {
                'formula': 'SUM(Production.WorkOrder.ScrappedQty) / SUM(Production.WorkOrder.OrderQty) * 100',
                'real_columns': ['Production.WorkOrder.ScrappedQty', 'Production.WorkOrder.OrderQty'],
                'calculation': f"{wo['ScrappedQty'].sum() / wo['OrderQty'].sum() * 100:.2f}%",
                'sql': 'SELECT SUM(ScrappedQty) * 100.0 / SUM(OrderQty) FROM Production.WorkOrder'
            },
            'P010_YieldRate': {
                'formula': '(SUM(Production.WorkOrder.OrderQty) - SUM(Production.WorkOrder.ScrappedQty)) / SUM(Production.WorkOrder.OrderQty) * 100',
                'real_columns': ['Production.WorkOrder.OrderQty', 'Production.WorkOrder.ScrappedQty'],
                'sql': 'SELECT (SUM(OrderQty) - SUM(ScrappedQty)) * 100.0 / SUM(OrderQty) FROM Production.WorkOrder'
            },
            'P013_ScrapCost': {
                'formula': 'SUM(Production.WorkOrder.ScrappedQty * Production.Product.StandardCost)',
                'real_columns': [
                    'Production.WorkOrder.ScrappedQty',
                    'Production.WorkOrder.ProductID',
                    'Production.Product.StandardCost'
                ],
                'sql': '''
                    SELECT SUM(wo.ScrappedQty * p.StandardCost)
                    FROM Production.WorkOrder wo
                    JOIN Production.Product p ON wo.ProductID = p.ProductID
                '''
            },
            'P017_WorkOrdersCompleted': {
                'formula': 'COUNT(Production.WorkOrder) WHERE EndDate IS NOT NULL',
                'real_columns': ['Production.WorkOrder.WorkOrderID', 'Production.WorkOrder.EndDate'],
                'sql': 'SELECT COUNT(*) FROM Production.WorkOrder WHERE EndDate IS NOT NULL'
            },
            'P018_WorkOrdersOnTimeRate': {
                'formula': 'COUNT(CASE WHEN EndDate <= DueDate THEN 1 END) / COUNT(*) * 100',
                'real_columns': ['Production.WorkOrder.EndDate', 'Production.WorkOrder.DueDate'],
                'sql': '''
                    SELECT CAST(SUM(CASE WHEN EndDate <= DueDate THEN 1 ELSE 0 END) AS FLOAT)
                           / COUNT(*) * 100
                    FROM Production.WorkOrder
                    WHERE EndDate IS NOT NULL
                '''
            }
        }

    # ==== PURCHASING KPIs ====
    if 'Purchasing.PurchaseOrderHeader' in data:
        poh = data['Purchasing.PurchaseOrderHeader']
        pod = data.get('Purchasing.PurchaseOrderDetail', pd.DataFrame())

        kpis['purchasing'] = {
            'PU001_TotalPurchaseSpend': {
                'formula': 'SUM(Purchasing.PurchaseOrderHeader.TotalDue)',
                'real_columns': ['Purchasing.PurchaseOrderHeader.TotalDue'],
                'calculation': f"SUM = {poh['TotalDue'].sum():,.2f}",
                'sql': 'SELECT SUM(TotalDue) FROM Purchasing.PurchaseOrderHeader'
            },
            'PU002_SpendByVendor': {
                'formula': 'SUM(Purchasing.PurchaseOrderHeader.TotalDue) GROUP BY VendorID',
                'real_columns': ['Purchasing.PurchaseOrderHeader.TotalDue', 'Purchasing.PurchaseOrderHeader.VendorID'],
                'sql': 'SELECT VendorID, SUM(TotalDue) FROM Purchasing.PurchaseOrderHeader GROUP BY VendorID'
            },
            'PU009_TotalPurchaseOrders': {
                'formula': 'COUNT(DISTINCT Purchasing.PurchaseOrderHeader.PurchaseOrderID)',
                'real_columns': ['Purchasing.PurchaseOrderHeader.PurchaseOrderID'],
                'calculation': f"COUNT = {len(poh):,}",
                'sql': 'SELECT COUNT(DISTINCT PurchaseOrderID) FROM Purchasing.PurchaseOrderHeader'
            },
            'PU017_RejectionRate': {
                'formula': 'SUM(Purchasing.PurchaseOrderDetail.RejectedQty) / SUM(Purchasing.PurchaseOrderDetail.ReceivedQty) * 100',
                'real_columns': ['Purchasing.PurchaseOrderDetail.RejectedQty', 'Purchasing.PurchaseOrderDetail.ReceivedQty'],
                'sql': 'SELECT SUM(RejectedQty) * 100.0 / SUM(ReceivedQty) FROM Purchasing.PurchaseOrderDetail'
            }
        }

    # ==== HR KPIs ====
    if 'HumanResources.Employee' in data:
        emp = data['HumanResources.Employee']

        kpis['hr'] = {
            'H001_TotalHeadcount': {
                'formula': 'COUNT(DISTINCT HumanResources.Employee.BusinessEntityID)',
                'real_columns': ['HumanResources.Employee.BusinessEntityID'],
                'calculation': f"COUNT = {len(emp):,}",
                'sql': 'SELECT COUNT(DISTINCT BusinessEntityID) FROM HumanResources.Employee'
            },
            'H002_HeadcountByDepartment': {
                'formula': 'COUNT(HumanResources.Employee.BusinessEntityID) GROUP BY DepartmentID',
                'real_columns': ['HumanResources.Employee.BusinessEntityID', 'HumanResources.Employee.DepartmentID'],
                'sql': 'SELECT DepartmentID, COUNT(*) FROM HumanResources.Employee GROUP BY DepartmentID'
            },
            'H009_AverageTenure': {
                'formula': 'AVG(DATEDIFF(YEAR, HumanResources.Employee.HireDate, GETDATE()))',
                'real_columns': ['HumanResources.Employee.HireDate'],
                'sql': "SELECT AVG(DATEDIFF(YEAR, HireDate, GETDATE())) FROM HumanResources.Employee"
            },
            'H013_SickLeaveUsage': {
                'formula': 'AVG(HumanResources.Employee.SickLeaveHours)',
                'real_columns': ['HumanResources.Employee.SickLeaveHours'],
                'calculation': f"AVG = {emp['SickLeaveHours'].mean():.1f}",
                'sql': 'SELECT AVG(SickLeaveHours) FROM HumanResources.Employee'
            },
            'H014_VacationUsage': {
                'formula': 'AVG(HumanResources.Employee.VacationHours)',
                'real_columns': ['HumanResources.Employee.VacationHours'],
                'calculation': f"AVG = {emp['VacationHours'].mean():.1f}",
                'sql': 'SELECT AVG(VacationHours) FROM HumanResources.Employee'
            },
            'H023_RevenuePerEmployee': {
                'formula': 'SUM(Sales.SalesOrderHeader.TotalDue) / COUNT(DISTINCT HumanResources.Employee.BusinessEntityID)',
                'real_columns': ['Sales.SalesOrderHeader.TotalDue', 'HumanResources.Employee.BusinessEntityID'],
                'sql': '''
                    SELECT (SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader)
                           / (SELECT COUNT(*) FROM HumanResources.Employee)
                '''
            }
        }

    # ==== CUSTOMER KPIs ====
    if 'Sales.Customer' in data:
        cust = data['Sales.Customer']
        soh = data.get('Sales.SalesOrderHeader', pd.DataFrame())

        kpis['customer'] = {
            'C001_TotalCustomers': {
                'formula': 'COUNT(DISTINCT Sales.Customer.CustomerID)',
                'real_columns': ['Sales.Customer.CustomerID'],
                'calculation': f"COUNT = {len(cust):,}",
                'sql': 'SELECT COUNT(DISTINCT CustomerID) FROM Sales.Customer'
            },
            'C005_CustomersByTerritory': {
                'formula': 'COUNT(Sales.Customer.CustomerID) GROUP BY TerritoryID',
                'real_columns': ['Sales.Customer.CustomerID', 'Sales.Customer.TerritoryID'],
                'sql': 'SELECT TerritoryID, COUNT(*) FROM Sales.Customer GROUP BY TerritoryID'
            },
            'C008_AvgRevenuePerCustomer': {
                'formula': 'SUM(Sales.SalesOrderHeader.TotalDue) / COUNT(DISTINCT Sales.SalesOrderHeader.CustomerID)',
                'real_columns': ['Sales.SalesOrderHeader.TotalDue', 'Sales.SalesOrderHeader.CustomerID'],
                'sql': 'SELECT SUM(TotalDue) / COUNT(DISTINCT CustomerID) FROM Sales.SalesOrderHeader'
            },
            'C014_RepeatPurchaseRate': {
                'formula': 'COUNT(Customers with 2+ orders) / COUNT(DISTINCT CustomerID) * 100',
                'real_columns': ['Sales.SalesOrderHeader.CustomerID'],
                'sql': '''
                    SELECT COUNT(*) * 100.0 / (SELECT COUNT(DISTINCT CustomerID) FROM Sales.SalesOrderHeader)
                    FROM (
                        SELECT CustomerID, COUNT(*) as OrderCount
                        FROM Sales.SalesOrderHeader
                        GROUP BY CustomerID
                        HAVING COUNT(*) >= 2
                    ) repeats
                '''
            }
        }

    # ==== INVENTORY KPIs ====
    if 'Production.ProductInventory' in data:
        inv = data['Production.ProductInventory']
        prod = data.get('Production.Product', pd.DataFrame())

        kpis['inventory'] = {
            'I001_TotalInventoryValue': {
                'formula': 'SUM(Production.ProductInventory.Quantity * Production.Product.StandardCost)',
                'real_columns': [
                    'Production.ProductInventory.Quantity',
                    'Production.ProductInventory.ProductID',
                    'Production.Product.StandardCost'
                ],
                'sql': '''
                    SELECT SUM(inv.Quantity * p.StandardCost)
                    FROM Production.ProductInventory inv
                    JOIN Production.Product p ON inv.ProductID = p.ProductID
                '''
            },
            'I002_InventoryByLocation': {
                'formula': 'SUM(Production.ProductInventory.Quantity) GROUP BY LocationID',
                'real_columns': ['Production.ProductInventory.Quantity', 'Production.ProductInventory.LocationID'],
                'sql': 'SELECT LocationID, SUM(Quantity) FROM Production.ProductInventory GROUP BY LocationID'
            },
            'I006_InventoryTurnover': {
                'formula': 'SUM(Sales.SalesOrderDetail.OrderQty * Production.Product.StandardCost) / AVG(InventoryValue)',
                'real_columns': [
                    'Sales.SalesOrderDetail.OrderQty',
                    'Production.Product.StandardCost',
                    'Production.ProductInventory.Quantity'
                ],
                'sql': '''
                    SELECT SUM(sod.OrderQty * p.StandardCost) /
                           (SELECT SUM(inv.Quantity * p2.StandardCost)
                            FROM Production.ProductInventory inv
                            JOIN Production.Product p2 ON inv.ProductID = p2.ProductID)
                    FROM Sales.SalesOrderDetail sod
                    JOIN Production.Product p ON sod.ProductID = p.ProductID
                '''
            },
            'I017_ItemsBelowReorderPoint': {
                'formula': 'COUNT products WHERE SUM(Quantity) < ReorderPoint',
                'real_columns': [
                    'Production.ProductInventory.Quantity',
                    'Production.ProductInventory.ProductID',
                    'Production.Product.ReorderPoint'
                ],
                'sql': '''
                    SELECT COUNT(*)
                    FROM (
                        SELECT inv.ProductID, SUM(inv.Quantity) as TotalQty, p.ReorderPoint
                        FROM Production.ProductInventory inv
                        JOIN Production.Product p ON inv.ProductID = p.ProductID
                        GROUP BY inv.ProductID, p.ReorderPoint
                        HAVING SUM(inv.Quantity) < p.ReorderPoint
                    ) below
                '''
            },
            'I018_ItemsBelowSafetyStock': {
                'formula': 'COUNT products WHERE SUM(Quantity) < SafetyStockLevel',
                'real_columns': [
                    'Production.ProductInventory.Quantity',
                    'Production.ProductInventory.ProductID',
                    'Production.Product.SafetyStockLevel'
                ],
                'sql': '''
                    SELECT COUNT(*)
                    FROM (
                        SELECT inv.ProductID, SUM(inv.Quantity) as TotalQty, p.SafetyStockLevel
                        FROM Production.ProductInventory inv
                        JOIN Production.Product p ON inv.ProductID = p.ProductID
                        GROUP BY inv.ProductID, p.SafetyStockLevel
                        HAVING SUM(inv.Quantity) < p.SafetyStockLevel
                    ) below
                '''
            }
        }

    return kpis


# =============================================================================
# GENERATION DU RAPPORT
# =============================================================================

def generate_analysis_report(
    analysis: Dict[str, Dict],
    mismatches: Dict,
    kpi_formulas: Dict,
    data: Dict[str, pd.DataFrame]
) -> str:
    """Genere le rapport d'analyse complet"""

    report = []
    report.append("=" * 80)
    report.append("RAPPORT D'ANALYSE - MAPPING ONTOLOGIE vs DONNEES")
    report.append(f"Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    report.append("=" * 80)

    # 1. Resume des donnees
    report.append("\n" + "=" * 80)
    report.append("1. RESUME DES DONNEES ANALYSEES")
    report.append("=" * 80)

    total_rows = sum(t['row_count'] for t in analysis.values())
    total_cols = sum(len(t['columns']) for t in analysis.values())

    report.append(f"\nTables analysees: {len(analysis)}")
    report.append(f"Total lignes: {total_rows:,}")
    report.append(f"Total colonnes: {total_cols}")

    report.append("\n| Table | Lignes | Colonnes | Cles Primaires | Cles Etrangeres |")
    report.append("|-------|--------|----------|----------------|-----------------|")
    for table_name, info in sorted(analysis.items()):
        pk = ', '.join(info['primary_key_candidates'][:2]) or '-'
        fk = ', '.join(info['foreign_key_candidates'][:3]) or '-'
        report.append(f"| {table_name} | {info['row_count']:,} | {len(info['columns'])} | {pk} | {fk} |")

    # 2. Colonnes par table
    report.append("\n" + "=" * 80)
    report.append("2. DETAIL DES COLONNES PAR TABLE")
    report.append("=" * 80)

    for table_name, info in sorted(analysis.items()):
        report.append(f"\n### {table_name}")
        report.append(f"Lignes: {info['row_count']:,}")
        report.append("")
        report.append("| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |")
        report.append("|---------|------|----------|--------|-----|-----|---------|")

        for col_name, col_info in info['columns'].items():
            dtype = col_info['dtype']
            non_null = col_info['non_null_count']
            unique = col_info['unique_count']

            if col_info['dtype'] in ['int64', 'float64']:
                min_val = f"{col_info.get('min', '-'):,.2f}" if col_info.get('min') else '-'
                max_val = f"{col_info.get('max', '-'):,.2f}" if col_info.get('max') else '-'
                mean_val = f"{col_info.get('mean', '-'):,.2f}" if col_info.get('mean') else '-'
            else:
                min_val = max_val = mean_val = '-'

            report.append(f"| {col_name} | {dtype} | {non_null:,} | {unique:,} | {min_val} | {max_val} | {mean_val} |")

    # 3. Problemes de mapping
    report.append("\n" + "=" * 80)
    report.append("3. PROBLEMES DE MAPPING ONTOLOGIE")
    report.append("=" * 80)

    if mismatches['missing_tables']:
        report.append("\n### Tables manquantes dans les donnees:")
        for item in mismatches['missing_tables']:
            report.append(f"  - {item['ontology_class']} -> {item['expected_table']}")
    else:
        report.append("\n### Tables manquantes: Aucune")

    if mismatches['new_properties_needed']:
        report.append(f"\n### Colonnes non mappees dans l'ontologie ({len(mismatches['new_properties_needed'])}):")
        for item in mismatches['new_properties_needed'][:20]:
            report.append(f"  - {item['table']}.{item['column']} ({item['dtype']})")
        if len(mismatches['new_properties_needed']) > 20:
            report.append(f"  ... et {len(mismatches['new_properties_needed']) - 20} autres")

    # 4. Formules KPI corrigees
    report.append("\n" + "=" * 80)
    report.append("4. FORMULES KPI CORRIGEES (BASEES SUR LES VRAIES COLONNES)")
    report.append("=" * 80)

    for category, kpis in kpi_formulas.items():
        if kpis:
            report.append(f"\n### {category.upper()}")
            for kpi_id, kpi_info in kpis.items():
                report.append(f"\n**{kpi_id}**")
                report.append(f"  Formule: {kpi_info['formula']}")
                report.append(f"  Colonnes: {', '.join(kpi_info['real_columns'])}")
                if 'calculation' in kpi_info:
                    report.append(f"  Resultat: {kpi_info['calculation']}")
                report.append(f"  SQL: {kpi_info['sql'].strip()}")

    # 5. Corrections recommandees pour l'ontologie
    report.append("\n" + "=" * 80)
    report.append("5. CORRECTIONS RECOMMANDEES POUR L'ONTOLOGIE")
    report.append("=" * 80)

    corrections = generate_ontology_corrections(analysis, data)
    for correction in corrections:
        report.append(f"\n{correction}")

    return "\n".join(report)


def generate_ontology_corrections(analysis: Dict[str, Dict], data: Dict[str, pd.DataFrame]) -> List[str]:
    """Genere les corrections a appliquer a l'ontologie"""

    corrections = []

    # Corrections de proprietes basees sur les vraies colonnes
    corrections.append("### Proprietes a ajouter/corriger:")

    # Sales.SalesOrderHeader
    if 'Sales.SalesOrderHeader' in analysis:
        cols = analysis['Sales.SalesOrderHeader']['columns']
        corrections.append("""
# Sales Order - Proprietes reelles trouvees dans les donnees:
aw:salesOrderID - SalesOrderID (int64) - Cle primaire
aw:onlineOrderFlag - OnlineOrderFlag (bool) - Commande en ligne
aw:customerID - CustomerID (int64) - FK vers Customer
aw:salesPersonID - SalesPersonID (float64, nullable) - FK vers SalesPerson
aw:territoryID - TerritoryID (int64) - FK vers Territory
aw:subTotal - SubTotal (float64) - Sous-total
aw:taxAmt - TaxAmt (float64) - Montant taxes
aw:freight - Freight (float64) - Frais de port
aw:totalDue - TotalDue (float64) - Total a payer
""")

    # Sales.SalesOrderDetail
    if 'Sales.SalesOrderDetail' in analysis:
        corrections.append("""
# Sales Order Detail - Proprietes reelles:
aw:salesOrderDetailID - SalesOrderDetailID (int64) - Cle primaire
aw:orderQty - OrderQty (int64) - Quantite commandee
aw:productID - ProductID (int64) - FK vers Product
aw:unitPrice - UnitPrice (float64) - Prix unitaire
aw:unitPriceDiscount - UnitPriceDiscount (float64) - Remise unitaire
aw:lineTotal - LineTotal (float64) - Total ligne
""")

    # Production.WorkOrder
    if 'Production.WorkOrder' in analysis:
        corrections.append("""
# Work Order - Proprietes reelles:
aw:workOrderID - WorkOrderID (int64) - Cle primaire
aw:productID - ProductID (int64) - FK vers Product
aw:orderQty - OrderQty (int64) - Quantite commandee
aw:stockedQty - StockedQty (int64) - Quantite stockee
aw:scrappedQty - ScrappedQty (int64) - Quantite rebutee
aw:startDate - StartDate (datetime) - Date debut
aw:endDate - EndDate (datetime) - Date fin
aw:dueDate - DueDate (datetime) - Date echeance
aw:scrapReasonID - ScrapReasonID (float64, nullable) - FK vers ScrapReason
""")

    # Purchasing
    if 'Purchasing.PurchaseOrderHeader' in analysis:
        corrections.append("""
# Purchase Order - Proprietes reelles:
aw:purchaseOrderID - PurchaseOrderID (int64) - Cle primaire
aw:vendorID - VendorID (int64) - FK vers Vendor
aw:orderDate - OrderDate (datetime)
aw:shipDate - ShipDate (datetime)
aw:status - Status (int64) - 1=Pending, 2=Approved, 3=Rejected, 4=Complete
aw:subTotal - SubTotal (float64)
aw:taxAmt - TaxAmt (float64)
aw:freight - Freight (float64)
aw:totalDue - TotalDue (float64)
""")

    if 'Purchasing.PurchaseOrderDetail' in analysis:
        corrections.append("""
# Purchase Order Detail - Proprietes reelles:
aw:purchaseOrderDetailID - PurchaseOrderDetailID (int64)
aw:productID - ProductID (int64)
aw:orderQty - OrderQty (int64)
aw:unitPrice - UnitPrice (float64)
aw:lineTotal - LineTotal (float64)
aw:receivedQty - ReceivedQty (int64) - Quantite recue
aw:rejectedQty - RejectedQty (int64) - Quantite rejetee
aw:dueDate - DueDate (datetime)
""")

    # HR
    if 'HumanResources.Employee' in analysis:
        corrections.append("""
# Employee - Proprietes reelles:
aw:businessEntityID - BusinessEntityID (int64) - Cle primaire
aw:jobTitle - JobTitle (string)
aw:birthDate - BirthDate (datetime)
aw:hireDate - HireDate (datetime)
aw:gender - Gender (string) - M/F
aw:vacationHours - VacationHours (int64)
aw:sickLeaveHours - SickLeaveHours (int64)
aw:departmentID - DepartmentID (int64) - FK vers Department
""")

    # Production.ProductInventory
    if 'Production.ProductInventory' in analysis:
        corrections.append("""
# Product Inventory - Proprietes reelles:
aw:productID - ProductID (int64) - FK vers Product
aw:locationID - LocationID (int64) - FK vers Location
aw:shelf - Shelf (string) - Etagere
aw:bin - Bin (int64) - Casier
aw:quantity - Quantity (int64) - Quantite en stock
""")

    return corrections


# =============================================================================
# MAIN
# =============================================================================

def main():
    """Script principal d'analyse"""

    print("=" * 60)
    print("ANALYSE DU MAPPING ONTOLOGIE vs DONNEES")
    print("=" * 60)

    # 1. Charger les donnees
    print("\n1. Chargement des donnees...")
    data = load_all_csv_data()

    if not data:
        print("[ERROR] Aucune donnee trouvee. Executez d'abord import_adventureworks.py")
        return

    # 2. Analyser les colonnes
    print("\n2. Analyse des colonnes...")
    analysis = analyze_table_columns(data)

    # 3. Trouver les differences avec l'ontologie
    print("\n3. Comparaison avec l'ontologie...")
    mismatches = find_ontology_mismatches(analysis)

    # 4. Generer le mapping reel
    print("\n4. Generation du mapping reel...")
    real_mapping = generate_real_column_mapping(analysis)

    # 5. Generer les formules KPI corrigees
    print("\n5. Generation des formules KPI corrigees...")
    kpi_formulas = generate_corrected_kpi_formulas(analysis, data)

    # 6. Generer le rapport
    print("\n6. Generation du rapport...")
    report = generate_analysis_report(analysis, mismatches, kpi_formulas, data)

    # 7. Sauvegarder les resultats
    report_file = os.path.join(OUTPUT_DIR, "ontology_mapping_report.md")
    with open(report_file, 'w', encoding='utf-8') as f:
        f.write(report)
    print(f"\n[OK] Rapport sauvegarde: {report_file}")

    # Sauvegarder le mapping JSON
    mapping_file = os.path.join(OUTPUT_DIR, "real_column_mapping.json")
    with open(mapping_file, 'w', encoding='utf-8') as f:
        json.dump(real_mapping, f, indent=2, default=str)
    print(f"[OK] Mapping JSON sauvegarde: {mapping_file}")

    # Sauvegarder les formules KPI
    kpi_file = os.path.join(OUTPUT_DIR, "corrected_kpi_formulas.json")
    with open(kpi_file, 'w', encoding='utf-8') as f:
        json.dump(kpi_formulas, f, indent=2, default=str)
    print(f"[OK] Formules KPI sauvegardees: {kpi_file}")

    # Afficher resume
    print("\n" + "=" * 60)
    print("RESUME")
    print("=" * 60)
    print(f"Tables analysees: {len(analysis)}")
    print(f"Tables manquantes dans donnees: {len(mismatches['missing_tables'])}")
    print(f"Colonnes non mappees: {len(mismatches['new_properties_needed'])}")
    print(f"KPIs avec formules corrigees: {sum(len(v) for v in kpi_formulas.values())}")

    print("\n[SUCCESS] Analyse terminee!")

    return analysis, mismatches, kpi_formulas


if __name__ == "__main__":
    main()
