"""
AdventureWorks SQLite Database Schema Creation
Creates all tables matching the CSV data structure with proper relationships
"""

import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'adventureworks.db')

def create_database():
    """Create SQLite database with all AdventureWorks tables"""

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Enable foreign keys
    cursor.execute("PRAGMA foreign_keys = ON")

    # ============================================
    # SALES TABLES
    # ============================================

    # Sales Territory (referenced by other tables)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS SalesTerritory (
            TerritoryID INTEGER PRIMARY KEY,
            Name TEXT NOT NULL,
            CountryRegionCode TEXT,
            "Group" TEXT
        )
    ''')

    # Sales Person
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS SalesPerson (
            BusinessEntityID INTEGER PRIMARY KEY,
            TerritoryID INTEGER,
            SalesQuota REAL,
            Bonus REAL,
            CommissionPct REAL,
            SalesYTD REAL,
            SalesLastYear REAL,
            FOREIGN KEY (TerritoryID) REFERENCES SalesTerritory(TerritoryID)
        )
    ''')

    # Customer
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS Customer (
            CustomerID INTEGER PRIMARY KEY,
            TerritoryID INTEGER,
            AccountNumber TEXT,
            CustomerType TEXT,
            FOREIGN KEY (TerritoryID) REFERENCES SalesTerritory(TerritoryID)
        )
    ''')

    # Sales Order Header
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS SalesOrderHeader (
            SalesOrderID INTEGER PRIMARY KEY,
            OrderDate TEXT,
            DueDate TEXT,
            ShipDate TEXT,
            Status INTEGER,
            OnlineOrderFlag INTEGER,
            CustomerID INTEGER,
            SalesPersonID INTEGER,
            TerritoryID INTEGER,
            SubTotal REAL,
            TaxAmt REAL,
            Freight REAL,
            TotalDue REAL,
            FOREIGN KEY (CustomerID) REFERENCES Customer(CustomerID),
            FOREIGN KEY (SalesPersonID) REFERENCES SalesPerson(BusinessEntityID),
            FOREIGN KEY (TerritoryID) REFERENCES SalesTerritory(TerritoryID)
        )
    ''')

    # ============================================
    # PRODUCTION TABLES
    # ============================================

    # Product Category
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ProductCategory (
            ProductCategoryID INTEGER PRIMARY KEY,
            Name TEXT NOT NULL
        )
    ''')

    # Product Subcategory
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ProductSubcategory (
            ProductSubcategoryID INTEGER PRIMARY KEY,
            ProductCategoryID INTEGER,
            Name TEXT NOT NULL,
            FOREIGN KEY (ProductCategoryID) REFERENCES ProductCategory(ProductCategoryID)
        )
    ''')

    # Product
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS Product (
            ProductID INTEGER PRIMARY KEY,
            Name TEXT NOT NULL,
            ProductNumber TEXT,
            ProductSubcategoryID INTEGER,
            ListPrice REAL,
            StandardCost REAL,
            SafetyStockLevel INTEGER,
            ReorderPoint INTEGER,
            Color TEXT,
            Size TEXT,
            Weight REAL,
            FOREIGN KEY (ProductSubcategoryID) REFERENCES ProductSubcategory(ProductSubcategoryID)
        )
    ''')

    # Sales Order Detail (depends on SalesOrderHeader and Product)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS SalesOrderDetail (
            SalesOrderID INTEGER,
            SalesOrderDetailID INTEGER,
            ProductID INTEGER,
            OrderQty INTEGER,
            UnitPrice REAL,
            UnitPriceDiscount REAL,
            LineTotal REAL,
            PRIMARY KEY (SalesOrderID, SalesOrderDetailID),
            FOREIGN KEY (SalesOrderID) REFERENCES SalesOrderHeader(SalesOrderID),
            FOREIGN KEY (ProductID) REFERENCES Product(ProductID)
        )
    ''')

    # Location
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS Location (
            LocationID INTEGER PRIMARY KEY,
            Name TEXT NOT NULL
        )
    ''')

    # Product Inventory
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ProductInventory (
            ProductID INTEGER,
            LocationID INTEGER,
            Shelf TEXT,
            Bin INTEGER,
            Quantity INTEGER,
            PRIMARY KEY (ProductID, LocationID),
            FOREIGN KEY (ProductID) REFERENCES Product(ProductID),
            FOREIGN KEY (LocationID) REFERENCES Location(LocationID)
        )
    ''')

    # Work Order
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS WorkOrder (
            WorkOrderID INTEGER PRIMARY KEY,
            ProductID INTEGER,
            OrderQty INTEGER,
            StockedQty INTEGER,
            ScrappedQty INTEGER,
            StartDate TEXT,
            EndDate TEXT,
            DueDate TEXT,
            ScrapReasonID INTEGER,
            FOREIGN KEY (ProductID) REFERENCES Product(ProductID)
        )
    ''')

    # ============================================
    # PURCHASING TABLES
    # ============================================

    # Vendor
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS Vendor (
            BusinessEntityID INTEGER PRIMARY KEY,
            Name TEXT NOT NULL,
            AccountNumber TEXT,
            CreditRating INTEGER,
            ActiveFlag INTEGER
        )
    ''')

    # Purchase Order Header
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS PurchaseOrderHeader (
            PurchaseOrderID INTEGER PRIMARY KEY,
            VendorID INTEGER,
            OrderDate TEXT,
            ShipDate TEXT,
            Status INTEGER,
            SubTotal REAL,
            TaxAmt REAL,
            Freight REAL,
            TotalDue REAL,
            FOREIGN KEY (VendorID) REFERENCES Vendor(BusinessEntityID)
        )
    ''')

    # Purchase Order Detail
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS PurchaseOrderDetail (
            PurchaseOrderID INTEGER,
            PurchaseOrderDetailID INTEGER,
            ProductID INTEGER,
            OrderQty INTEGER,
            UnitPrice REAL,
            LineTotal REAL,
            ReceivedQty REAL,
            RejectedQty REAL,
            DueDate TEXT,
            PRIMARY KEY (PurchaseOrderID, PurchaseOrderDetailID),
            FOREIGN KEY (PurchaseOrderID) REFERENCES PurchaseOrderHeader(PurchaseOrderID),
            FOREIGN KEY (ProductID) REFERENCES Product(ProductID)
        )
    ''')

    # ============================================
    # HUMAN RESOURCES TABLES
    # ============================================

    # Department
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS Department (
            DepartmentID INTEGER PRIMARY KEY,
            Name TEXT NOT NULL,
            GroupName TEXT
        )
    ''')

    # Employee
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS Employee (
            BusinessEntityID INTEGER PRIMARY KEY,
            JobTitle TEXT,
            BirthDate TEXT,
            HireDate TEXT,
            Gender TEXT,
            VacationHours INTEGER,
            SickLeaveHours INTEGER,
            DepartmentID INTEGER,
            FOREIGN KEY (DepartmentID) REFERENCES Department(DepartmentID)
        )
    ''')

    # ============================================
    # KPI HISTORY TABLE (for storing calculated KPIs)
    # ============================================

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS KPIHistory (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            kpi_code TEXT NOT NULL,
            kpi_name TEXT NOT NULL,
            category TEXT NOT NULL,
            value REAL NOT NULL,
            period_type TEXT NOT NULL,  -- 'daily', 'weekly', 'monthly'
            period_date TEXT NOT NULL,
            dimension_type TEXT,  -- 'product', 'territory', 'vendor', etc.
            dimension_value TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # ============================================
    # ANOMALY TABLE (for storing detected anomalies)
    # ============================================

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS Anomaly (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            kpi_code TEXT NOT NULL,
            detected_value REAL NOT NULL,
            expected_min REAL,
            expected_max REAL,
            deviation_score REAL,
            severity TEXT,  -- 'info', 'warning', 'critical'
            detection_method TEXT,
            period_date TEXT NOT NULL,
            root_causes TEXT,  -- JSON array of potential causes
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # ============================================
    # CREATE INDEXES FOR PERFORMANCE
    # ============================================

    # Sales indexes
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_soh_orderdate ON SalesOrderHeader(OrderDate)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_soh_customerid ON SalesOrderHeader(CustomerID)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_soh_territoryid ON SalesOrderHeader(TerritoryID)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_sod_productid ON SalesOrderDetail(ProductID)')

    # Production indexes
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_wo_startdate ON WorkOrder(StartDate)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_wo_productid ON WorkOrder(ProductID)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_pi_productid ON ProductInventory(ProductID)')

    # Purchasing indexes
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_poh_orderdate ON PurchaseOrderHeader(OrderDate)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_poh_vendorid ON PurchaseOrderHeader(VendorID)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_pod_productid ON PurchaseOrderDetail(ProductID)')

    # KPI History indexes
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_kpi_code ON KPIHistory(kpi_code)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_kpi_date ON KPIHistory(period_date)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_kpi_category ON KPIHistory(category)')

    # Anomaly indexes
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_anomaly_kpi ON Anomaly(kpi_code)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_anomaly_date ON Anomaly(period_date)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_anomaly_severity ON Anomaly(severity)')

    conn.commit()
    conn.close()

    print(f"Database created successfully at: {DB_PATH}")
    return DB_PATH


def get_connection():
    """Get a connection to the database"""
    return sqlite3.connect(DB_PATH)


if __name__ == '__main__':
    create_database()
