# AdventureWorks - Catalogue Complet des KPIs

## Table des Matières

1. [Vue d'ensemble](#vue-densemble)
2. [KPIs Ventes (Sales)](#kpis-ventes-sales)
3. [KPIs Production (Manufacturing)](#kpis-production-manufacturing)
4. [KPIs Achats & Supply Chain (Purchasing)](#kpis-achats--supply-chain-purchasing)
5. [KPIs Ressources Humaines (HR)](#kpis-ressources-humaines-hr)
6. [KPIs Financiers (Finance)](#kpis-financiers-finance)
7. [KPIs Clients (Customer)](#kpis-clients-customer)
8. [KPIs Inventaire (Inventory)](#kpis-inventaire-inventory)
9. [Mapping vers l'Ontologie](#mapping-vers-lontologie)

---

## Vue d'ensemble

Ce catalogue contient **100+ KPIs** organisés par domaine métier, avec :
- Définition et formule de calcul
- Tables sources dans AdventureWorks
- Mapping vers les classes de l'ontologie
- Dimensions d'analyse recommandées

### Légende des priorités

| Priorité | Description |
|----------|-------------|
| 🔴 **Critique** | KPI stratégique, tableau de bord exécutif |
| 🟠 **Important** | KPI opérationnel, suivi régulier |
| 🟢 **Standard** | KPI de détail, analyse approfondie |

---

## KPIs Ventes (Sales)

### Revenus & Chiffre d'Affaires

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| S001 | **Total Revenue** (Chiffre d'affaires total) | `SUM(TotalDue)` | `SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader` | 🔴 |
| S002 | **Revenue YTD** (CA année en cours) | `SUM(TotalDue) WHERE YEAR(OrderDate)=YEAR(GETDATE())` | `SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader WHERE YEAR(OrderDate) = YEAR(GETDATE())` | 🔴 |
| S003 | **Revenue MTD** (CA mois en cours) | `SUM(TotalDue) WHERE MONTH(OrderDate)=MONTH(GETDATE())` | `SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader WHERE MONTH(OrderDate) = MONTH(GETDATE()) AND YEAR(OrderDate) = YEAR(GETDATE())` | 🔴 |
| S004 | **Revenue Growth Rate** (Taux de croissance) | `(Revenue_Current - Revenue_Previous) / Revenue_Previous * 100` | Comparaison périodique | 🔴 |
| S005 | **Average Order Value (AOV)** | `SUM(TotalDue) / COUNT(DISTINCT SalesOrderID)` | `SELECT SUM(TotalDue) / COUNT(DISTINCT SalesOrderID) FROM Sales.SalesOrderHeader` | 🟠 |
| S006 | **Revenue per Product** | `SUM(LineTotal) GROUP BY ProductID` | `SELECT ProductID, SUM(LineTotal) FROM Sales.SalesOrderDetail GROUP BY ProductID` | 🟠 |
| S007 | **Revenue per Category** | `SUM(LineTotal) GROUP BY ProductCategory` | Jointure avec Production.Product et ProductCategory | 🟠 |
| S008 | **Revenue per Territory** | `SUM(TotalDue) GROUP BY TerritoryID` | `SELECT TerritoryID, SUM(TotalDue) FROM Sales.SalesOrderHeader GROUP BY TerritoryID` | 🔴 |
| S009 | **Revenue per Channel** | `SUM(TotalDue) GROUP BY OnlineOrderFlag` | `SELECT OnlineOrderFlag, SUM(TotalDue) FROM Sales.SalesOrderHeader GROUP BY OnlineOrderFlag` | 🟠 |
| S010 | **Revenue per Customer** | `SUM(TotalDue) GROUP BY CustomerID` | `SELECT CustomerID, SUM(TotalDue) FROM Sales.SalesOrderHeader GROUP BY CustomerID` | 🟢 |

### Volume des Ventes

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| S011 | **Total Orders** (Nombre de commandes) | `COUNT(DISTINCT SalesOrderID)` | `SELECT COUNT(DISTINCT SalesOrderID) FROM Sales.SalesOrderHeader` | 🔴 |
| S012 | **Orders YTD** | `COUNT(Orders) WHERE YEAR(OrderDate)=YEAR(GETDATE())` | `SELECT COUNT(*) FROM Sales.SalesOrderHeader WHERE YEAR(OrderDate) = YEAR(GETDATE())` | 🔴 |
| S013 | **Total Units Sold** (Unités vendues) | `SUM(OrderQty)` | `SELECT SUM(OrderQty) FROM Sales.SalesOrderDetail` | 🔴 |
| S014 | **Average Units per Order** | `SUM(OrderQty) / COUNT(DISTINCT SalesOrderID)` | `SELECT SUM(OrderQty) / COUNT(DISTINCT SalesOrderID) FROM Sales.SalesOrderDetail` | 🟠 |
| S015 | **Order Frequency** (Fréquence commandes) | `COUNT(SalesOrderID) / COUNT(DISTINCT CustomerID)` | `SELECT CAST(COUNT(*) AS FLOAT) / COUNT(DISTINCT CustomerID) FROM Sales.SalesOrderHeader` | 🟠 |
| S016 | **Daily Orders Average** | `COUNT(Orders) / COUNT(DISTINCT OrderDate)` | `SELECT CAST(COUNT(*) AS FLOAT) / COUNT(DISTINCT CAST(OrderDate AS DATE)) FROM Sales.SalesOrderHeader` | 🟢 |
| S017 | **Peak Hour Orders** | `COUNT(Orders) GROUP BY HOUR(OrderDate)` | `SELECT DATEPART(HOUR, OrderDate), COUNT(*) FROM Sales.SalesOrderHeader GROUP BY DATEPART(HOUR, OrderDate)` | 🟢 |

### Performance Commerciale

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| S018 | **Sales per Salesperson** | `SUM(TotalDue) GROUP BY SalesPersonID` | `SELECT SalesPersonID, SUM(TotalDue) FROM Sales.SalesOrderHeader WHERE SalesPersonID IS NOT NULL GROUP BY SalesPersonID` | 🔴 |
| S019 | **Quota Attainment %** | `SUM(TotalDue) / SalesQuota * 100` | `SELECT sp.BusinessEntityID, SUM(soh.TotalDue) / sp.SalesQuota * 100 FROM Sales.SalesPerson sp JOIN Sales.SalesOrderHeader soh ON sp.BusinessEntityID = soh.SalesPersonID GROUP BY sp.BusinessEntityID, sp.SalesQuota` | 🔴 |
| S020 | **Sales vs Target Variance** | `(Actual - Target) / Target * 100` | Comparaison avec quotas | 🔴 |
| S021 | **Commission Earned** | `SUM(TotalDue * CommissionPct)` | `SELECT sp.BusinessEntityID, SUM(soh.TotalDue * sp.CommissionPct) FROM Sales.SalesPerson sp JOIN Sales.SalesOrderHeader soh ON sp.BusinessEntityID = soh.SalesPersonID GROUP BY sp.BusinessEntityID` | 🟠 |
| S022 | **Territory Performance Index** | `Territory Sales / Territory Quota` | `SELECT TerritoryID, SUM(TotalDue) / (SELECT SalesYTD FROM Sales.SalesTerritory WHERE TerritoryID = soh.TerritoryID) FROM Sales.SalesOrderHeader soh GROUP BY TerritoryID` | 🔴 |
| S023 | **Sales Conversion Rate** | `Orders / Quotes * 100` | N/A - Quotes non disponibles dans AW | 🟠 |
| S024 | **Win Rate by Region** | `Won Deals / Total Opportunities` | N/A - Opportunités non disponibles dans AW | 🟠 |

### Rentabilité des Ventes

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| S025 | **Gross Profit** (Marge brute) | `SUM(LineTotal) - SUM(OrderQty * StandardCost)` | `SELECT SUM(sod.LineTotal) - SUM(sod.OrderQty * p.StandardCost) FROM Sales.SalesOrderDetail sod JOIN Production.Product p ON sod.ProductID = p.ProductID` | 🔴 |
| S026 | **Gross Margin %** | `(SUM(LineTotal) - SUM(OrderQty * StandardCost)) / SUM(LineTotal) * 100` | `SELECT (SUM(sod.LineTotal) - SUM(sod.OrderQty * p.StandardCost)) / SUM(sod.LineTotal) * 100 FROM Sales.SalesOrderDetail sod JOIN Production.Product p ON sod.ProductID = p.ProductID` | 🔴 |
| S027 | **Net Profit per Order** | `(LineTotal - (StandardCost * OrderQty)) / COUNT(Orders)` | `SELECT (SUM(sod.LineTotal) - SUM(sod.OrderQty * p.StandardCost)) / COUNT(DISTINCT sod.SalesOrderID) FROM Sales.SalesOrderDetail sod JOIN Production.Product p ON sod.ProductID = p.ProductID` | 🟠 |
| S028 | **Profit by Product** | `SUM(LineTotal - StandardCost*OrderQty) GROUP BY ProductID` | `SELECT sod.ProductID, SUM(sod.LineTotal - sod.OrderQty * p.StandardCost) FROM Sales.SalesOrderDetail sod JOIN Production.Product p ON sod.ProductID = p.ProductID GROUP BY sod.ProductID` | 🟠 |
| S029 | **Profit by Category** | `SUM(Profit) GROUP BY ProductCategoryID` | Jointure avec Production.ProductSubcategory et ProductCategory | 🔴 |
| S030 | **Discount Impact** | `SUM(UnitPriceDiscount * OrderQty * UnitPrice)` | `SELECT SUM(UnitPriceDiscount * OrderQty * UnitPrice) FROM Sales.SalesOrderDetail` | 🟠 |
| S031 | **Average Discount %** | `AVG(UnitPriceDiscount)` | `SELECT AVG(UnitPriceDiscount) FROM Sales.SalesOrderDetail WHERE UnitPriceDiscount > 0` | 🟢 |

### Livraison & Fulfillment

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| S032 | **On-Time Delivery Rate** | `COUNT(CASE WHEN ShipDate <= DueDate) / COUNT(*) * 100` | `SELECT CAST(SUM(CASE WHEN ShipDate <= DueDate THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*) * 100 FROM Sales.SalesOrderHeader WHERE ShipDate IS NOT NULL` | 🔴 |
| S033 | **Average Shipping Time** | `AVG(DATEDIFF(DAY, OrderDate, ShipDate))` | `SELECT AVG(DATEDIFF(DAY, OrderDate, ShipDate)) FROM Sales.SalesOrderHeader WHERE ShipDate IS NOT NULL` | 🟠 |
| S034 | **Order Fulfillment Cycle** | `AVG(DATEDIFF(DAY, OrderDate, ShipDate))` | `SELECT AVG(DATEDIFF(DAY, OrderDate, ShipDate)) FROM Sales.SalesOrderHeader WHERE ShipDate IS NOT NULL` | 🟠 |
| S035 | **Shipping Cost Ratio** | `SUM(Freight) / SUM(TotalDue) * 100` | `SELECT SUM(Freight) / SUM(TotalDue) * 100 FROM Sales.SalesOrderHeader` | 🟠 |
| S036 | **Orders by Ship Method** | `COUNT(Orders) GROUP BY ShipMethodID` | `SELECT ShipMethodID, COUNT(*) FROM Sales.SalesOrderHeader GROUP BY ShipMethodID` | 🟢 |
| S037 | **Late Orders Count** | `COUNT WHERE ShipDate > DueDate` | `SELECT COUNT(*) FROM Sales.SalesOrderHeader WHERE ShipDate > DueDate` | 🔴 |
| S038 | **Perfect Order Rate** | `Orders (on-time + complete) / Total` | `SELECT CAST(SUM(CASE WHEN ShipDate <= DueDate AND Status = 5 THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*) * 100 FROM Sales.SalesOrderHeader WHERE ShipDate IS NOT NULL` | 🔴 |

---

## KPIs Production (Manufacturing)

### Efficacité de Production

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| P001 | **Overall Equipment Effectiveness (OEE)** | `Availability × Performance × Quality` | Calcul composite basé sur données de production | 🔴 |
| P002 | **Production Volume** | `SUM(OrderQty)` | `SELECT SUM(OrderQty) FROM Production.WorkOrder` | 🔴 |
| P003 | **Actual vs Planned Production** | `SUM(StockedQty) / SUM(OrderQty) * 100` | `SELECT SUM(StockedQty) * 100.0 / SUM(OrderQty) FROM Production.WorkOrder` | 🔴 |
| P004 | **Cycle Time** | `AVG(DATEDIFF(DAY, StartDate, EndDate))` | `SELECT AVG(DATEDIFF(DAY, StartDate, EndDate)) FROM Production.WorkOrder WHERE EndDate IS NOT NULL` | 🟠 |
| P005 | **Throughput Rate** | `SUM(StockedQty) / Period` | `SELECT SUM(StockedQty) FROM Production.WorkOrder WHERE EndDate IS NOT NULL` | 🟠 |
| P006 | **Capacity Utilization** | `Actual Output / Max Capacity * 100` | Basé sur Production.Location.CostRate et disponibilité | 🔴 |
| P007 | **Manufacturing Lead Time** | `AVG(DATEDIFF(DAY, StartDate, EndDate))` | `SELECT AVG(DATEDIFF(DAY, StartDate, EndDate)) FROM Production.WorkOrder WHERE EndDate IS NOT NULL` | 🟠 |
| P008 | **Setup Time** | `Time to prepare equipment` | N/A - Non disponible dans AW | 🟢 |

### Qualité de Production

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| P009 | **Scrap Rate** | `SUM(ScrappedQty) / SUM(OrderQty) * 100` | `SELECT SUM(ScrappedQty) * 100.0 / SUM(OrderQty) FROM Production.WorkOrder` | 🔴 |
| P010 | **Yield Rate** | `(SUM(OrderQty) - SUM(ScrappedQty)) / SUM(OrderQty) * 100` | `SELECT (SUM(OrderQty) - SUM(ScrappedQty)) * 100.0 / SUM(OrderQty) FROM Production.WorkOrder` | 🔴 |
| P011 | **First Pass Yield (FPY)** | `SUM(StockedQty) / SUM(OrderQty) * 100` | `SELECT SUM(StockedQty) * 100.0 / SUM(OrderQty) FROM Production.WorkOrder` | 🔴 |
| P012 | **Defect Rate** | `SUM(ScrappedQty) / SUM(OrderQty) * 100` | `SELECT SUM(ScrappedQty) * 100.0 / SUM(OrderQty) FROM Production.WorkOrder` | 🔴 |
| P013 | **Scrap Cost** | `SUM(ScrappedQty * StandardCost)` | `SELECT SUM(wo.ScrappedQty * p.StandardCost) FROM Production.WorkOrder wo JOIN Production.Product p ON wo.ProductID = p.ProductID` | 🟠 |
| P014 | **Scrap by Reason** | `SUM(ScrappedQty) GROUP BY ScrapReasonID` | `SELECT ScrapReasonID, SUM(ScrappedQty) FROM Production.WorkOrder WHERE ScrapReasonID IS NOT NULL GROUP BY ScrapReasonID` | 🟠 |
| P015 | **Rework Rate** | `Reworked Units / Total Units * 100` | N/A - Rework non tracké dans AW | 🟠 |
| P016 | **Quality Cost Ratio** | `Cost of Scrap / Total Production Cost` | `SELECT SUM(wo.ScrappedQty * p.StandardCost) / SUM(wo.OrderQty * p.StandardCost) * 100 FROM Production.WorkOrder wo JOIN Production.Product p ON wo.ProductID = p.ProductID` | 🟠 |

### Ordres de Fabrication

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| P017 | **Work Orders Completed** | `COUNT(WorkOrder WHERE EndDate IS NOT NULL)` | `SELECT COUNT(*) FROM Production.WorkOrder WHERE EndDate IS NOT NULL` | 🔴 |
| P018 | **Work Orders On Time** | `COUNT(WHERE EndDate <= DueDate) / Total * 100` | `SELECT CAST(SUM(CASE WHEN EndDate <= DueDate THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*) * 100 FROM Production.WorkOrder WHERE EndDate IS NOT NULL` | 🔴 |
| P019 | **Work Orders Overdue** | `COUNT(WHERE GETDATE() > DueDate AND EndDate IS NULL)` | `SELECT COUNT(*) FROM Production.WorkOrder WHERE GETDATE() > DueDate AND EndDate IS NULL` | 🔴 |
| P020 | **Average WO Duration** | `AVG(DATEDIFF(DAY, StartDate, EndDate))` | `SELECT AVG(DATEDIFF(DAY, StartDate, EndDate)) FROM Production.WorkOrder WHERE EndDate IS NOT NULL` | 🟠 |
| P021 | **WO by Product** | `COUNT(WorkOrders) GROUP BY ProductID` | `SELECT ProductID, COUNT(*) FROM Production.WorkOrder GROUP BY ProductID` | 🟢 |
| P022 | **WO Backlog** | `COUNT(WorkOrders WHERE EndDate IS NULL)` | `SELECT COUNT(*) FROM Production.WorkOrder WHERE EndDate IS NULL` | 🟠 |

### Nomenclature (BOM)

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| P023 | **BOM Levels Depth** | `MAX(BOMLevel) per Product` | `SELECT ProductAssemblyID, MAX(BOMLevel) FROM Production.BillOfMaterials GROUP BY ProductAssemblyID` | 🟢 |
| P024 | **Components per Assembly** | `COUNT(Components) GROUP BY AssemblyID` | `SELECT ProductAssemblyID, COUNT(*) FROM Production.BillOfMaterials WHERE ProductAssemblyID IS NOT NULL GROUP BY ProductAssemblyID` | 🟢 |
| P025 | **BOM Cost Rollup** | `SUM(StandardCost * PerAssemblyQty)` | `SELECT bom.ProductAssemblyID, SUM(p.StandardCost * bom.PerAssemblyQty) FROM Production.BillOfMaterials bom JOIN Production.Product p ON bom.ComponentID = p.ProductID GROUP BY bom.ProductAssemblyID` | 🟠 |
| P026 | **Make vs Buy Ratio** | `Make Items / Total Items` | `SELECT SUM(CASE WHEN MakeFlag = 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(*) FROM Production.Product` | 🟠 |

---

## KPIs Achats & Supply Chain (Purchasing)

### Performance Fournisseurs

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| PU001 | **Total Purchase Spend** | `SUM(TotalDue)` | `SELECT SUM(TotalDue) FROM Purchasing.PurchaseOrderHeader` | 🔴 |
| PU002 | **Spend by Vendor** | `SUM(TotalDue) GROUP BY VendorID` | `SELECT VendorID, SUM(TotalDue) FROM Purchasing.PurchaseOrderHeader GROUP BY VendorID` | 🔴 |
| PU003 | **Vendor On-Time Delivery** | `COUNT(ShipDate <= DueDate) / Total * 100` | `SELECT VendorID, CAST(SUM(CASE WHEN ShipDate <= DueDate THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*) * 100 FROM Purchasing.PurchaseOrderHeader WHERE ShipDate IS NOT NULL GROUP BY VendorID` | 🔴 |
| PU004 | **Vendor Quality Rate** | `(SUM(ReceivedQty) - SUM(RejectedQty)) / SUM(ReceivedQty) * 100` | `SELECT (SUM(ReceivedQty) - SUM(RejectedQty)) * 100.0 / SUM(ReceivedQty) FROM Purchasing.PurchaseOrderDetail` | 🔴 |
| PU005 | **Vendor Lead Time** | `AVG(DATEDIFF(DAY, OrderDate, ShipDate))` | `SELECT VendorID, AVG(DATEDIFF(DAY, OrderDate, ShipDate)) FROM Purchasing.PurchaseOrderHeader WHERE ShipDate IS NOT NULL GROUP BY VendorID` | 🟠 |
| PU006 | **Vendor Count** | `COUNT(DISTINCT VendorID)` | `SELECT COUNT(DISTINCT VendorID) FROM Purchasing.PurchaseOrderHeader` | 🟢 |
| PU007 | **Single Source Risk** | `Products with 1 Vendor / Total` | `SELECT COUNT(*) FROM (SELECT ProductID FROM Purchasing.ProductVendor GROUP BY ProductID HAVING COUNT(DISTINCT BusinessEntityID) = 1) single` | 🟠 |
| PU008 | **Vendor Credit Rating Avg** | `AVG(CreditRating)` | `SELECT AVG(CreditRating) FROM Purchasing.Vendor` | 🟢 |

### Commandes d'Achat

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| PU009 | **Total Purchase Orders** | `COUNT(DISTINCT PurchaseOrderID)` | `SELECT COUNT(DISTINCT PurchaseOrderID) FROM Purchasing.PurchaseOrderHeader` | 🔴 |
| PU010 | **PO Value Average** | `AVG(TotalDue)` | `SELECT AVG(TotalDue) FROM Purchasing.PurchaseOrderHeader` | 🟠 |
| PU011 | **PO Lines per Order** | `AVG(Lines per PO)` | `SELECT AVG(cnt) FROM (SELECT PurchaseOrderID, COUNT(*) as cnt FROM Purchasing.PurchaseOrderDetail GROUP BY PurchaseOrderID) x` | 🟢 |
| PU012 | **PO Approval Rate** | `COUNT(Status >= 2) / Total * 100` | `SELECT SUM(CASE WHEN Status >= 2 THEN 1 ELSE 0 END) * 100.0 / COUNT(*) FROM Purchasing.PurchaseOrderHeader` | 🟠 |
| PU013 | **PO Rejection Rate** | `COUNT(Status = 3) / Total * 100` | `SELECT SUM(CASE WHEN Status = 3 THEN 1 ELSE 0 END) * 100.0 / COUNT(*) FROM Purchasing.PurchaseOrderHeader` | 🟠 |
| PU014 | **Rush Orders %** | `Rush POs / Total POs * 100` | N/A - Rush flag non disponible | 🟠 |
| PU015 | **PO Cycle Time** | `AVG(DATEDIFF(DAY, OrderDate, ShipDate))` | `SELECT AVG(DATEDIFF(DAY, OrderDate, ShipDate)) FROM Purchasing.PurchaseOrderHeader WHERE ShipDate IS NOT NULL` | 🟠 |

### Réception & Qualité

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| PU016 | **Received vs Ordered** | `SUM(ReceivedQty) / SUM(OrderQty) * 100` | `SELECT SUM(ReceivedQty) * 100.0 / SUM(OrderQty) FROM Purchasing.PurchaseOrderDetail` | 🔴 |
| PU017 | **Rejection Rate** | `SUM(RejectedQty) / SUM(ReceivedQty) * 100` | `SELECT SUM(RejectedQty) * 100.0 / SUM(ReceivedQty) FROM Purchasing.PurchaseOrderDetail` | 🔴 |
| PU018 | **Receiving Accuracy** | `Receipts sans écart / Total` | `SELECT SUM(CASE WHEN ReceivedQty = OrderQty THEN 1 ELSE 0 END) * 100.0 / COUNT(*) FROM Purchasing.PurchaseOrderDetail` | 🟠 |
| PU019 | **Average Days Late** | `AVG(DATEDIFF(DAY, DueDate, ShipDate))` | `SELECT AVG(DATEDIFF(DAY, DueDate, ShipDate)) FROM Purchasing.PurchaseOrderHeader WHERE ShipDate > DueDate` | 🟠 |

### Coûts d'Approvisionnement

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| PU020 | **Cost per PO** | `Admin Cost / PO Count` | N/A - Coûts admin non disponibles | 🟠 |
| PU021 | **Freight Cost Ratio** | `SUM(Freight) / SUM(TotalDue) * 100` | `SELECT SUM(Freight) * 100.0 / SUM(TotalDue) FROM Purchasing.PurchaseOrderHeader` | 🟠 |
| PU022 | **Price Variance** | `(UnitPrice - StandardPrice) / StandardPrice * 100` | `SELECT AVG((pod.UnitPrice - pv.StandardPrice) / pv.StandardPrice * 100) FROM Purchasing.PurchaseOrderDetail pod JOIN Purchasing.ProductVendor pv ON pod.ProductID = pv.ProductID` | 🔴 |
| PU023 | **Cost Savings** | `StandardPrice - UnitPrice` | `SELECT SUM(pv.StandardPrice - pod.UnitPrice) FROM Purchasing.PurchaseOrderDetail pod JOIN Purchasing.ProductVendor pv ON pod.ProductID = pv.ProductID` | 🟠 |

---

## KPIs Ressources Humaines (HR)

### Effectifs

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| H001 | **Total Headcount** | `COUNT(DISTINCT BusinessEntityID)` | `SELECT COUNT(DISTINCT BusinessEntityID) FROM HumanResources.Employee` | 🔴 |
| H002 | **Headcount by Department** | `COUNT GROUP BY DepartmentID` | `SELECT edh.DepartmentID, d.Name, COUNT(*) FROM HumanResources.EmployeeDepartmentHistory edh JOIN HumanResources.Department d ON edh.DepartmentID = d.DepartmentID WHERE edh.EndDate IS NULL GROUP BY edh.DepartmentID, d.Name` | 🔴 |
| H003 | **Headcount by Shift** | `COUNT GROUP BY ShiftID` | `SELECT edh.ShiftID, s.Name, COUNT(*) FROM HumanResources.EmployeeDepartmentHistory edh JOIN HumanResources.Shift s ON edh.ShiftID = s.ShiftID WHERE edh.EndDate IS NULL GROUP BY edh.ShiftID, s.Name` | 🟠 |
| H004 | **FTE Count** | `SUM(Hours / Standard)` | N/A - Heures non trackées dans AW | 🟠 |
| H005 | **Contractor Ratio** | `Contractors / Total * 100` | N/A - Statut contractor non disponible | 🟢 |

### Turnover & Rétention

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| H006 | **Employee Turnover Rate** | `Departures / Avg Headcount * 100` | N/A - Pas de date de départ dans AW | 🔴 |
| H007 | **Voluntary Turnover** | `Voluntary / Total Departures * 100` | N/A - Pas de raison de départ dans AW | 🔴 |
| H008 | **Retention Rate** | `Active / Start Count * 100` | `SELECT SUM(CASE WHEN CurrentFlag = 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(*) FROM HumanResources.Employee` | 🔴 |
| H009 | **Average Tenure** | `AVG(DATEDIFF(YEAR, HireDate, GETDATE()))` | `SELECT AVG(DATEDIFF(YEAR, HireDate, GETDATE())) FROM HumanResources.Employee` | 🟠 |
| H010 | **New Hire Rate** | `New Hires / Headcount * 100` | `SELECT SUM(CASE WHEN DATEDIFF(YEAR, HireDate, GETDATE()) < 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(*) FROM HumanResources.Employee` | 🟠 |
| H011 | **90-Day Turnover** | `Departures < 90d / New Hires * 100` | N/A - Pas de date de départ | 🟠 |

### Temps & Présence

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| H012 | **Absenteeism Rate** | `Absent Days / Work Days * 100` | N/A - Absences non trackées | 🔴 |
| H013 | **Sick Leave Usage** | `AVG(SickLeaveHours)` | `SELECT AVG(SickLeaveHours) FROM HumanResources.Employee` | 🟠 |
| H014 | **Vacation Usage** | `AVG(VacationHours)` | `SELECT AVG(VacationHours) FROM HumanResources.Employee` | 🟠 |
| H015 | **Overtime Hours** | `SUM(OT Hours)` | N/A - OT non tracké | 🟠 |
| H016 | **Overtime Cost** | `SUM(OT Hours * Rate)` | N/A - OT non tracké | 🟠 |

### Rémunération

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| H017 | **Average Salary** | `AVG(Rate)` | `SELECT AVG(Rate) FROM HumanResources.EmployeePayHistory WHERE RateChangeDate = (SELECT MAX(RateChangeDate) FROM HumanResources.EmployeePayHistory eph2 WHERE eph2.BusinessEntityID = EmployeePayHistory.BusinessEntityID)` | 🔴 |
| H018 | **Salary by Department** | `AVG(Rate) GROUP BY DepartmentID` | `SELECT d.Name, AVG(eph.Rate) FROM HumanResources.EmployeePayHistory eph JOIN HumanResources.EmployeeDepartmentHistory edh ON eph.BusinessEntityID = edh.BusinessEntityID JOIN HumanResources.Department d ON edh.DepartmentID = d.DepartmentID WHERE edh.EndDate IS NULL GROUP BY d.Name` | 🟠 |
| H019 | **Pay Equity Ratio** | `Avg Female / Avg Male` | `SELECT AVG(CASE WHEN e.Gender = 'F' THEN eph.Rate END) / AVG(CASE WHEN e.Gender = 'M' THEN eph.Rate END) FROM HumanResources.Employee e JOIN HumanResources.EmployeePayHistory eph ON e.BusinessEntityID = eph.BusinessEntityID` | 🔴 |
| H020 | **Total Payroll Cost** | `SUM(Rate * Hours)` | N/A - Heures non disponibles | 🔴 |
| H021 | **Payroll % of Revenue** | `Payroll / Revenue * 100` | N/A - Payroll complet non disponible | 🔴 |
| H022 | **Salary Increase Rate** | `(New - Old) / Old * 100` | `SELECT AVG((eph1.Rate - eph2.Rate) / eph2.Rate * 100) FROM HumanResources.EmployeePayHistory eph1 JOIN HumanResources.EmployeePayHistory eph2 ON eph1.BusinessEntityID = eph2.BusinessEntityID WHERE eph1.RateChangeDate > eph2.RateChangeDate` | 🟠 |

### Productivité

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| H023 | **Revenue per Employee** | `SUM(TotalDue) / COUNT(Employees)` | `SELECT (SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader) / (SELECT COUNT(*) FROM HumanResources.Employee)` | 🔴 |
| H024 | **Profit per Employee** | `Gross Profit / Headcount` | Calcul basé sur GrossProfit / Headcount | 🔴 |
| H025 | **Units per Employee** | `SUM(Production) / Production Staff` | `SELECT (SELECT SUM(StockedQty) FROM Production.WorkOrder) / (SELECT COUNT(*) FROM HumanResources.Employee)` | 🟠 |
| H026 | **Sales per Salesperson** | `SUM(TotalDue) / COUNT(SalesPerson)` | `SELECT SUM(soh.TotalDue) / COUNT(DISTINCT soh.SalesPersonID) FROM Sales.SalesOrderHeader soh WHERE SalesPersonID IS NOT NULL` | 🔴 |
| H027 | **Cost per Hire** | `Recruitment / New Hires` | N/A - Coûts recrutement non disponibles | 🟠 |
| H028 | **Time to Fill Position** | `AVG(Days to Fill)` | N/A - Dates recrutement non disponibles | 🟠 |

### Hiérarchie & Organisation

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| H029 | **Span of Control** | `AVG(Direct Reports)` | `SELECT AVG(cnt) FROM (SELECT OrganizationNode.GetAncestor(1) as Manager, COUNT(*) as cnt FROM HumanResources.Employee GROUP BY OrganizationNode.GetAncestor(1)) x` | 🟠 |
| H030 | **Management Ratio** | `Managers / Total * 100` | N/A - Rôles managers non explicites | 🟢 |
| H031 | **Org Levels** | `MAX(Hierarchy Depth)` | `SELECT MAX(OrganizationLevel) FROM HumanResources.Employee` | 🟢 |

---

## KPIs Financiers (Finance)

### Profitabilité

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| F001 | **Gross Profit Margin** | `(Revenue - COGS) / Revenue * 100` | `SELECT (SUM(sod.LineTotal) - SUM(sod.OrderQty * p.StandardCost)) / SUM(sod.LineTotal) * 100 FROM Sales.SalesOrderDetail sod JOIN Production.Product p ON sod.ProductID = p.ProductID` | 🔴 |
| F002 | **Operating Margin** | `Operating Income / Revenue * 100` | N/A - OpEx non disponible dans AW | 🔴 |
| F003 | **Net Profit Margin** | `Net Income / Revenue * 100` | N/A - Net Income non disponible dans AW | 🔴 |
| F004 | **EBITDA** | `Earnings Before Interest, Taxes, Depreciation` | N/A - Données comptables non disponibles | 🔴 |
| F005 | **Return on Assets (ROA)** | `Net Income / Total Assets * 100` | N/A - Bilan non disponible | 🔴 |
| F006 | **Return on Equity (ROE)** | `Net Income / Equity * 100` | N/A - Bilan non disponible | 🔴 |

### Coûts

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| F007 | **Cost of Goods Sold (COGS)** | `SUM(StandardCost * OrderQty)` | `SELECT SUM(sod.OrderQty * p.StandardCost) FROM Sales.SalesOrderDetail sod JOIN Production.Product p ON sod.ProductID = p.ProductID` | 🔴 |
| F008 | **COGS %** | `COGS / Revenue * 100` | `SELECT SUM(sod.OrderQty * p.StandardCost) / SUM(sod.LineTotal) * 100 FROM Sales.SalesOrderDetail sod JOIN Production.Product p ON sod.ProductID = p.ProductID` | 🔴 |
| F009 | **Operating Expenses** | `SUM(All OpEx)` | N/A - OpEx non disponible | 🔴 |
| F010 | **Cost per Unit** | `SUM(StandardCost * OrderQty) / SUM(OrderQty)` | `SELECT SUM(p.StandardCost * wo.OrderQty) / SUM(wo.OrderQty) FROM Production.WorkOrder wo JOIN Production.Product p ON wo.ProductID = p.ProductID` | 🟠 |
| F011 | **Labor Cost Ratio** | `Labor Costs / Total Costs * 100` | N/A - Coûts MO non détaillés | 🟠 |
| F012 | **Material Cost Ratio** | `Material Costs / Total Costs * 100` | N/A - Coûts MP non détaillés | 🟠 |

### Trésorerie

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| F013 | **Cash Flow from Operations** | `Net Income + Non-Cash` | N/A - Comptabilité non disponible | 🔴 |
| F014 | **Cash Conversion Cycle (CCC)** | `DIO + DSO - DPO` | Calcul composite basé sur DIO, DSO, DPO | 🔴 |
| F015 | **Days Sales Outstanding (DSO)** | `(AR / Revenue) * 365` | N/A - AR non disponible, approximation via délai livraison | 🔴 |
| F016 | **Days Payable Outstanding (DPO)** | `(AP / COGS) * 365` | N/A - AP non disponible | 🔴 |
| F017 | **Current Ratio** | `Current Assets / Current Liabilities` | N/A - Bilan non disponible | 🔴 |
| F018 | **Quick Ratio** | `(Current Assets - Inventory) / Liabilities` | N/A - Bilan non disponible | 🟠 |

---

## KPIs Clients (Customer)

### Acquisition

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| C001 | **Total Customers** | `COUNT(DISTINCT CustomerID)` | `SELECT COUNT(DISTINCT CustomerID) FROM Sales.Customer` | 🔴 |
| C002 | **New Customers** | `COUNT(First Order in Period)` | `SELECT COUNT(DISTINCT CustomerID) FROM Sales.SalesOrderHeader WHERE OrderDate >= DATEADD(YEAR, -1, GETDATE()) AND CustomerID NOT IN (SELECT CustomerID FROM Sales.SalesOrderHeader WHERE OrderDate < DATEADD(YEAR, -1, GETDATE()))` | 🔴 |
| C003 | **Customer Acquisition Cost (CAC)** | `Marketing Spend / New Customers` | N/A - Marketing non tracké | 🔴 |
| C004 | **Customer Growth Rate** | `(New - Lost) / Previous * 100` | Comparaison périodique | 🔴 |
| C005 | **Customers by Territory** | `COUNT GROUP BY TerritoryID` | `SELECT TerritoryID, COUNT(*) FROM Sales.Customer GROUP BY TerritoryID` | 🟠 |
| C006 | **Customers by Type** | `COUNT(Stores vs Individuals)` | `SELECT CASE WHEN StoreID IS NULL THEN 'Individual' ELSE 'Store' END, COUNT(*) FROM Sales.Customer GROUP BY CASE WHEN StoreID IS NULL THEN 'Individual' ELSE 'Store' END` | 🟠 |

### Valeur Client

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| C007 | **Customer Lifetime Value (CLV)** | `Avg Value × Frequency × Lifespan` | Calcul composite | 🔴 |
| C008 | **Average Revenue per Customer** | `SUM(TotalDue) / COUNT(DISTINCT CustomerID)` | `SELECT SUM(TotalDue) / COUNT(DISTINCT CustomerID) FROM Sales.SalesOrderHeader` | 🔴 |
| C009 | **Customer Profitability** | `Revenue - Cost per Customer` | `SELECT soh.CustomerID, SUM(sod.LineTotal) - SUM(sod.OrderQty * p.StandardCost) FROM Sales.SalesOrderHeader soh JOIN Sales.SalesOrderDetail sod ON soh.SalesOrderID = sod.SalesOrderID JOIN Production.Product p ON sod.ProductID = p.ProductID GROUP BY soh.CustomerID` | 🔴 |
| C010 | **Top 20% Revenue Share** | `Top 20% / Total * 100` | `SELECT SUM(Revenue) * 100.0 / (SELECT SUM(TotalDue) FROM Sales.SalesOrderHeader) FROM (SELECT TOP 20 PERCENT CustomerID, SUM(TotalDue) as Revenue FROM Sales.SalesOrderHeader GROUP BY CustomerID ORDER BY SUM(TotalDue) DESC) top20` | 🟠 |
| C011 | **CLV to CAC Ratio** | `CLV / CAC` | N/A - CAC non disponible | 🔴 |

### Rétention & Fidélité

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| C012 | **Customer Retention Rate** | `(End - New) / Start * 100` | Comparaison périodique | 🔴 |
| C013 | **Customer Churn Rate** | `Lost / Start * 100` | N/A - Churn non tracké explicitement | 🔴 |
| C014 | **Repeat Purchase Rate** | `Customers 2+ Orders / Total * 100` | `SELECT COUNT(*) * 100.0 / (SELECT COUNT(DISTINCT CustomerID) FROM Sales.SalesOrderHeader) FROM (SELECT CustomerID FROM Sales.SalesOrderHeader GROUP BY CustomerID HAVING COUNT(*) >= 2) repeats` | 🔴 |
| C015 | **Purchase Frequency** | `COUNT(Orders) / COUNT(DISTINCT CustomerID)` | `SELECT CAST(COUNT(*) AS FLOAT) / COUNT(DISTINCT CustomerID) FROM Sales.SalesOrderHeader` | 🟠 |
| C016 | **Time Between Purchases** | `AVG(Days between orders)` | `SELECT AVG(DATEDIFF(DAY, prev.OrderDate, curr.OrderDate)) FROM Sales.SalesOrderHeader curr JOIN Sales.SalesOrderHeader prev ON curr.CustomerID = prev.CustomerID AND curr.OrderDate > prev.OrderDate` | 🟠 |
| C017 | **Reactivation Rate** | `Returned Dormant / Total Dormant * 100` | Requiert définition de "dormant" | 🟠 |

### Satisfaction

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| C018 | **Net Promoter Score (NPS)** | `% Promoters - % Detractors` | N/A - Survey non disponible | 🔴 |
| C019 | **Customer Satisfaction (CSAT)** | `Satisfied / Total * 100` | N/A - Survey non disponible | 🔴 |
| C020 | **Return Rate** | `Returned / Total * 100` | N/A - Retours non trackés dans AW | 🔴 |
| C021 | **Complaint Rate** | `Complaints / Orders * 100` | N/A - Plaintes non trackées | 🟠 |

---

## KPIs Inventaire (Inventory)

### Niveaux de Stock

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| I001 | **Total Inventory Value** | `SUM(Quantity * StandardCost)` | `SELECT SUM(inv.Quantity * p.StandardCost) FROM Production.ProductInventory inv JOIN Production.Product p ON inv.ProductID = p.ProductID` | 🔴 |
| I002 | **Inventory by Location** | `SUM(Value) GROUP BY LocationID` | `SELECT inv.LocationID, l.Name, SUM(inv.Quantity * p.StandardCost) FROM Production.ProductInventory inv JOIN Production.Product p ON inv.ProductID = p.ProductID JOIN Production.Location l ON inv.LocationID = l.LocationID GROUP BY inv.LocationID, l.Name` | 🟠 |
| I003 | **Inventory by Category** | `SUM(Value) GROUP BY CategoryID` | `SELECT pc.Name, SUM(inv.Quantity * p.StandardCost) FROM Production.ProductInventory inv JOIN Production.Product p ON inv.ProductID = p.ProductID JOIN Production.ProductSubcategory ps ON p.ProductSubcategoryID = ps.ProductSubcategoryID JOIN Production.ProductCategory pc ON ps.ProductCategoryID = pc.ProductCategoryID GROUP BY pc.Name` | 🟠 |
| I004 | **Average Inventory** | `(Beginning + Ending) / 2` | Snapshot périodique | 🟠 |
| I005 | **Inventory Accuracy** | `System / Physical * 100` | N/A - Physical count non disponible | 🔴 |

### Rotation & Efficacité

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| I006 | **Inventory Turnover** | `COGS / Average Inventory` | `SELECT SUM(sod.OrderQty * p.StandardCost) / (SELECT SUM(inv.Quantity * p2.StandardCost) FROM Production.ProductInventory inv JOIN Production.Product p2 ON inv.ProductID = p2.ProductID) FROM Sales.SalesOrderDetail sod JOIN Production.Product p ON sod.ProductID = p.ProductID` | 🔴 |
| I007 | **Days Inventory Outstanding (DIO)** | `365 / Inventory Turnover` | Basé sur I006 | 🔴 |
| I008 | **Stock Cover (Days)** | `Inventory / Avg Daily Usage` | `SELECT (SELECT SUM(Quantity) FROM Production.ProductInventory) / (SELECT SUM(OrderQty) / 365.0 FROM Sales.SalesOrderDetail)` | 🔴 |
| I009 | **Inventory to Sales Ratio** | `Inventory / Monthly Sales` | `SELECT (SELECT SUM(inv.Quantity * p.StandardCost) FROM Production.ProductInventory inv JOIN Production.Product p ON inv.ProductID = p.ProductID) / (SELECT SUM(TotalDue) / 12 FROM Sales.SalesOrderHeader)` | 🟠 |
| I010 | **Dead Stock %** | `No Movement / Total * 100` | `SELECT COUNT(DISTINCT inv.ProductID) * 100.0 / (SELECT COUNT(DISTINCT ProductID) FROM Production.ProductInventory) FROM Production.ProductInventory inv WHERE inv.ProductID NOT IN (SELECT DISTINCT ProductID FROM Sales.SalesOrderDetail WHERE OrderDate >= DATEADD(YEAR, -1, GETDATE()))` | 🔴 |
| I011 | **Slow Moving Stock %** | `Low Velocity / Total * 100` | Basé sur seuil de vélocité | 🟠 |

### Disponibilité

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| I012 | **Stockout Rate** | `Stockouts / Total SKUs * 100` | `SELECT COUNT(*) * 100.0 / (SELECT COUNT(DISTINCT ProductID) FROM Production.Product WHERE FinishedGoodsFlag = 1) FROM Production.Product p WHERE p.FinishedGoodsFlag = 1 AND p.ProductID NOT IN (SELECT ProductID FROM Production.ProductInventory WHERE Quantity > 0)` | 🔴 |
| I013 | **Fill Rate** | `Complete Orders / Total * 100` | N/A - Backorders non trackés | 🔴 |
| I014 | **Backorder Rate** | `Backordered / Total * 100` | N/A - Backorders non trackés | 🔴 |
| I015 | **Service Level** | `Available / Requested * 100` | N/A - Requiert données demande | 🔴 |
| I016 | **Safety Stock Coverage** | `Current / SafetyStockLevel` | `SELECT AVG(inv.Quantity * 1.0 / p.SafetyStockLevel) FROM Production.ProductInventory inv JOIN Production.Product p ON inv.ProductID = p.ProductID WHERE p.SafetyStockLevel > 0` | 🟠 |

### Réapprovisionnement

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| I017 | **Items Below Reorder Point** | `COUNT WHERE SUM(Qty) < ReorderPoint` | `SELECT COUNT(*) FROM (SELECT inv.ProductID, SUM(inv.Quantity) as TotalQty, p.ReorderPoint FROM Production.ProductInventory inv JOIN Production.Product p ON inv.ProductID = p.ProductID GROUP BY inv.ProductID, p.ReorderPoint HAVING SUM(inv.Quantity) < p.ReorderPoint) below` | 🔴 |
| I018 | **Items Below Safety Stock** | `COUNT WHERE SUM(Qty) < SafetyStockLevel` | `SELECT COUNT(*) FROM (SELECT inv.ProductID, SUM(inv.Quantity) as TotalQty, p.SafetyStockLevel FROM Production.ProductInventory inv JOIN Production.Product p ON inv.ProductID = p.ProductID GROUP BY inv.ProductID, p.SafetyStockLevel HAVING SUM(inv.Quantity) < p.SafetyStockLevel) below` | 🔴 |
| I019 | **Reorder Frequency** | `COUNT(POs) / Period` | `SELECT ProductID, COUNT(*) FROM Purchasing.PurchaseOrderDetail GROUP BY ProductID` | 🟠 |
| I020 | **Economic Order Quantity (EOQ)** | `√(2DS/H)` | Calcul basé sur demande et coûts | 🟢 |

### Coûts d'Inventaire

| ID | KPI | Formule | SQL | Priorité |
|----|-----|---------|-----|----------|
| I021 | **Carrying Cost** | `Inventory Value * Rate %` | Basé sur I001 * taux | 🔴 |
| I022 | **Carrying Cost %** | `Holding / Value * 100` | N/A - Coûts holding non disponibles | 🟠 |
| I023 | **Obsolescence Cost** | `Write-offs / Value * 100` | N/A - Write-offs non trackés | 🟠 |
| I024 | **Shrinkage Rate** | `(Expected - Actual) / Expected * 100` | N/A - Shrinkage non tracké | 🟠 |

---

## Mapping vers l'Ontologie

### Tables Sources par KPI

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        MAPPING KPI → ONTOLOGIE                          │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  SALES KPIs                                                             │
│  ├── SalesOrderHeader ──────────► aw:SalesOrder                        │
│  ├── SalesOrderDetail ──────────► aw:SalesOrderLine                    │
│  ├── Customer ──────────────────► aw:Customer                          │
│  ├── SalesPerson ───────────────► aw:SalesPerson                       │
│  ├── SalesTerritory ────────────► aw:SalesTerritory                    │
│  └── SpecialOffer ──────────────► aw:SpecialOffer                      │
│                                                                         │
│  PRODUCTION KPIs                                                        │
│  ├── WorkOrder ─────────────────► aw:WorkOrder                         │
│  ├── WorkOrderRouting ──────────► aw:WorkOrderRouting                  │
│  ├── Product ───────────────────► aw:Product                           │
│  ├── BillOfMaterials ───────────► aw:BillOfMaterials                   │
│  ├── ScrapReason ───────────────► aw:ScrapReason                       │
│  └── Location ──────────────────► aw:Location                          │
│                                                                         │
│  PURCHASING KPIs                                                        │
│  ├── PurchaseOrderHeader ───────► aw:PurchaseOrder                     │
│  ├── PurchaseOrderDetail ───────► aw:PurchaseOrderLine                 │
│  ├── Vendor ────────────────────► aw:Vendor                            │
│  ├── ProductVendor ─────────────► aw:suppliedBy (relation)             │
│  └── ShipMethod ────────────────► aw:ShipMethod                        │
│                                                                         │
│  HR KPIs                                                                │
│  ├── Employee ──────────────────► aw:Employee                          │
│  ├── EmployeePayHistory ────────► aw:Employee (salary history)         │
│  ├── EmployeeDepartmentHistory ─► aw:worksIn (relation history)        │
│  ├── Department ────────────────► aw:Department                        │
│  └── Shift ─────────────────────► aw:Shift                             │
│                                                                         │
│  INVENTORY KPIs                                                         │
│  ├── ProductInventory ──────────► aw:ProductInventory                  │
│  ├── Location ──────────────────► aw:Location                          │
│  └── Product ───────────────────► aw:Product                           │
│                                                                         │
│  CUSTOMER KPIs                                                          │
│  ├── Customer ──────────────────► aw:Customer                          │
│  ├── Store ─────────────────────► aw:Store                             │
│  ├── Person ────────────────────► aw:Person                            │
│  └── SalesTerritory ────────────► aw:SalesTerritory                    │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Dimensions d'Analyse Communes

| Dimension | Classes Ontologie | Usage |
|-----------|-------------------|-------|
| **Temps** | orderDate, shipDate, hireDate | Analyse temporelle |
| **Géographie** | SalesTerritory, Address, StateProvince, CountryRegion | Analyse géographique |
| **Produit** | Product, ProductCategory, ProductSubcategory, ProductModel | Analyse produit |
| **Client** | Customer, Store, Person | Segmentation client |
| **Organisation** | Department, Employee, SalesPerson | Analyse organisationnelle |
| **Fournisseur** | Vendor | Analyse fournisseurs |
| **Canal** | OnlineOrderFlag (online/offline) | Analyse canal de vente |

---

## Hiérarchies pour Drill-Down

### Hiérarchie Géographique
```
CountryRegion
└── StateProvince
    └── City (from Address)
        └── PostalCode
```

### Hiérarchie Produit
```
ProductCategory
└── ProductSubcategory
    └── ProductModel
        └── Product
```

### Hiérarchie Temps
```
Year
└── Quarter
    └── Month
        └── Week
            └── Day
```

### Hiérarchie Organisation
```
Company
└── Group (from Department)
    └── Department
        └── Employee
```

### Hiérarchie Client
```
Territory.Group (NA, Europe, Pacific)
└── Territory
    └── Store/Individual
        └── Customer
```
