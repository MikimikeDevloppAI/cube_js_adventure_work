"""
AdventureWorks Data Import Script
Imports all CSV files from raw_data/ into the SQLite database
"""

import sqlite3
import pandas as pd
import os
from pathlib import Path
from create_schema import create_database, DB_PATH

# Base paths
BASE_DIR = Path(__file__).parent.parent
RAW_DATA_DIR = BASE_DIR / 'data_exploration' / 'raw_data'

# CSV to Table mapping
CSV_TABLE_MAPPING = {
    # Sales
    'Sales_SalesTerritory.csv': 'SalesTerritory',
    'Sales_SalesPerson.csv': 'SalesPerson',
    'Sales_Customer.csv': 'Customer',
    'Sales_SalesOrderHeader.csv': 'SalesOrderHeader',
    'Sales_SalesOrderDetail.csv': 'SalesOrderDetail',

    # Production
    'Production_ProductCategory.csv': 'ProductCategory',
    'Production_ProductSubcategory.csv': 'ProductSubcategory',
    'Production_Product.csv': 'Product',
    'Production_Location.csv': 'Location',
    'Production_ProductInventory.csv': 'ProductInventory',
    'Production_WorkOrder.csv': 'WorkOrder',

    # Purchasing
    'Purchasing_Vendor.csv': 'Vendor',
    'Purchasing_PurchaseOrderHeader.csv': 'PurchaseOrderHeader',
    'Purchasing_PurchaseOrderDetail.csv': 'PurchaseOrderDetail',

    # Human Resources
    'HumanResources_Department.csv': 'Department',
    'HumanResources_Employee.csv': 'Employee',
}

# Column mappings (CSV column name -> DB column name)
COLUMN_MAPPINGS = {
    'SalesTerritory': {
        'TerritoryID': 'TerritoryID',
        'Name': 'Name',
        'CountryRegionCode': 'CountryRegionCode',
        'Group': 'Group'
    },
    'SalesPerson': {
        'BusinessEntityID': 'BusinessEntityID',
        'TerritoryID': 'TerritoryID',
        'SalesQuota': 'SalesQuota',
        'Bonus': 'Bonus',
        'CommissionPct': 'CommissionPct',
        'SalesYTD': 'SalesYTD',
        'SalesLastYear': 'SalesLastYear'
    },
    'Customer': {
        'CustomerID': 'CustomerID',
        'TerritoryID': 'TerritoryID',
        'AccountNumber': 'AccountNumber',
        'CustomerType': 'CustomerType'
    },
    'SalesOrderHeader': {
        'SalesOrderID': 'SalesOrderID',
        'OrderDate': 'OrderDate',
        'DueDate': 'DueDate',
        'ShipDate': 'ShipDate',
        'Status': 'Status',
        'OnlineOrderFlag': 'OnlineOrderFlag',
        'CustomerID': 'CustomerID',
        'SalesPersonID': 'SalesPersonID',
        'TerritoryID': 'TerritoryID',
        'SubTotal': 'SubTotal',
        'TaxAmt': 'TaxAmt',
        'Freight': 'Freight',
        'TotalDue': 'TotalDue'
    },
    'SalesOrderDetail': {
        'SalesOrderID': 'SalesOrderID',
        'SalesOrderDetailID': 'SalesOrderDetailID',
        'ProductID': 'ProductID',
        'OrderQty': 'OrderQty',
        'UnitPrice': 'UnitPrice',
        'UnitPriceDiscount': 'UnitPriceDiscount',
        'LineTotal': 'LineTotal'
    },
    'ProductCategory': {
        'ProductCategoryID': 'ProductCategoryID',
        'Name': 'Name'
    },
    'ProductSubcategory': {
        'ProductSubcategoryID': 'ProductSubcategoryID',
        'ProductCategoryID': 'ProductCategoryID',
        'Name': 'Name'
    },
    'Product': {
        'ProductID': 'ProductID',
        'Name': 'Name',
        'ProductNumber': 'ProductNumber',
        'ProductSubcategoryID': 'ProductSubcategoryID',
        'ListPrice': 'ListPrice',
        'StandardCost': 'StandardCost',
        'SafetyStockLevel': 'SafetyStockLevel',
        'ReorderPoint': 'ReorderPoint',
        'Color': 'Color',
        'Size': 'Size',
        'Weight': 'Weight'
    },
    'Location': {
        'LocationID': 'LocationID',
        'Name': 'Name'
    },
    'ProductInventory': {
        'ProductID': 'ProductID',
        'LocationID': 'LocationID',
        'Shelf': 'Shelf',
        'Bin': 'Bin',
        'Quantity': 'Quantity'
    },
    'WorkOrder': {
        'WorkOrderID': 'WorkOrderID',
        'ProductID': 'ProductID',
        'OrderQty': 'OrderQty',
        'StockedQty': 'StockedQty',
        'ScrappedQty': 'ScrappedQty',
        'StartDate': 'StartDate',
        'EndDate': 'EndDate',
        'DueDate': 'DueDate',
        'ScrapReasonID': 'ScrapReasonID'
    },
    'Vendor': {
        'BusinessEntityID': 'BusinessEntityID',
        'Name': 'Name',
        'AccountNumber': 'AccountNumber',
        'CreditRating': 'CreditRating',
        'ActiveFlag': 'ActiveFlag'
    },
    'PurchaseOrderHeader': {
        'PurchaseOrderID': 'PurchaseOrderID',
        'VendorID': 'VendorID',
        'OrderDate': 'OrderDate',
        'ShipDate': 'ShipDate',
        'Status': 'Status',
        'SubTotal': 'SubTotal',
        'TaxAmt': 'TaxAmt',
        'Freight': 'Freight',
        'TotalDue': 'TotalDue'
    },
    'PurchaseOrderDetail': {
        'PurchaseOrderID': 'PurchaseOrderID',
        'PurchaseOrderDetailID': 'PurchaseOrderDetailID',
        'ProductID': 'ProductID',
        'OrderQty': 'OrderQty',
        'UnitPrice': 'UnitPrice',
        'LineTotal': 'LineTotal',
        'ReceivedQty': 'ReceivedQty',
        'RejectedQty': 'RejectedQty',
        'DueDate': 'DueDate'
    },
    'Department': {
        'DepartmentID': 'DepartmentID',
        'Name': 'Name',
        'GroupName': 'GroupName'
    },
    'Employee': {
        'BusinessEntityID': 'BusinessEntityID',
        'JobTitle': 'JobTitle',
        'BirthDate': 'BirthDate',
        'HireDate': 'HireDate',
        'Gender': 'Gender',
        'VacationHours': 'VacationHours',
        'SickLeaveHours': 'SickLeaveHours',
        'DepartmentID': 'DepartmentID'
    }
}

# Import order (respects foreign key dependencies)
IMPORT_ORDER = [
    # Reference tables first
    'Sales_SalesTerritory.csv',
    'Production_ProductCategory.csv',
    'Production_ProductSubcategory.csv',
    'Production_Product.csv',
    'Production_Location.csv',
    'HumanResources_Department.csv',
    'Purchasing_Vendor.csv',

    # Then dependent tables
    'Sales_SalesPerson.csv',
    'Sales_Customer.csv',
    'Sales_SalesOrderHeader.csv',
    'Sales_SalesOrderDetail.csv',
    'Production_ProductInventory.csv',
    'Production_WorkOrder.csv',
    'Purchasing_PurchaseOrderHeader.csv',
    'Purchasing_PurchaseOrderDetail.csv',
    'HumanResources_Employee.csv',
]


def clean_dataframe(df, table_name):
    """Clean and prepare dataframe for import"""

    # Get expected columns for this table
    expected_cols = list(COLUMN_MAPPINGS.get(table_name, {}).keys())

    # Keep only columns that exist in both CSV and mapping
    available_cols = [col for col in expected_cols if col in df.columns]
    df = df[available_cols].copy()

    # Rename columns if needed
    column_map = COLUMN_MAPPINGS.get(table_name, {})
    df = df.rename(columns=column_map)

    # Handle NULL values
    df = df.where(pd.notnull(df), None)

    # Convert date columns to string format
    date_columns = ['OrderDate', 'DueDate', 'ShipDate', 'StartDate', 'EndDate',
                    'BirthDate', 'HireDate']
    for col in date_columns:
        if col in df.columns:
            df[col] = pd.to_datetime(df[col], errors='coerce').dt.strftime('%Y-%m-%d')

    return df


def import_csv_to_table(csv_file, table_name, conn):
    """Import a single CSV file into a database table"""

    csv_path = RAW_DATA_DIR / csv_file

    if not csv_path.exists():
        print(f"  WARNING: {csv_file} not found, skipping...")
        return 0

    # Read CSV
    df = pd.read_csv(csv_path)

    # Clean data
    df = clean_dataframe(df, table_name)

    if df.empty:
        print(f"  WARNING: {csv_file} has no valid data after cleaning")
        return 0

    # Import to database
    try:
        df.to_sql(table_name, conn, if_exists='append', index=False)
        return len(df)
    except Exception as e:
        print(f"  ERROR importing {csv_file}: {e}")
        return 0


def import_all_data():
    """Import all CSV files into the database"""

    print("=" * 60)
    print("AdventureWorks Data Import")
    print("=" * 60)

    # Create database schema first
    print("\n1. Creating database schema...")
    create_database()

    # Connect to database
    conn = sqlite3.connect(DB_PATH)

    # Clear existing data (for re-import)
    print("\n2. Clearing existing data...")
    cursor = conn.cursor()
    for csv_file in reversed(IMPORT_ORDER):
        table_name = CSV_TABLE_MAPPING.get(csv_file)
        if table_name:
            cursor.execute(f'DELETE FROM {table_name}')
    conn.commit()

    # Import data in order
    print("\n3. Importing CSV files...")
    total_records = 0

    for csv_file in IMPORT_ORDER:
        table_name = CSV_TABLE_MAPPING.get(csv_file)
        if table_name:
            print(f"  Importing {csv_file} -> {table_name}...", end=' ')
            count = import_csv_to_table(csv_file, table_name, conn)
            print(f"{count:,} records")
            total_records += count

    conn.commit()

    # Verify import
    print("\n4. Verifying import...")
    cursor = conn.cursor()
    for csv_file in IMPORT_ORDER:
        table_name = CSV_TABLE_MAPPING.get(csv_file)
        if table_name:
            cursor.execute(f'SELECT COUNT(*) FROM {table_name}')
            count = cursor.fetchone()[0]
            print(f"  {table_name}: {count:,} records")

    conn.close()

    print("\n" + "=" * 60)
    print(f"Import complete! Total records: {total_records:,}")
    print(f"Database location: {DB_PATH}")
    print("=" * 60)

    return total_records


def get_table_stats():
    """Get statistics about all tables"""

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    stats = {}
    for table_name in set(CSV_TABLE_MAPPING.values()):
        try:
            cursor.execute(f'SELECT COUNT(*) FROM {table_name}')
            stats[table_name] = cursor.fetchone()[0]
        except:
            stats[table_name] = 0

    conn.close()
    return stats


if __name__ == '__main__':
    import_all_data()
