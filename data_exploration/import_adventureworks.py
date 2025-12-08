"""
AdventureWorks Data Import & Exploration Script
================================================

Ce script permet d'importer les données AdventureWorks pour :
- Exploration des données
- Calcul des KPIs
- Validation de l'ontologie

Prérequis:
    pip install pandas pyodbc sqlalchemy openpyxl matplotlib seaborn

Sources de données supportées:
    1. SQL Server (connexion directe)
    2. Fichiers CSV (export)
    3. GitHub (téléchargement automatique)
"""

import os
import pandas as pd
from datetime import datetime
from typing import Dict, List, Optional
import warnings
warnings.filterwarnings('ignore')

# =============================================================================
# CONFIGURATION
# =============================================================================

class Config:
    """Configuration pour l'import des données"""

    # Dossier de sortie pour les données
    DATA_DIR = os.path.dirname(os.path.abspath(__file__))
    OUTPUT_DIR = os.path.join(DATA_DIR, "raw_data")

    # URL GitHub pour les données CSV AdventureWorks
    GITHUB_BASE_URL = "https://raw.githubusercontent.com/microsoft/sql-server-samples/master/samples/databases/adventure-works"

    # Configuration SQL Server (si connexion directe)
    SQL_SERVER = "localhost"
    SQL_DATABASE = "AdventureWorks2019"
    SQL_DRIVER = "ODBC Driver 17 for SQL Server"

    # Tables principales à importer par schema
    TABLES_BY_SCHEMA = {
        "Person": [
            "Person", "Address", "AddressType", "BusinessEntity",
            "BusinessEntityAddress", "CountryRegion", "EmailAddress",
            "PersonPhone", "PhoneNumberType", "StateProvince"
        ],
        "HumanResources": [
            "Department", "Employee", "EmployeeDepartmentHistory",
            "EmployeePayHistory", "Shift"
        ],
        "Production": [
            "Product", "ProductCategory", "ProductSubcategory",
            "ProductModel", "ProductInventory", "Location",
            "WorkOrder", "BillOfMaterials", "ScrapReason", "UnitMeasure"
        ],
        "Purchasing": [
            "Vendor", "PurchaseOrderHeader", "PurchaseOrderDetail",
            "ProductVendor", "ShipMethod"
        ],
        "Sales": [
            "Customer", "Store", "SalesOrderHeader", "SalesOrderDetail",
            "SalesPerson", "SalesTerritory", "SpecialOffer",
            "SpecialOfferProduct", "SalesReason", "CreditCard",
            "Currency", "CurrencyRate"
        ]
    }


# =============================================================================
# DATA LOADER
# =============================================================================

class AdventureWorksLoader:
    """Classe pour charger les données AdventureWorks"""

    def __init__(self, config: Config = None):
        self.config = config or Config()
        self.data: Dict[str, pd.DataFrame] = {}

        # Créer le dossier de sortie si nécessaire
        os.makedirs(self.config.OUTPUT_DIR, exist_ok=True)

    def load_from_sql_server(self, connection_string: str = None) -> Dict[str, pd.DataFrame]:
        """
        Charge les données depuis SQL Server

        Args:
            connection_string: Chaîne de connexion ODBC (optionnel)

        Returns:
            Dict avec les DataFrames par table
        """
        try:
            import pyodbc
            from sqlalchemy import create_engine
        except ImportError:
            print("Erreur: Installez pyodbc et sqlalchemy")
            print("  pip install pyodbc sqlalchemy")
            return {}

        if connection_string is None:
            connection_string = (
                f"mssql+pyodbc://{self.config.SQL_SERVER}/"
                f"{self.config.SQL_DATABASE}?"
                f"driver={self.config.SQL_DRIVER}&trusted_connection=yes"
            )

        print(f"Connexion à SQL Server: {self.config.SQL_DATABASE}")

        try:
            engine = create_engine(connection_string)

            for schema, tables in self.config.TABLES_BY_SCHEMA.items():
                for table in tables:
                    key = f"{schema}.{table}"
                    print(f"  Loading {key}...")

                    query = f"SELECT * FROM {schema}.{table}"
                    self.data[key] = pd.read_sql(query, engine)

            print(f"\n[OK] {len(self.data)} tables chargees depuis SQL Server")
            return self.data

        except Exception as e:
            print(f"Erreur de connexion: {e}")
            return {}

    def load_from_csv(self, csv_dir: str) -> Dict[str, pd.DataFrame]:
        """
        Charge les données depuis des fichiers CSV

        Args:
            csv_dir: Dossier contenant les fichiers CSV

        Returns:
            Dict avec les DataFrames par table
        """
        print(f"Chargement depuis: {csv_dir}")

        if not os.path.exists(csv_dir):
            print(f"Erreur: Dossier non trouvé: {csv_dir}")
            return {}

        for filename in os.listdir(csv_dir):
            if filename.endswith('.csv'):
                filepath = os.path.join(csv_dir, filename)
                key = filename.replace('.csv', '')

                print(f"  Loading {key}...")
                self.data[key] = pd.read_csv(filepath, encoding='utf-8')

        print(f"\n[OK] {len(self.data)} fichiers CSV charges")
        return self.data

    def download_sample_data(self) -> Dict[str, pd.DataFrame]:
        """
        Télécharge des données d'exemple depuis différentes sources

        Returns:
            Dict avec les DataFrames d'exemple
        """
        print("Génération de données d'exemple...")

        # Générer des données d'exemple représentatives
        self._generate_sample_data()

        print(f"\n[OK] Donnees d'exemple generees")
        return self.data

    def _generate_sample_data(self):
        """Génère des données d'exemple pour démonstration"""

        import numpy as np
        np.random.seed(42)

        # --- Product Category ---
        self.data['Production.ProductCategory'] = pd.DataFrame({
            'ProductCategoryID': [1, 2, 3, 4],
            'Name': ['Bikes', 'Components', 'Clothing', 'Accessories']
        })

        # --- Product Subcategory ---
        subcategories = [
            (1, 1, 'Mountain Bikes'), (2, 1, 'Road Bikes'), (3, 1, 'Touring Bikes'),
            (4, 2, 'Handlebars'), (5, 2, 'Bottom Brackets'), (6, 2, 'Brakes'),
            (7, 2, 'Chains'), (8, 2, 'Cranksets'), (9, 2, 'Derailleurs'),
            (10, 2, 'Forks'), (11, 2, 'Headsets'), (12, 2, 'Pedals'),
            (13, 2, 'Saddles'), (14, 2, 'Wheels'),
            (15, 3, 'Bib-Shorts'), (16, 3, 'Caps'), (17, 3, 'Gloves'),
            (18, 3, 'Jerseys'), (19, 3, 'Shorts'), (20, 3, 'Socks'),
            (21, 4, 'Bike Racks'), (22, 4, 'Bike Stands'), (23, 4, 'Bottles and Cages'),
            (24, 4, 'Cleaners'), (25, 4, 'Fenders'), (26, 4, 'Helmets'),
            (27, 4, 'Lights'), (28, 4, 'Locks'), (29, 4, 'Pumps')
        ]
        self.data['Production.ProductSubcategory'] = pd.DataFrame(
            subcategories,
            columns=['ProductSubcategoryID', 'ProductCategoryID', 'Name']
        )

        # --- Products ---
        products = []
        for i in range(1, 351):
            subcat_id = np.random.randint(1, 30)
            cat_id = self.data['Production.ProductSubcategory'][
                self.data['Production.ProductSubcategory']['ProductSubcategoryID'] == subcat_id
            ]['ProductCategoryID'].values[0]

            if cat_id == 1:  # Bikes
                price = np.random.uniform(500, 3500)
                cost = price * np.random.uniform(0.4, 0.6)
            elif cat_id == 2:  # Components
                price = np.random.uniform(10, 500)
                cost = price * np.random.uniform(0.5, 0.7)
            elif cat_id == 3:  # Clothing
                price = np.random.uniform(15, 150)
                cost = price * np.random.uniform(0.4, 0.6)
            else:  # Accessories
                price = np.random.uniform(5, 200)
                cost = price * np.random.uniform(0.45, 0.65)

            products.append({
                'ProductID': i,
                'Name': f'Product-{i:04d}',
                'ProductNumber': f'PR-{i:04d}',
                'ProductSubcategoryID': subcat_id,
                'ListPrice': round(price, 2),
                'StandardCost': round(cost, 2),
                'SafetyStockLevel': np.random.randint(100, 1000),
                'ReorderPoint': np.random.randint(50, 500),
                'Color': np.random.choice(['Black', 'Silver', 'Red', 'Blue', 'Yellow', None]),
                'Size': np.random.choice(['S', 'M', 'L', 'XL', None]),
                'Weight': round(np.random.uniform(0.1, 25), 2) if np.random.random() > 0.3 else None
            })
        self.data['Production.Product'] = pd.DataFrame(products)

        # --- Sales Territory ---
        territories = [
            (1, 'Northwest', 'North America', 'US'),
            (2, 'Northeast', 'North America', 'US'),
            (3, 'Central', 'North America', 'US'),
            (4, 'Southwest', 'North America', 'US'),
            (5, 'Southeast', 'North America', 'US'),
            (6, 'Canada', 'North America', 'CA'),
            (7, 'France', 'Europe', 'FR'),
            (8, 'Germany', 'Europe', 'DE'),
            (9, 'Australia', 'Pacific', 'AU'),
            (10, 'United Kingdom', 'Europe', 'GB')
        ]
        self.data['Sales.SalesTerritory'] = pd.DataFrame(
            territories,
            columns=['TerritoryID', 'Name', 'Group', 'CountryRegionCode']
        )

        # --- Customers ---
        customers = []
        for i in range(1, 19821):
            customers.append({
                'CustomerID': i,
                'TerritoryID': np.random.randint(1, 11),
                'AccountNumber': f'AW{i:08d}',
                'CustomerType': np.random.choice(['S', 'I'], p=[0.3, 0.7])  # Store / Individual
            })
        self.data['Sales.Customer'] = pd.DataFrame(customers)

        # --- Department ---
        departments = [
            (1, 'Engineering', 'Research and Development'),
            (2, 'Tool Design', 'Research and Development'),
            (3, 'Sales', 'Sales and Marketing'),
            (4, 'Marketing', 'Sales and Marketing'),
            (5, 'Purchasing', 'Inventory Management'),
            (6, 'Research and Development', 'Research and Development'),
            (7, 'Production', 'Manufacturing'),
            (8, 'Production Control', 'Manufacturing'),
            (9, 'Human Resources', 'Executive General and Administration'),
            (10, 'Finance', 'Executive General and Administration'),
            (11, 'Information Services', 'Executive General and Administration'),
            (12, 'Document Control', 'Quality Assurance'),
            (13, 'Quality Assurance', 'Quality Assurance'),
            (14, 'Facilities and Maintenance', 'Executive General and Administration'),
            (15, 'Shipping and Receiving', 'Inventory Management'),
            (16, 'Executive', 'Executive General and Administration')
        ]
        self.data['HumanResources.Department'] = pd.DataFrame(
            departments,
            columns=['DepartmentID', 'Name', 'GroupName']
        )

        # --- Employees ---
        employees = []
        for i in range(1, 291):
            hire_date = pd.Timestamp('2010-01-01') + pd.Timedelta(days=np.random.randint(0, 3650))
            employees.append({
                'BusinessEntityID': i,
                'JobTitle': np.random.choice([
                    'Production Technician', 'Marketing Specialist', 'Engineering Manager',
                    'Sales Representative', 'Buyer', 'Design Engineer',
                    'Research and Development Engineer', 'Quality Assurance Technician'
                ]),
                'BirthDate': pd.Timestamp('1960-01-01') + pd.Timedelta(days=np.random.randint(0, 15000)),
                'HireDate': hire_date,
                'Gender': np.random.choice(['M', 'F']),
                'VacationHours': np.random.randint(0, 99),
                'SickLeaveHours': np.random.randint(0, 80),
                'DepartmentID': np.random.randint(1, 17)
            })
        self.data['HumanResources.Employee'] = pd.DataFrame(employees)

        # --- SalesPerson ---
        salespersons = []
        for i in range(1, 18):
            salespersons.append({
                'BusinessEntityID': i,
                'TerritoryID': np.random.randint(1, 11),
                'SalesQuota': round(np.random.uniform(100000, 500000), 2),
                'Bonus': round(np.random.uniform(0, 10000), 2),
                'CommissionPct': round(np.random.uniform(0.01, 0.02), 4),
                'SalesYTD': round(np.random.uniform(500000, 3000000), 2),
                'SalesLastYear': round(np.random.uniform(400000, 2500000), 2)
            })
        self.data['Sales.SalesPerson'] = pd.DataFrame(salespersons)

        # --- Vendors ---
        vendors = []
        for i in range(1, 105):
            vendors.append({
                'BusinessEntityID': i,
                'Name': f'Vendor-{i:03d}',
                'AccountNumber': f'VEN{i:05d}',
                'CreditRating': np.random.randint(1, 6),
                'ActiveFlag': np.random.choice([True, False], p=[0.9, 0.1])
            })
        self.data['Purchasing.Vendor'] = pd.DataFrame(vendors)

        # --- Sales Orders ---
        orders = []
        order_details = []
        order_id = 1
        detail_id = 1

        start_date = pd.Timestamp('2017-01-01')
        end_date = pd.Timestamp('2020-12-31')

        for _ in range(31465):
            order_date = start_date + pd.Timedelta(
                days=np.random.randint(0, (end_date - start_date).days)
            )
            ship_date = order_date + pd.Timedelta(days=np.random.randint(3, 14))
            due_date = order_date + pd.Timedelta(days=np.random.randint(7, 21))

            customer_id = np.random.randint(1, 19821)
            territory_id = self.data['Sales.Customer'][
                self.data['Sales.Customer']['CustomerID'] == customer_id
            ]['TerritoryID'].values[0]

            num_items = np.random.randint(1, 8)
            subtotal = 0

            for _ in range(num_items):
                product_id = np.random.randint(1, 351)
                product = self.data['Production.Product'][
                    self.data['Production.Product']['ProductID'] == product_id
                ].iloc[0]

                qty = np.random.randint(1, 10)
                unit_price = product['ListPrice']
                discount = np.random.choice([0, 0, 0, 0.05, 0.1, 0.15])
                line_total = round(qty * unit_price * (1 - discount), 2)
                subtotal += line_total

                order_details.append({
                    'SalesOrderID': order_id,
                    'SalesOrderDetailID': detail_id,
                    'ProductID': product_id,
                    'OrderQty': qty,
                    'UnitPrice': unit_price,
                    'UnitPriceDiscount': discount,
                    'LineTotal': line_total
                })
                detail_id += 1

            tax = round(subtotal * 0.08, 2)
            freight = round(subtotal * np.random.uniform(0.02, 0.05), 2)

            orders.append({
                'SalesOrderID': order_id,
                'OrderDate': order_date,
                'DueDate': due_date,
                'ShipDate': ship_date,
                'Status': np.random.choice([1, 2, 3, 4, 5, 6], p=[0.01, 0.02, 0.01, 0.01, 0.9, 0.05]),
                'OnlineOrderFlag': np.random.choice([True, False], p=[0.3, 0.7]),
                'CustomerID': customer_id,
                'SalesPersonID': np.random.randint(1, 18) if np.random.random() > 0.3 else None,
                'TerritoryID': territory_id,
                'SubTotal': round(subtotal, 2),
                'TaxAmt': tax,
                'Freight': freight,
                'TotalDue': round(subtotal + tax + freight, 2)
            })
            order_id += 1

        self.data['Sales.SalesOrderHeader'] = pd.DataFrame(orders)
        self.data['Sales.SalesOrderDetail'] = pd.DataFrame(order_details)

        # --- Work Orders ---
        work_orders = []
        for i in range(1, 72592):
            product_id = np.random.randint(1, 351)
            order_qty = np.random.randint(10, 500)
            scrapped_qty = int(order_qty * np.random.uniform(0, 0.05))

            start_date = pd.Timestamp('2017-01-01') + pd.Timedelta(days=np.random.randint(0, 1400))
            end_date = start_date + pd.Timedelta(days=np.random.randint(1, 14))
            due_date = start_date + pd.Timedelta(days=np.random.randint(7, 21))

            work_orders.append({
                'WorkOrderID': i,
                'ProductID': product_id,
                'OrderQty': order_qty,
                'StockedQty': order_qty - scrapped_qty,
                'ScrappedQty': scrapped_qty,
                'StartDate': start_date,
                'EndDate': end_date,
                'DueDate': due_date,
                'ScrapReasonID': np.random.randint(1, 17) if scrapped_qty > 0 else None
            })
        self.data['Production.WorkOrder'] = pd.DataFrame(work_orders)

        # --- Purchase Orders ---
        purchase_orders = []
        purchase_details = []
        po_id = 1
        pod_id = 1

        for _ in range(4012):
            order_date = pd.Timestamp('2017-01-01') + pd.Timedelta(days=np.random.randint(0, 1400))
            ship_date = order_date + pd.Timedelta(days=np.random.randint(5, 21))

            vendor_id = np.random.randint(1, 105)
            num_items = np.random.randint(1, 6)
            subtotal = 0

            for _ in range(num_items):
                product_id = np.random.randint(1, 351)
                product = self.data['Production.Product'][
                    self.data['Production.Product']['ProductID'] == product_id
                ].iloc[0]

                qty = np.random.randint(50, 500)
                unit_price = product['StandardCost'] * np.random.uniform(0.9, 1.1)
                line_total = round(qty * unit_price, 2)
                subtotal += line_total

                received_qty = qty if np.random.random() > 0.1 else int(qty * np.random.uniform(0.8, 1.0))
                rejected_qty = int(received_qty * np.random.uniform(0, 0.03))

                purchase_details.append({
                    'PurchaseOrderID': po_id,
                    'PurchaseOrderDetailID': pod_id,
                    'ProductID': product_id,
                    'OrderQty': qty,
                    'UnitPrice': round(unit_price, 2),
                    'LineTotal': line_total,
                    'ReceivedQty': received_qty,
                    'RejectedQty': rejected_qty,
                    'DueDate': order_date + pd.Timedelta(days=np.random.randint(7, 30))
                })
                pod_id += 1

            tax = round(subtotal * 0.08, 2)
            freight = round(subtotal * np.random.uniform(0.01, 0.03), 2)

            purchase_orders.append({
                'PurchaseOrderID': po_id,
                'VendorID': vendor_id,
                'OrderDate': order_date,
                'ShipDate': ship_date,
                'Status': np.random.choice([1, 2, 3, 4], p=[0.05, 0.1, 0.05, 0.8]),
                'SubTotal': round(subtotal, 2),
                'TaxAmt': tax,
                'Freight': freight,
                'TotalDue': round(subtotal + tax + freight, 2)
            })
            po_id += 1

        self.data['Purchasing.PurchaseOrderHeader'] = pd.DataFrame(purchase_orders)
        self.data['Purchasing.PurchaseOrderDetail'] = pd.DataFrame(purchase_details)

        # --- Product Inventory ---
        inventory = []
        locations = [
            (1, 'Tool Crib'),
            (2, 'Sheet Metal Racks'),
            (3, 'Paint Shop'),
            (4, 'Paint Storage'),
            (5, 'Metal Storage'),
            (6, 'Miscellaneous Storage'),
            (7, 'Finished Goods Storage')
        ]
        self.data['Production.Location'] = pd.DataFrame(
            locations, columns=['LocationID', 'Name']
        )

        inv_id = 1
        for product_id in range(1, 351):
            num_locations = np.random.randint(1, 4)
            for loc_id in np.random.choice(range(1, 8), num_locations, replace=False):
                inventory.append({
                    'ProductID': product_id,
                    'LocationID': loc_id,
                    'Shelf': np.random.choice(['A', 'B', 'C', 'D', 'E']),
                    'Bin': np.random.randint(1, 100),
                    'Quantity': np.random.randint(0, 500)
                })
                inv_id += 1

        self.data['Production.ProductInventory'] = pd.DataFrame(inventory)

    def save_to_csv(self, output_dir: str = None):
        """Sauvegarde toutes les données en fichiers CSV"""
        output_dir = output_dir or self.config.OUTPUT_DIR
        os.makedirs(output_dir, exist_ok=True)

        for key, df in self.data.items():
            filepath = os.path.join(output_dir, f"{key.replace('.', '_')}.csv")
            df.to_csv(filepath, index=False)
            print(f"  Saved: {filepath}")

        print(f"\n[OK] {len(self.data)} fichiers sauvegardes dans {output_dir}")

    def get_data_summary(self) -> pd.DataFrame:
        """Retourne un résumé des données chargées"""
        summary = []
        for key, df in self.data.items():
            summary.append({
                'Table': key,
                'Rows': len(df),
                'Columns': len(df.columns),
                'Memory (MB)': round(df.memory_usage(deep=True).sum() / 1024 / 1024, 2)
            })
        return pd.DataFrame(summary)


# =============================================================================
# KPI CALCULATOR
# =============================================================================

class KPICalculator:
    """Classe pour calculer les KPIs à partir des données"""

    def __init__(self, data: Dict[str, pd.DataFrame]):
        self.data = data
        self.kpis = {}

    def calculate_all(self) -> Dict[str, any]:
        """Calcule tous les KPIs disponibles"""
        print("\n" + "="*60)
        print("CALCUL DES KPIs")
        print("="*60)

        # Sales KPIs
        self._calculate_sales_kpis()

        # Production KPIs
        self._calculate_production_kpis()

        # Purchasing KPIs
        self._calculate_purchasing_kpis()

        # HR KPIs
        self._calculate_hr_kpis()

        # Customer KPIs
        self._calculate_customer_kpis()

        # Inventory KPIs
        self._calculate_inventory_kpis()

        return self.kpis

    def _calculate_sales_kpis(self):
        """Calcule les KPIs de vente"""
        print("\n[SALES] KPIs")
        print("-" * 40)

        if 'Sales.SalesOrderHeader' not in self.data:
            print("  [WARN] Donnees de vente non disponibles")
            return

        orders = self.data['Sales.SalesOrderHeader']
        details = self.data.get('Sales.SalesOrderDetail', pd.DataFrame())

        # Total Revenue
        total_revenue = orders['TotalDue'].sum()
        self.kpis['S001_TotalRevenue'] = total_revenue
        print(f"  S001 Total Revenue: ${total_revenue:,.2f}")

        # Total Orders
        total_orders = len(orders)
        self.kpis['S011_TotalOrders'] = total_orders
        print(f"  S011 Total Orders: {total_orders:,}")

        # Average Order Value
        aov = total_revenue / total_orders if total_orders > 0 else 0
        self.kpis['S005_AverageOrderValue'] = aov
        print(f"  S005 Average Order Value: ${aov:,.2f}")

        # Total Units Sold
        if len(details) > 0:
            total_units = details['OrderQty'].sum()
            self.kpis['S013_TotalUnitsSold'] = total_units
            print(f"  S013 Total Units Sold: {total_units:,}")

        # Revenue by Territory
        if 'Sales.SalesTerritory' in self.data:
            revenue_by_territory = orders.groupby('TerritoryID')['TotalDue'].sum()
            self.kpis['S008_RevenueByTerritory'] = revenue_by_territory.to_dict()
            print(f"  S008 Revenue by Territory: {len(revenue_by_territory)} territories")

        # On-Time Delivery Rate
        if 'ShipDate' in orders.columns and 'DueDate' in orders.columns:
            orders_with_dates = orders.dropna(subset=['ShipDate', 'DueDate'])
            on_time = (orders_with_dates['ShipDate'] <= orders_with_dates['DueDate']).sum()
            on_time_rate = on_time / len(orders_with_dates) * 100 if len(orders_with_dates) > 0 else 0
            self.kpis['S032_OnTimeDeliveryRate'] = on_time_rate
            print(f"  S032 On-Time Delivery Rate: {on_time_rate:.1f}%")

        # Gross Profit (if product data available)
        if len(details) > 0 and 'Production.Product' in self.data:
            products = self.data['Production.Product']
            details_with_cost = details.merge(
                products[['ProductID', 'StandardCost']],
                on='ProductID',
                how='left'
            )
            cogs = (details_with_cost['OrderQty'] * details_with_cost['StandardCost']).sum()
            gross_profit = total_revenue - cogs
            gross_margin = (gross_profit / total_revenue * 100) if total_revenue > 0 else 0

            self.kpis['S025_GrossProfit'] = gross_profit
            self.kpis['S026_GrossMarginPercent'] = gross_margin
            print(f"  S025 Gross Profit: ${gross_profit:,.2f}")
            print(f"  S026 Gross Margin %: {gross_margin:.1f}%")

    def _calculate_production_kpis(self):
        """Calcule les KPIs de production"""
        print("\n[PRODUCTION] KPIs")
        print("-" * 40)

        if 'Production.WorkOrder' not in self.data:
            print("  [WARN] Donnees de production non disponibles")
            return

        work_orders = self.data['Production.WorkOrder']

        # Production Volume
        prod_volume = work_orders['OrderQty'].sum()
        self.kpis['P002_ProductionVolume'] = prod_volume
        print(f"  P002 Production Volume: {prod_volume:,} units")

        # Scrap Rate
        total_scrapped = work_orders['ScrappedQty'].sum()
        total_ordered = work_orders['OrderQty'].sum()
        scrap_rate = (total_scrapped / total_ordered * 100) if total_ordered > 0 else 0
        self.kpis['P009_ScrapRate'] = scrap_rate
        print(f"  P009 Scrap Rate: {scrap_rate:.2f}%")

        # Yield Rate
        yield_rate = 100 - scrap_rate
        self.kpis['P010_YieldRate'] = yield_rate
        print(f"  P010 Yield Rate: {yield_rate:.2f}%")

        # Work Orders Completed
        completed = len(work_orders[work_orders['EndDate'].notna()])
        self.kpis['P017_WorkOrdersCompleted'] = completed
        print(f"  P017 Work Orders Completed: {completed:,}")

        # Work Orders On Time
        if 'EndDate' in work_orders.columns and 'DueDate' in work_orders.columns:
            completed_orders = work_orders.dropna(subset=['EndDate', 'DueDate'])
            on_time = (completed_orders['EndDate'] <= completed_orders['DueDate']).sum()
            on_time_rate = on_time / len(completed_orders) * 100 if len(completed_orders) > 0 else 0
            self.kpis['P018_WorkOrdersOnTime'] = on_time_rate
            print(f"  P018 Work Orders On Time: {on_time_rate:.1f}%")

        # Scrap Cost
        if 'Production.Product' in self.data:
            products = self.data['Production.Product']
            wo_with_cost = work_orders.merge(
                products[['ProductID', 'StandardCost']],
                on='ProductID',
                how='left'
            )
            scrap_cost = (wo_with_cost['ScrappedQty'] * wo_with_cost['StandardCost']).sum()
            self.kpis['P013_ScrapCost'] = scrap_cost
            print(f"  P013 Scrap Cost: ${scrap_cost:,.2f}")

    def _calculate_purchasing_kpis(self):
        """Calcule les KPIs d'achat"""
        print("\n[PURCHASING] KPIs")
        print("-" * 40)

        if 'Purchasing.PurchaseOrderHeader' not in self.data:
            print("  [WARN] Donnees d'achat non disponibles")
            return

        po_headers = self.data['Purchasing.PurchaseOrderHeader']
        po_details = self.data.get('Purchasing.PurchaseOrderDetail', pd.DataFrame())

        # Total Purchase Spend
        total_spend = po_headers['TotalDue'].sum()
        self.kpis['PU001_TotalPurchaseSpend'] = total_spend
        print(f"  PU001 Total Purchase Spend: ${total_spend:,.2f}")

        # Total Purchase Orders
        total_pos = len(po_headers)
        self.kpis['PU009_TotalPurchaseOrders'] = total_pos
        print(f"  PU009 Total Purchase Orders: {total_pos:,}")

        # Average PO Value
        avg_po = total_spend / total_pos if total_pos > 0 else 0
        self.kpis['PU010_AveragePOValue'] = avg_po
        print(f"  PU010 Average PO Value: ${avg_po:,.2f}")

        # Rejection Rate (if detail data available)
        if len(po_details) > 0 and 'ReceivedQty' in po_details.columns:
            total_received = po_details['ReceivedQty'].sum()
            total_rejected = po_details['RejectedQty'].sum()
            rejection_rate = (total_rejected / total_received * 100) if total_received > 0 else 0
            self.kpis['PU017_RejectionRate'] = rejection_rate
            print(f"  PU017 Rejection Rate: {rejection_rate:.2f}%")

        # Spend by Vendor
        if 'Purchasing.Vendor' in self.data:
            spend_by_vendor = po_headers.groupby('VendorID')['TotalDue'].sum()
            self.kpis['PU002_SpendByVendor'] = spend_by_vendor.to_dict()
            print(f"  PU002 Spend tracked for {len(spend_by_vendor)} vendors")

    def _calculate_hr_kpis(self):
        """Calcule les KPIs RH"""
        print("\n[HR] KPIs")
        print("-" * 40)

        if 'HumanResources.Employee' not in self.data:
            print("  [WARN] Donnees RH non disponibles")
            return

        employees = self.data['HumanResources.Employee']

        # Total Headcount
        headcount = len(employees)
        self.kpis['H001_TotalHeadcount'] = headcount
        print(f"  H001 Total Headcount: {headcount}")

        # Headcount by Department
        if 'DepartmentID' in employees.columns and 'HumanResources.Department' in self.data:
            by_dept = employees.groupby('DepartmentID').size()
            self.kpis['H002_HeadcountByDepartment'] = by_dept.to_dict()
            print(f"  H002 Headcount across {len(by_dept)} departments")

        # Average Tenure
        if 'HireDate' in employees.columns:
            employees['Tenure'] = (pd.Timestamp.now() - pd.to_datetime(employees['HireDate'])).dt.days / 365
            avg_tenure = employees['Tenure'].mean()
            self.kpis['H009_AverageTenure'] = avg_tenure
            print(f"  H009 Average Tenure: {avg_tenure:.1f} years")

        # Gender Distribution
        if 'Gender' in employees.columns:
            gender_dist = employees['Gender'].value_counts(normalize=True) * 100
            self.kpis['H_GenderDistribution'] = gender_dist.to_dict()
            print(f"  Gender Distribution: M={gender_dist.get('M', 0):.1f}%, F={gender_dist.get('F', 0):.1f}%")

        # Sick Leave Usage
        if 'SickLeaveHours' in employees.columns:
            avg_sick = employees['SickLeaveHours'].mean()
            self.kpis['H013_SickLeaveUsage'] = avg_sick
            print(f"  H013 Avg Sick Leave: {avg_sick:.1f} hours")

        # Vacation Usage
        if 'VacationHours' in employees.columns:
            avg_vacation = employees['VacationHours'].mean()
            self.kpis['H014_VacationUsage'] = avg_vacation
            print(f"  H014 Avg Vacation: {avg_vacation:.1f} hours")

        # Revenue per Employee
        if 'S001_TotalRevenue' in self.kpis:
            rev_per_emp = self.kpis['S001_TotalRevenue'] / headcount
            self.kpis['H023_RevenuePerEmployee'] = rev_per_emp
            print(f"  H023 Revenue per Employee: ${rev_per_emp:,.2f}")

    def _calculate_customer_kpis(self):
        """Calcule les KPIs client"""
        print("\n[CUSTOMER] KPIs")
        print("-" * 40)

        if 'Sales.Customer' not in self.data:
            print("  [WARN] Donnees client non disponibles")
            return

        customers = self.data['Sales.Customer']
        orders = self.data.get('Sales.SalesOrderHeader', pd.DataFrame())

        # Total Customers
        total_customers = len(customers)
        self.kpis['C001_TotalCustomers'] = total_customers
        print(f"  C001 Total Customers: {total_customers:,}")

        # Customers by Territory
        if 'TerritoryID' in customers.columns:
            by_territory = customers.groupby('TerritoryID').size()
            self.kpis['C005_CustomersByTerritory'] = by_territory.to_dict()
            print(f"  C005 Customers across {len(by_territory)} territories")

        # Active Customers (with orders)
        if len(orders) > 0:
            active_customers = orders['CustomerID'].nunique()
            self.kpis['C_ActiveCustomers'] = active_customers
            print(f"  Active Customers (with orders): {active_customers:,}")

            # Average Revenue per Customer
            total_revenue = orders['TotalDue'].sum()
            arpc = total_revenue / active_customers if active_customers > 0 else 0
            self.kpis['C008_AverageRevenuePerCustomer'] = arpc
            print(f"  C008 Avg Revenue per Customer: ${arpc:,.2f}")

            # Repeat Purchase Rate
            orders_per_customer = orders.groupby('CustomerID').size()
            repeat_customers = (orders_per_customer > 1).sum()
            repeat_rate = repeat_customers / active_customers * 100 if active_customers > 0 else 0
            self.kpis['C014_RepeatPurchaseRate'] = repeat_rate
            print(f"  C014 Repeat Purchase Rate: {repeat_rate:.1f}%")

            # Purchase Frequency
            avg_orders = orders_per_customer.mean()
            self.kpis['C015_PurchaseFrequency'] = avg_orders
            print(f"  C015 Avg Orders per Customer: {avg_orders:.2f}")

    def _calculate_inventory_kpis(self):
        """Calcule les KPIs inventaire"""
        print("\n[INVENTORY] KPIs")
        print("-" * 40)

        if 'Production.ProductInventory' not in self.data:
            print("  [WARN] Donnees inventaire non disponibles")
            return

        inventory = self.data['Production.ProductInventory']
        products = self.data.get('Production.Product', pd.DataFrame())

        # Total Inventory Quantity
        total_qty = inventory['Quantity'].sum()
        self.kpis['I_TotalInventoryQty'] = total_qty
        print(f"  Total Inventory Quantity: {total_qty:,} units")

        # Total Inventory Value
        if len(products) > 0:
            inv_with_cost = inventory.merge(
                products[['ProductID', 'StandardCost']],
                on='ProductID',
                how='left'
            )
            total_value = (inv_with_cost['Quantity'] * inv_with_cost['StandardCost']).sum()
            self.kpis['I001_TotalInventoryValue'] = total_value
            print(f"  I001 Total Inventory Value: ${total_value:,.2f}")

        # SKUs in Stock
        skus_in_stock = inventory[inventory['Quantity'] > 0]['ProductID'].nunique()
        self.kpis['I_SKUsInStock'] = skus_in_stock
        print(f"  SKUs in Stock: {skus_in_stock}")

        # Items Below Reorder Point
        if len(products) > 0:
            inv_summary = inventory.groupby('ProductID')['Quantity'].sum().reset_index()
            inv_with_reorder = inv_summary.merge(
                products[['ProductID', 'ReorderPoint', 'SafetyStockLevel']],
                on='ProductID',
                how='left'
            )
            below_reorder = (inv_with_reorder['Quantity'] < inv_with_reorder['ReorderPoint']).sum()
            self.kpis['I017_ItemsBelowReorderPoint'] = below_reorder
            print(f"  I017 Items Below Reorder Point: {below_reorder}")

            # Items Below Safety Stock
            below_safety = (inv_with_reorder['Quantity'] < inv_with_reorder['SafetyStockLevel']).sum()
            self.kpis['I018_ItemsBelowSafetyStock'] = below_safety
            print(f"  I018 Items Below Safety Stock: {below_safety}")

        # Inventory by Location
        if 'Production.Location' in self.data:
            by_location = inventory.groupby('LocationID')['Quantity'].sum()
            self.kpis['I002_InventoryByLocation'] = by_location.to_dict()
            print(f"  I002 Inventory across {len(by_location)} locations")

    def get_kpi_summary(self) -> pd.DataFrame:
        """Retourne un résumé des KPIs calculés"""
        summary = []
        for kpi_id, value in self.kpis.items():
            if isinstance(value, (dict, pd.Series)):
                summary.append({
                    'KPI_ID': kpi_id,
                    'Value': f"[{len(value)} items]",
                    'Type': 'breakdown'
                })
            else:
                summary.append({
                    'KPI_ID': kpi_id,
                    'Value': value,
                    'Type': 'single'
                })
        return pd.DataFrame(summary)

    def export_kpis(self, filepath: str):
        """Exporte les KPIs en JSON"""
        import json

        # Convertir les valeurs non-sérialisables
        export_data = {}
        for k, v in self.kpis.items():
            if isinstance(v, pd.Series):
                export_data[k] = v.to_dict()
            elif isinstance(v, (int, float, str, dict, list)):
                export_data[k] = v
            else:
                export_data[k] = str(v)

        with open(filepath, 'w') as f:
            json.dump(export_data, f, indent=2, default=str)

        print(f"\n[OK] KPIs exportes vers {filepath}")


# =============================================================================
# DATA EXPLORER
# =============================================================================

class DataExplorer:
    """Classe pour explorer les données"""

    def __init__(self, data: Dict[str, pd.DataFrame]):
        self.data = data

    def profile_table(self, table_name: str) -> Dict:
        """Génère un profil de données pour une table"""
        if table_name not in self.data:
            return {"error": f"Table {table_name} not found"}

        df = self.data[table_name]

        profile = {
            'table_name': table_name,
            'rows': len(df),
            'columns': len(df.columns),
            'memory_mb': round(df.memory_usage(deep=True).sum() / 1024 / 1024, 2),
            'columns_info': {}
        }

        for col in df.columns:
            col_info = {
                'dtype': str(df[col].dtype),
                'non_null': df[col].notna().sum(),
                'null_pct': round(df[col].isna().mean() * 100, 1),
                'unique': df[col].nunique()
            }

            if df[col].dtype in ['int64', 'float64']:
                col_info['min'] = df[col].min()
                col_info['max'] = df[col].max()
                col_info['mean'] = round(df[col].mean(), 2)

            profile['columns_info'][col] = col_info

        return profile

    def find_relationships(self) -> List[Dict]:
        """Détecte les relations potentielles entre tables"""
        relationships = []

        # Chercher les colonnes ID communes
        all_columns = {}
        for table_name, df in self.data.items():
            for col in df.columns:
                if col.endswith('ID'):
                    if col not in all_columns:
                        all_columns[col] = []
                    all_columns[col].append(table_name)

        # Identifier les relations
        for col, tables in all_columns.items():
            if len(tables) > 1:
                for i, t1 in enumerate(tables):
                    for t2 in tables[i+1:]:
                        relationships.append({
                            'column': col,
                            'table1': t1,
                            'table2': t2
                        })

        return relationships

    def validate_ontology_mapping(self, ontology_classes: List[str]) -> Dict:
        """Valide le mapping entre données et ontologie"""
        mapping_status = {}

        for table_name in self.data.keys():
            # Extraire le nom de classe potentiel
            class_name = table_name.split('.')[-1]

            # Chercher dans les classes de l'ontologie
            matched = any(class_name.lower() in oc.lower() for oc in ontology_classes)

            mapping_status[table_name] = {
                'class_name': class_name,
                'mapped': matched,
                'columns': list(self.data[table_name].columns)
            }

        return mapping_status


# =============================================================================
# MAIN SCRIPT
# =============================================================================

def main():
    """Script principal pour l'import et l'exploration des données"""

    print("\n" + "="*60)
    print("ADVENTUREWORKS DATA IMPORT & EXPLORATION")
    print("="*60)

    # Initialiser le loader
    loader = AdventureWorksLoader()

    # Option 1: Générer des données d'exemple
    print("\n1. Génération des données d'exemple...")
    data = loader.download_sample_data()

    # Afficher le résumé
    print("\n" + "-"*60)
    print("RÉSUMÉ DES DONNÉES")
    print("-"*60)
    summary = loader.get_data_summary()
    print(summary.to_string(index=False))

    # Sauvegarder en CSV
    print("\n2. Sauvegarde des données en CSV...")
    loader.save_to_csv()

    # Calculer les KPIs
    print("\n3. Calcul des KPIs...")
    calculator = KPICalculator(data)
    kpis = calculator.calculate_all()

    # Exporter les KPIs
    kpi_file = os.path.join(Config.OUTPUT_DIR, "kpis_calculated.json")
    calculator.export_kpis(kpi_file)

    # Explorer les données
    print("\n" + "="*60)
    print("EXPLORATION DES DONNÉES")
    print("="*60)

    explorer = DataExplorer(data)

    # Détecter les relations
    print("\n4. Relations détectées entre tables:")
    relationships = explorer.find_relationships()
    for rel in relationships[:10]:  # Afficher les 10 premières
        print(f"  {rel['column']}: {rel['table1']} <-> {rel['table2']}")
    if len(relationships) > 10:
        print(f"  ... et {len(relationships) - 10} autres relations")

    # Résumé final
    print("\n" + "="*60)
    print("RÉSUMÉ FINAL")
    print("="*60)
    print(f"  Tables chargées: {len(data)}")
    print(f"  KPIs calculés: {len(kpis)}")
    print(f"  Relations détectées: {len(relationships)}")
    print(f"  Fichiers générés dans: {Config.OUTPUT_DIR}")

    print("\n[SUCCESS] Import et exploration termines avec succes!")

    return data, kpis


if __name__ == "__main__":
    data, kpis = main()
