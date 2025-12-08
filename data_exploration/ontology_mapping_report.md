================================================================================
RAPPORT D'ANALYSE - MAPPING ONTOLOGIE vs DONNEES
Date: 2025-12-08 14:05:20
================================================================================

================================================================================
1. RESUME DES DONNEES ANALYSEES
================================================================================

Tables analysees: 16
Total lignes: 267,254
Total colonnes: 101

| Table | Lignes | Colonnes | Cles Primaires | Cles Etrangeres |
|-------|--------|----------|----------------|-----------------|
| HumanResources.Department | 16 | 3 | DepartmentID | - |
| HumanResources.Employee | 290 | 8 | BusinessEntityID | DepartmentID |
| Production.Location | 7 | 2 | LocationID | - |
| Production.Product | 350 | 11 | ProductID | ProductSubcategoryID |
| Production.ProductCategory | 4 | 2 | ProductCategoryID | - |
| Production.ProductInventory | 696 | 5 | - | ProductID, LocationID |
| Production.ProductSubcategory | 29 | 3 | ProductSubcategoryID | ProductCategoryID |
| Production.WorkOrder | 72,591 | 9 | WorkOrderID | ProductID, ScrapReasonID |
| Purchasing.PurchaseOrderDetail | 12,014 | 9 | PurchaseOrderDetailID | PurchaseOrderID, ProductID |
| Purchasing.PurchaseOrderHeader | 4,012 | 9 | PurchaseOrderID | VendorID |
| Purchasing.Vendor | 104 | 5 | BusinessEntityID | - |
| Sales.Customer | 19,820 | 4 | CustomerID | TerritoryID |
| Sales.SalesOrderDetail | 125,829 | 7 | SalesOrderDetailID | SalesOrderID, ProductID |
| Sales.SalesOrderHeader | 31,465 | 13 | SalesOrderID | CustomerID, SalesPersonID, TerritoryID |
| Sales.SalesPerson | 17 | 7 | BusinessEntityID | TerritoryID |
| Sales.SalesTerritory | 10 | 4 | TerritoryID | - |

================================================================================
2. DETAIL DES COLONNES PAR TABLE
================================================================================

### HumanResources.Department
Lignes: 16

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| DepartmentID | int64 | 16 | 16 | 1.00 | 16.00 | 8.50 |
| Name | object | 16 | 16 | - | - | - |
| GroupName | object | 16 | 6 | - | - | - |

### HumanResources.Employee
Lignes: 290

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| BusinessEntityID | int64 | 290 | 290 | 1.00 | 290.00 | 145.50 |
| JobTitle | object | 290 | 8 | - | - | - |
| BirthDate | object | 290 | 290 | - | - | - |
| HireDate | object | 290 | 276 | - | - | - |
| Gender | object | 290 | 2 | - | - | - |
| VacationHours | int64 | 290 | 95 | 1.00 | 98.00 | 47.34 |
| SickLeaveHours | int64 | 290 | 78 | - | 79.00 | 40.88 |
| DepartmentID | int64 | 290 | 16 | 1.00 | 16.00 | 8.30 |

### Production.Location
Lignes: 7

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| LocationID | int64 | 7 | 7 | 1.00 | 7.00 | 4.00 |
| Name | object | 7 | 7 | - | - | - |

### Production.Product
Lignes: 350

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| ProductID | int64 | 350 | 350 | 1.00 | 350.00 | 175.50 |
| Name | object | 350 | 350 | - | - | - |
| ProductNumber | object | 350 | 350 | - | - | - |
| ProductSubcategoryID | int64 | 350 | 29 | 1.00 | 29.00 | 15.72 |
| ListPrice | float64 | 350 | 349 | 5.90 | 3,268.27 | 312.57 |
| StandardCost | float64 | 350 | 349 | 3.05 | 1,775.22 | 166.41 |
| SafetyStockLevel | int64 | 350 | 288 | 100.00 | 991.00 | 546.17 |
| ReorderPoint | int64 | 350 | 235 | 51.00 | 499.00 | 280.74 |
| Color | object | 286 | 5 | - | - | - |
| Size | object | 278 | 4 | - | - | - |
| Weight | float64 | 240 | 226 | 0.23 | 24.83 | 12.54 |

### Production.ProductCategory
Lignes: 4

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| ProductCategoryID | int64 | 4 | 4 | 1.00 | 4.00 | 2.50 |
| Name | object | 4 | 4 | - | - | - |

### Production.ProductInventory
Lignes: 696

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| ProductID | int64 | 696 | 350 | 1.00 | 350.00 | 178.44 |
| LocationID | int64 | 696 | 7 | 1.00 | 7.00 | 4.12 |
| Shelf | object | 696 | 5 | - | - | - |
| Bin | int64 | 696 | 99 | 1.00 | 99.00 | 49.96 |
| Quantity | int64 | 696 | 374 | - | 499.00 | 241.17 |

### Production.ProductSubcategory
Lignes: 29

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| ProductSubcategoryID | int64 | 29 | 29 | 1.00 | 29.00 | 15.00 |
| ProductCategoryID | int64 | 29 | 4 | 1.00 | 4.00 | 2.72 |
| Name | object | 29 | 29 | - | - | - |

### Production.WorkOrder
Lignes: 72,591

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| WorkOrderID | int64 | 72,591 | 72,591 | 1.00 | 72,591.00 | 36,296.00 |
| ProductID | int64 | 72,591 | 350 | 1.00 | 350.00 | 175.49 |
| OrderQty | int64 | 72,591 | 490 | 10.00 | 499.00 | 254.49 |
| StockedQty | int64 | 72,591 | 490 | 10.00 | 499.00 | 248.61 |
| ScrappedQty | int64 | 72,591 | 25 | - | 24.00 | 5.88 |
| StartDate | object | 72,591 | 1,400 | - | - | - |
| EndDate | object | 72,591 | 1,412 | - | - | - |
| DueDate | object | 72,591 | 1,413 | - | - | - |
| ScrapReasonID | float64 | 61,525 | 16 | 1.00 | 16.00 | 8.49 |

### Purchasing.PurchaseOrderDetail
Lignes: 12,014

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| PurchaseOrderID | int64 | 12,014 | 4,012 | 1.00 | 4,012.00 | 1,986.77 |
| PurchaseOrderDetailID | int64 | 12,014 | 12,014 | 1.00 | 12,014.00 | 6,007.50 |
| ProductID | int64 | 12,014 | 350 | 1.00 | 350.00 | 177.15 |
| OrderQty | int64 | 12,014 | 450 | 50.00 | 499.00 | 273.91 |
| UnitPrice | float64 | 12,014 | 9,273 | 2.77 | 1,943.27 | 166.07 |
| LineTotal | float64 | 12,014 | 12,003 | 208.31 | 896,778.74 | 45,786.40 |
| ReceivedQty | int64 | 12,014 | 457 | 43.00 | 499.00 | 271.24 |
| RejectedQty | int64 | 12,014 | 15 | - | 14.00 | 3.58 |
| DueDate | object | 12,014 | 1,414 | - | - | - |

### Purchasing.PurchaseOrderHeader
Lignes: 4,012

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| PurchaseOrderID | int64 | 4,012 | 4,012 | 1.00 | 4,012.00 | 2,006.50 |
| VendorID | int64 | 4,012 | 104 | 1.00 | 104.00 | 52.29 |
| OrderDate | object | 4,012 | 1,314 | - | - | - |
| ShipDate | object | 4,012 | 1,325 | - | - | - |
| Status | int64 | 4,012 | 4 | 1.00 | 4.00 | 3.60 |
| SubTotal | float64 | 4,012 | 4,011 | 233.98 | 1,337,796.98 | 137,108.14 |
| TaxAmt | float64 | 4,012 | 4,008 | 18.72 | 107,023.76 | 10,968.65 |
| Freight | float64 | 4,012 | 3,992 | 3.68 | 38,581.61 | 2,778.39 |
| TotalDue | float64 | 4,012 | 4,011 | 256.38 | 1,465,841.90 | 150,855.17 |

### Purchasing.Vendor
Lignes: 104

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| BusinessEntityID | int64 | 104 | 104 | 1.00 | 104.00 | 52.50 |
| Name | object | 104 | 104 | - | - | - |
| AccountNumber | object | 104 | 104 | - | - | - |
| CreditRating | int64 | 104 | 5 | 1.00 | 5.00 | 3.26 |
| ActiveFlag | bool | 104 | 2 | - | - | - |

### Sales.Customer
Lignes: 19,820

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| CustomerID | int64 | 19,820 | 19,820 | 1.00 | 19,820.00 | 9,910.50 |
| TerritoryID | int64 | 19,820 | 10 | 1.00 | 10.00 | 5.55 |
| AccountNumber | object | 19,820 | 19,820 | - | - | - |
| CustomerType | object | 19,820 | 2 | - | - | - |

### Sales.SalesOrderDetail
Lignes: 125,829

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| SalesOrderID | int64 | 125,829 | 31,465 | 1.00 | 31,465.00 | 15,738.91 |
| SalesOrderDetailID | int64 | 125,829 | 125,829 | 1.00 | 125,829.00 | 62,915.00 |
| ProductID | int64 | 125,829 | 350 | 1.00 | 350.00 | 175.74 |
| OrderQty | int64 | 125,829 | 9 | 1.00 | 9.00 | 4.99 |
| UnitPrice | float64 | 125,829 | 349 | 5.90 | 3,268.27 | 315.17 |
| UnitPriceDiscount | float64 | 125,829 | 4 | - | 0.15 | 0.05 |
| LineTotal | float64 | 125,829 | 12,103 | 5.02 | 29,414.43 | 1,494.39 |

### Sales.SalesOrderHeader
Lignes: 31,465

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| SalesOrderID | int64 | 31,465 | 31,465 | 1.00 | 31,465.00 | 15,733.00 |
| OrderDate | object | 31,465 | 1,460 | - | - | - |
| DueDate | object | 31,465 | 1,473 | - | - | - |
| ShipDate | object | 31,465 | 1,470 | - | - | - |
| Status | int64 | 31,465 | 6 | 1.00 | 6.00 | 4.92 |
| OnlineOrderFlag | bool | 31,465 | 2 | - | - | - |
| CustomerID | int64 | 31,465 | 15,737 | 2.00 | 19,820.00 | 9,929.47 |
| SalesPersonID | float64 | 22,039 | 17 | 1.00 | 17.00 | 8.99 |
| TerritoryID | int64 | 31,465 | 10 | 1.00 | 10.00 | 5.58 |
| SubTotal | float64 | 31,465 | 30,156 | 5.90 | 68,622.95 | 5,976.08 |
| TaxAmt | float64 | 31,465 | 26,048 | 0.47 | 5,489.84 | 478.09 |
| Freight | float64 | 31,465 | 21,951 | 0.13 | 2,333.15 | 208.83 |
| TotalDue | float64 | 31,465 | 31,078 | 6.50 | 75,968.68 | 6,663.00 |

### Sales.SalesPerson
Lignes: 17

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| BusinessEntityID | int64 | 17 | 17 | 1.00 | 17.00 | 9.00 |
| TerritoryID | int64 | 17 | 8 | 1.00 | 9.00 | 5.65 |
| SalesQuota | float64 | 17 | 17 | 136,861.37 | 482,543.87 | 331,232.42 |
| Bonus | float64 | 17 | 17 | 906.93 | 9,994.29 | 5,506.15 |
| CommissionPct | float64 | 17 | 15 | 0.01 | 0.02 | 0.01 |
| SalesYTD | float64 | 17 | 17 | 781,378.63 | 2,932,405.00 | 2,001,188.82 |
| SalesLastYear | float64 | 17 | 17 | 442,696.03 | 2,465,266.26 | 1,151,331.41 |

### Sales.SalesTerritory
Lignes: 10

| Colonne | Type | Non-Null | Unique | Min | Max | Moyenne |
|---------|------|----------|--------|-----|-----|---------|
| TerritoryID | int64 | 10 | 10 | 1.00 | 10.00 | 5.50 |
| Name | object | 10 | 10 | - | - | - |
| Group | object | 10 | 3 | - | - | - |
| CountryRegionCode | object | 10 | 6 | - | - | - |

================================================================================
3. PROBLEMES DE MAPPING ONTOLOGIE
================================================================================

### Tables manquantes dans les donnees:
  - aw:Person -> Person.Person
  - aw:Address -> Person.Address
  - aw:AddressType -> Person.AddressType
  - aw:StateProvince -> Person.StateProvince
  - aw:CountryRegion -> Person.CountryRegion
  - aw:BusinessEntity -> Person.BusinessEntity
  - aw:Shift -> HumanResources.Shift
  - aw:ProductModel -> Production.ProductModel
  - aw:BillOfMaterials -> Production.BillOfMaterials
  - aw:ScrapReason -> Production.ScrapReason
  - aw:UnitMeasure -> Production.UnitMeasure
  - aw:ShipMethod -> Purchasing.ShipMethod
  - aw:Store -> Sales.Store
  - aw:SpecialOffer -> Sales.SpecialOffer
  - aw:Currency -> Sales.Currency
  - aw:CreditCard -> Sales.CreditCard

### Colonnes non mappees dans l'ontologie (17):
  - HumanResources.Department.GroupName (object)
  - Production.ProductInventory.Shelf (object)
  - Production.ProductInventory.Bin (int64)
  - Production.ProductInventory.Quantity (int64)
  - Production.WorkOrder.StartDate (object)
  - Production.WorkOrder.EndDate (object)
  - Purchasing.PurchaseOrderDetail.ReceivedQty (int64)
  - Purchasing.PurchaseOrderDetail.RejectedQty (int64)
  - Purchasing.Vendor.AccountNumber (object)
  - Sales.Customer.AccountNumber (object)
  - Sales.Customer.CustomerType (object)
  - Sales.SalesOrderHeader.OnlineOrderFlag (bool)
  - Sales.SalesPerson.Bonus (float64)
  - Sales.SalesPerson.CommissionPct (float64)
  - Sales.SalesPerson.SalesLastYear (float64)
  - Sales.SalesTerritory.Group (object)
  - Sales.SalesTerritory.CountryRegionCode (object)

================================================================================
4. FORMULES KPI CORRIGEES (BASEES SUR LES VRAIES COLONNES)
================================================================================

### SALES

**S001_TotalRevenue**
  Formule: SUM(Sales.SalesOrderHeader.TotalDue)
  Colonnes: Sales.SalesOrderHeader.TotalDue
  Resultat: SUM(TotalDue) = 209,651,260.64
  SQL: SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader

**S002_RevenueYTD**
  Formule: SUM(Sales.SalesOrderHeader.TotalDue) WHERE YEAR(OrderDate) = YEAR(GETDATE())
  Colonnes: Sales.SalesOrderHeader.TotalDue, Sales.SalesOrderHeader.OrderDate
  SQL: SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader WHERE YEAR(OrderDate) = YEAR(GETDATE())

**S005_AverageOrderValue**
  Formule: SUM(Sales.SalesOrderHeader.TotalDue) / COUNT(DISTINCT Sales.SalesOrderHeader.SalesOrderID)
  Colonnes: Sales.SalesOrderHeader.TotalDue, Sales.SalesOrderHeader.SalesOrderID
  Resultat: AVG = 6,663.00
  SQL: SELECT SUM(TotalDue) / COUNT(DISTINCT SalesOrderID) FROM Sales.SalesOrderHeader

**S008_RevenueByTerritory**
  Formule: SUM(Sales.SalesOrderHeader.TotalDue) GROUP BY Sales.SalesOrderHeader.TerritoryID
  Colonnes: Sales.SalesOrderHeader.TotalDue, Sales.SalesOrderHeader.TerritoryID
  SQL: SELECT TerritoryID, SUM(TotalDue) FROM Sales.SalesOrderHeader GROUP BY TerritoryID

**S011_TotalOrders**
  Formule: COUNT(DISTINCT Sales.SalesOrderHeader.SalesOrderID)
  Colonnes: Sales.SalesOrderHeader.SalesOrderID
  Resultat: COUNT = 31,465
  SQL: SELECT COUNT(DISTINCT SalesOrderID) FROM Sales.SalesOrderHeader

**S013_TotalUnitsSold**
  Formule: SUM(Sales.SalesOrderDetail.OrderQty)
  Colonnes: Sales.SalesOrderDetail.OrderQty
  Resultat: SUM = 628,336
  SQL: SELECT SUM(OrderQty) FROM Sales.SalesOrderDetail

**S025_GrossProfit**
  Formule: SUM(Sales.SalesOrderDetail.LineTotal) - SUM(Sales.SalesOrderDetail.OrderQty * Production.Product.StandardCost)
  Colonnes: Sales.SalesOrderDetail.LineTotal, Sales.SalesOrderDetail.OrderQty, Sales.SalesOrderDetail.ProductID, Production.Product.StandardCost
  SQL: SELECT SUM(sod.LineTotal) - SUM(sod.OrderQty * p.StandardCost)
                    FROM Sales.SalesOrderDetail sod
                    JOIN Production.Product p ON sod.ProductID = p.ProductID

**S026_GrossMarginPct**
  Formule: (SUM(LineTotal) - SUM(OrderQty * StandardCost)) / SUM(LineTotal) * 100
  Colonnes: Sales.SalesOrderDetail.LineTotal, Sales.SalesOrderDetail.OrderQty, Production.Product.StandardCost
  SQL: SELECT (SUM(sod.LineTotal) - SUM(sod.OrderQty * p.StandardCost)) / SUM(sod.LineTotal) * 100
                    FROM Sales.SalesOrderDetail sod
                    JOIN Production.Product p ON sod.ProductID = p.ProductID

**S032_OnTimeDeliveryRate**
  Formule: COUNT(CASE WHEN ShipDate <= DueDate THEN 1 END) / COUNT(*) * 100
  Colonnes: Sales.SalesOrderHeader.ShipDate, Sales.SalesOrderHeader.DueDate
  SQL: SELECT CAST(SUM(CASE WHEN ShipDate <= DueDate THEN 1 ELSE 0 END) AS FLOAT)
                           / COUNT(*) * 100
                    FROM Sales.SalesOrderHeader
                    WHERE ShipDate IS NOT NULL

### PRODUCTION

**P002_ProductionVolume**
  Formule: SUM(Production.WorkOrder.OrderQty)
  Colonnes: Production.WorkOrder.OrderQty
  Resultat: SUM = 18,474,029
  SQL: SELECT SUM(OrderQty) FROM Production.WorkOrder

**P009_ScrapRate**
  Formule: SUM(Production.WorkOrder.ScrappedQty) / SUM(Production.WorkOrder.OrderQty) * 100
  Colonnes: Production.WorkOrder.ScrappedQty, Production.WorkOrder.OrderQty
  Resultat: 2.31%
  SQL: SELECT SUM(ScrappedQty) * 100.0 / SUM(OrderQty) FROM Production.WorkOrder

**P010_YieldRate**
  Formule: (SUM(Production.WorkOrder.OrderQty) - SUM(Production.WorkOrder.ScrappedQty)) / SUM(Production.WorkOrder.OrderQty) * 100
  Colonnes: Production.WorkOrder.OrderQty, Production.WorkOrder.ScrappedQty
  SQL: SELECT (SUM(OrderQty) - SUM(ScrappedQty)) * 100.0 / SUM(OrderQty) FROM Production.WorkOrder

**P013_ScrapCost**
  Formule: SUM(Production.WorkOrder.ScrappedQty * Production.Product.StandardCost)
  Colonnes: Production.WorkOrder.ScrappedQty, Production.WorkOrder.ProductID, Production.Product.StandardCost
  SQL: SELECT SUM(wo.ScrappedQty * p.StandardCost)
                    FROM Production.WorkOrder wo
                    JOIN Production.Product p ON wo.ProductID = p.ProductID

**P017_WorkOrdersCompleted**
  Formule: COUNT(Production.WorkOrder) WHERE EndDate IS NOT NULL
  Colonnes: Production.WorkOrder.WorkOrderID, Production.WorkOrder.EndDate
  SQL: SELECT COUNT(*) FROM Production.WorkOrder WHERE EndDate IS NOT NULL

**P018_WorkOrdersOnTimeRate**
  Formule: COUNT(CASE WHEN EndDate <= DueDate THEN 1 END) / COUNT(*) * 100
  Colonnes: Production.WorkOrder.EndDate, Production.WorkOrder.DueDate
  SQL: SELECT CAST(SUM(CASE WHEN EndDate <= DueDate THEN 1 ELSE 0 END) AS FLOAT)
                           / COUNT(*) * 100
                    FROM Production.WorkOrder
                    WHERE EndDate IS NOT NULL

### PURCHASING

**PU001_TotalPurchaseSpend**
  Formule: SUM(Purchasing.PurchaseOrderHeader.TotalDue)
  Colonnes: Purchasing.PurchaseOrderHeader.TotalDue
  Resultat: SUM = 605,230,949.68
  SQL: SELECT SUM(TotalDue) FROM Purchasing.PurchaseOrderHeader

**PU002_SpendByVendor**
  Formule: SUM(Purchasing.PurchaseOrderHeader.TotalDue) GROUP BY VendorID
  Colonnes: Purchasing.PurchaseOrderHeader.TotalDue, Purchasing.PurchaseOrderHeader.VendorID
  SQL: SELECT VendorID, SUM(TotalDue) FROM Purchasing.PurchaseOrderHeader GROUP BY VendorID

**PU009_TotalPurchaseOrders**
  Formule: COUNT(DISTINCT Purchasing.PurchaseOrderHeader.PurchaseOrderID)
  Colonnes: Purchasing.PurchaseOrderHeader.PurchaseOrderID
  Resultat: COUNT = 4,012
  SQL: SELECT COUNT(DISTINCT PurchaseOrderID) FROM Purchasing.PurchaseOrderHeader

**PU017_RejectionRate**
  Formule: SUM(Purchasing.PurchaseOrderDetail.RejectedQty) / SUM(Purchasing.PurchaseOrderDetail.ReceivedQty) * 100
  Colonnes: Purchasing.PurchaseOrderDetail.RejectedQty, Purchasing.PurchaseOrderDetail.ReceivedQty
  SQL: SELECT SUM(RejectedQty) * 100.0 / SUM(ReceivedQty) FROM Purchasing.PurchaseOrderDetail

### HR

**H001_TotalHeadcount**
  Formule: COUNT(DISTINCT HumanResources.Employee.BusinessEntityID)
  Colonnes: HumanResources.Employee.BusinessEntityID
  Resultat: COUNT = 290
  SQL: SELECT COUNT(DISTINCT BusinessEntityID) FROM HumanResources.Employee

**H002_HeadcountByDepartment**
  Formule: COUNT(HumanResources.Employee.BusinessEntityID) GROUP BY DepartmentID
  Colonnes: HumanResources.Employee.BusinessEntityID, HumanResources.Employee.DepartmentID
  SQL: SELECT DepartmentID, COUNT(*) FROM HumanResources.Employee GROUP BY DepartmentID

**H009_AverageTenure**
  Formule: AVG(DATEDIFF(YEAR, HumanResources.Employee.HireDate, GETDATE()))
  Colonnes: HumanResources.Employee.HireDate
  SQL: SELECT AVG(DATEDIFF(YEAR, HireDate, GETDATE())) FROM HumanResources.Employee

**H013_SickLeaveUsage**
  Formule: AVG(HumanResources.Employee.SickLeaveHours)
  Colonnes: HumanResources.Employee.SickLeaveHours
  Resultat: AVG = 40.9
  SQL: SELECT AVG(SickLeaveHours) FROM HumanResources.Employee

**H014_VacationUsage**
  Formule: AVG(HumanResources.Employee.VacationHours)
  Colonnes: HumanResources.Employee.VacationHours
  Resultat: AVG = 47.3
  SQL: SELECT AVG(VacationHours) FROM HumanResources.Employee

**H023_RevenuePerEmployee**
  Formule: SUM(Sales.SalesOrderHeader.TotalDue) / COUNT(DISTINCT HumanResources.Employee.BusinessEntityID)
  Colonnes: Sales.SalesOrderHeader.TotalDue, HumanResources.Employee.BusinessEntityID
  SQL: SELECT (SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader)
                           / (SELECT COUNT(*) FROM HumanResources.Employee)

### CUSTOMER

**C001_TotalCustomers**
  Formule: COUNT(DISTINCT Sales.Customer.CustomerID)
  Colonnes: Sales.Customer.CustomerID
  Resultat: COUNT = 19,820
  SQL: SELECT COUNT(DISTINCT CustomerID) FROM Sales.Customer

**C005_CustomersByTerritory**
  Formule: COUNT(Sales.Customer.CustomerID) GROUP BY TerritoryID
  Colonnes: Sales.Customer.CustomerID, Sales.Customer.TerritoryID
  SQL: SELECT TerritoryID, COUNT(*) FROM Sales.Customer GROUP BY TerritoryID

**C008_AvgRevenuePerCustomer**
  Formule: SUM(Sales.SalesOrderHeader.TotalDue) / COUNT(DISTINCT Sales.SalesOrderHeader.CustomerID)
  Colonnes: Sales.SalesOrderHeader.TotalDue, Sales.SalesOrderHeader.CustomerID
  SQL: SELECT SUM(TotalDue) / COUNT(DISTINCT CustomerID) FROM Sales.SalesOrderHeader

**C014_RepeatPurchaseRate**
  Formule: COUNT(Customers with 2+ orders) / COUNT(DISTINCT CustomerID) * 100
  Colonnes: Sales.SalesOrderHeader.CustomerID
  SQL: SELECT COUNT(*) * 100.0 / (SELECT COUNT(DISTINCT CustomerID) FROM Sales.SalesOrderHeader)
                    FROM (
                        SELECT CustomerID, COUNT(*) as OrderCount
                        FROM Sales.SalesOrderHeader
                        GROUP BY CustomerID
                        HAVING COUNT(*) >= 2
                    ) repeats

### INVENTORY

**I001_TotalInventoryValue**
  Formule: SUM(Production.ProductInventory.Quantity * Production.Product.StandardCost)
  Colonnes: Production.ProductInventory.Quantity, Production.ProductInventory.ProductID, Production.Product.StandardCost
  SQL: SELECT SUM(inv.Quantity * p.StandardCost)
                    FROM Production.ProductInventory inv
                    JOIN Production.Product p ON inv.ProductID = p.ProductID

**I002_InventoryByLocation**
  Formule: SUM(Production.ProductInventory.Quantity) GROUP BY LocationID
  Colonnes: Production.ProductInventory.Quantity, Production.ProductInventory.LocationID
  SQL: SELECT LocationID, SUM(Quantity) FROM Production.ProductInventory GROUP BY LocationID

**I006_InventoryTurnover**
  Formule: SUM(Sales.SalesOrderDetail.OrderQty * Production.Product.StandardCost) / AVG(InventoryValue)
  Colonnes: Sales.SalesOrderDetail.OrderQty, Production.Product.StandardCost, Production.ProductInventory.Quantity
  SQL: SELECT SUM(sod.OrderQty * p.StandardCost) /
                           (SELECT SUM(inv.Quantity * p2.StandardCost)
                            FROM Production.ProductInventory inv
                            JOIN Production.Product p2 ON inv.ProductID = p2.ProductID)
                    FROM Sales.SalesOrderDetail sod
                    JOIN Production.Product p ON sod.ProductID = p.ProductID

**I017_ItemsBelowReorderPoint**
  Formule: COUNT products WHERE SUM(Quantity) < ReorderPoint
  Colonnes: Production.ProductInventory.Quantity, Production.ProductInventory.ProductID, Production.Product.ReorderPoint
  SQL: SELECT COUNT(*)
                    FROM (
                        SELECT inv.ProductID, SUM(inv.Quantity) as TotalQty, p.ReorderPoint
                        FROM Production.ProductInventory inv
                        JOIN Production.Product p ON inv.ProductID = p.ProductID
                        GROUP BY inv.ProductID, p.ReorderPoint
                        HAVING SUM(inv.Quantity) < p.ReorderPoint
                    ) below

**I018_ItemsBelowSafetyStock**
  Formule: COUNT products WHERE SUM(Quantity) < SafetyStockLevel
  Colonnes: Production.ProductInventory.Quantity, Production.ProductInventory.ProductID, Production.Product.SafetyStockLevel
  SQL: SELECT COUNT(*)
                    FROM (
                        SELECT inv.ProductID, SUM(inv.Quantity) as TotalQty, p.SafetyStockLevel
                        FROM Production.ProductInventory inv
                        JOIN Production.Product p ON inv.ProductID = p.ProductID
                        GROUP BY inv.ProductID, p.SafetyStockLevel
                        HAVING SUM(inv.Quantity) < p.SafetyStockLevel
                    ) below

================================================================================
5. CORRECTIONS RECOMMANDEES POUR L'ONTOLOGIE
================================================================================

### Proprietes a ajouter/corriger:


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



# Sales Order Detail - Proprietes reelles:
aw:salesOrderDetailID - SalesOrderDetailID (int64) - Cle primaire
aw:orderQty - OrderQty (int64) - Quantite commandee
aw:productID - ProductID (int64) - FK vers Product
aw:unitPrice - UnitPrice (float64) - Prix unitaire
aw:unitPriceDiscount - UnitPriceDiscount (float64) - Remise unitaire
aw:lineTotal - LineTotal (float64) - Total ligne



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



# Purchase Order Detail - Proprietes reelles:
aw:purchaseOrderDetailID - PurchaseOrderDetailID (int64)
aw:productID - ProductID (int64)
aw:orderQty - OrderQty (int64)
aw:unitPrice - UnitPrice (float64)
aw:lineTotal - LineTotal (float64)
aw:receivedQty - ReceivedQty (int64) - Quantite recue
aw:rejectedQty - RejectedQty (int64) - Quantite rejetee
aw:dueDate - DueDate (datetime)



# Employee - Proprietes reelles:
aw:businessEntityID - BusinessEntityID (int64) - Cle primaire
aw:jobTitle - JobTitle (string)
aw:birthDate - BirthDate (datetime)
aw:hireDate - HireDate (datetime)
aw:gender - Gender (string) - M/F
aw:vacationHours - VacationHours (int64)
aw:sickLeaveHours - SickLeaveHours (int64)
aw:departmentID - DepartmentID (int64) - FK vers Department



# Product Inventory - Proprietes reelles:
aw:productID - ProductID (int64) - FK vers Product
aw:locationID - LocationID (int64) - FK vers Location
aw:shelf - Shelf (string) - Etagere
aw:bin - Bin (int64) - Casier
aw:quantity - Quantity (int64) - Quantite en stock
