# Dictionnaire des Colonnes AdventureWorks

## Vue d'ensemble

Ce document decrit la signification semantique de chaque colonne dans la base de donnees AdventureWorks.
Les colonnes sont organisees par domaine metier.

---

## 1. DOMAINE VENTES (Sales)

### 1.1 Sales.SalesOrderHeader - Commandes de Vente

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **SalesOrderID** | INT (PK) | Identifiant unique de la commande de vente. Cle primaire auto-incrementee. | 1, 2, 3... |
| **OrderDate** | DATETIME | Date a laquelle la commande a ete passee par le client. | 2019-10-28 |
| **DueDate** | DATETIME | Date limite a laquelle la commande doit etre livree au client. | 2019-11-10 |
| **ShipDate** | DATETIME | Date reelle d'expedition de la commande. NULL si non encore expediee. | 2019-11-04 |
| **Status** | INT | Statut du traitement de la commande. Valeurs: 1=En cours, 2=Approuvee, 3=En retard, 4=Rejetee, 5=Expediee, 6=Annulee | 5 |
| **OnlineOrderFlag** | BOOL | Indicateur si la commande a ete passee en ligne (True) ou via un commercial (False). | True/False |
| **CustomerID** | INT (FK) | Reference vers le client ayant passe la commande (Sales.Customer). | 7688 |
| **SalesPersonID** | INT (FK) | Reference vers le commercial responsable de la vente. NULL pour les commandes en ligne. | 7, 15, NULL |
| **TerritoryID** | INT (FK) | Reference vers le territoire de vente associe (Sales.SalesTerritory). | 1, 4, 10 |
| **SubTotal** | DECIMAL | Montant total des lignes de commande avant taxes et frais de port. | 1207.81 |
| **TaxAmt** | DECIMAL | Montant total des taxes appliquees a la commande. | 96.62 |
| **Freight** | DECIMAL | Frais de port et de manutention. | 34.86 |
| **TotalDue** | DECIMAL | Montant total a payer = SubTotal + TaxAmt + Freight. C'est le chiffre d'affaires. | 1339.29 |

**Signification metier**: Cette table represente toutes les transactions de vente. C'est la source principale pour calculer le chiffre d'affaires, analyser les performances commerciales et suivre les livraisons.

---

### 1.2 Sales.SalesOrderDetail - Lignes de Commande

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **SalesOrderID** | INT (FK) | Reference vers l'en-tete de commande parent. | 1 |
| **SalesOrderDetailID** | INT (PK) | Identifiant unique de la ligne de commande. | 1, 2, 3... |
| **ProductID** | INT (FK) | Reference vers le produit vendu (Production.Product). | 36, 271, 87 |
| **OrderQty** | INT | Quantite de produits commandee sur cette ligne. | 4, 3 |
| **UnitPrice** | DECIMAL | Prix unitaire du produit au moment de la vente (peut differer du prix catalogue). | 52.90, 47.49 |
| **UnitPriceDiscount** | DECIMAL | Pourcentage de remise applique (0 = pas de remise, 0.15 = 15% de remise). | 0.00, 0.05, 0.15 |
| **LineTotal** | DECIMAL | Montant total de la ligne = OrderQty * UnitPrice * (1 - UnitPriceDiscount). | 179.86, 837.99 |

**Signification metier**: Detail de ce qui a ete vendu. Permet d'analyser les produits les plus vendus, les marges par produit, l'impact des remises.

---

### 1.3 Sales.Customer - Clients

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **CustomerID** | INT (PK) | Identifiant unique du client. | 1, 2, 3... |
| **TerritoryID** | INT (FK) | Territoire geographique du client. | 1, 2, 5 |
| **AccountNumber** | VARCHAR | Numero de compte client formaté (AW + 8 chiffres). | AW00000001 |
| **CustomerType** | CHAR(1) | Type de client: 'I' = Individual (particulier), 'S' = Store (revendeur/entreprise). | I, S |

**Signification metier**: Distinction critique entre ventes B2C (Individual) et B2B (Store). Impacte les analyses de segmentation et les strategies commerciales.

---

### 1.4 Sales.SalesPerson - Commerciaux

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **BusinessEntityID** | INT (PK) | Identifiant unique du commercial (lie a HumanResources.Employee). | 1, 2, 3... |
| **TerritoryID** | INT (FK) | Territoire de vente assigne au commercial. | 4, 9, 5 |
| **SalesQuota** | DECIMAL | Objectif de vente annuel assigne au commercial. | 414374.60 |
| **Bonus** | DECIMAL | Prime annuelle basee sur la performance. | 906.93, 9867.38 |
| **CommissionPct** | DECIMAL | Pourcentage de commission sur les ventes (0.0158 = 1.58%). | 0.0158, 0.0181 |
| **SalesYTD** | DECIMAL | Cumul des ventes depuis le debut de l'annee en cours. | 1439787.98 |
| **SalesLastYear** | DECIMAL | Total des ventes de l'annee precedente. | 692234.24 |

**Signification metier**: Gestion de la force de vente. Permet de calculer l'atteinte des objectifs, les commissions, et d'identifier les meilleurs commerciaux.

---

### 1.5 Sales.SalesTerritory - Territoires de Vente

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **TerritoryID** | INT (PK) | Identifiant unique du territoire. | 1, 2, 3... |
| **Name** | VARCHAR | Nom du territoire (region geographique). | Northwest, Northeast, Central |
| **Group** | VARCHAR | Groupe geographique de haut niveau. | North America, Europe, Pacific |
| **CountryRegionCode** | CHAR(2) | Code ISO du pays. | US, CA, FR, DE, AU, GB |

**Signification metier**: Structure geographique pour l'analyse des ventes par region, la gestion des commerciaux, et le reporting regional.

---

## 2. DOMAINE PRODUCTION (Production)

### 2.1 Production.Product - Produits

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **ProductID** | INT (PK) | Identifiant unique du produit. | 1, 2, 3... |
| **Name** | VARCHAR | Nom commercial du produit. | Mountain-100 Black, 42 |
| **ProductNumber** | VARCHAR | Code produit interne (SKU). | PR-0001, BK-M82S-38 |
| **ProductSubcategoryID** | INT (FK) | Reference vers la sous-categorie (nullable pour composants bruts). | 1, 7, NULL |
| **ListPrice** | DECIMAL | Prix de vente catalogue actuel. | 400.31, 3578.27 |
| **StandardCost** | DECIMAL | Cout standard de fabrication/achat. Base pour le calcul des marges. | 214.84, 1898.09 |
| **SafetyStockLevel** | INT | Niveau minimum de stock a maintenir pour eviter les ruptures. | 100, 500 |
| **ReorderPoint** | INT | Seuil de declenchement d'un reapprovisionnement. | 75, 375 |
| **Color** | VARCHAR | Couleur du produit (nullable). | Black, Silver, Red, Blue, Yellow |
| **Size** | VARCHAR | Taille du produit (nullable). | S, M, L, XL, 38, 42 |
| **Weight** | DECIMAL | Poids du produit en kg (nullable). | 0.23, 24.83 |

**Signification metier**: Catalogue produits. StandardCost est crucial pour les calculs de marge brute. SafetyStockLevel et ReorderPoint controlent la gestion des stocks.

---

### 2.2 Production.ProductCategory - Categories

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **ProductCategoryID** | INT (PK) | Identifiant unique de la categorie. | 1, 2, 3, 4 |
| **Name** | VARCHAR | Nom de la categorie principale. | Bikes, Components, Clothing, Accessories |

**Signification metier**: Premier niveau de classification. AdventureWorks vend des velos (Bikes) et des pieces/accessoires.

---

### 2.3 Production.ProductSubcategory - Sous-categories

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **ProductSubcategoryID** | INT (PK) | Identifiant unique de la sous-categorie. | 1, 2, 3... |
| **ProductCategoryID** | INT (FK) | Reference vers la categorie parent. | 1, 2 |
| **Name** | VARCHAR | Nom de la sous-categorie. | Mountain Bikes, Road Bikes, Handlebars |

**Signification metier**: Classification fine des produits pour l'analyse des ventes par segment.

---

### 2.4 Production.WorkOrder - Ordres de Fabrication

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **WorkOrderID** | INT (PK) | Identifiant unique de l'ordre de fabrication. | 1, 2, 3... |
| **ProductID** | INT (FK) | Produit a fabriquer. | 225, 208 |
| **OrderQty** | INT | Quantite a produire. | 397, 201 |
| **StockedQty** | INT | Quantite effectivement mise en stock (OrderQty - ScrappedQty). | 391, 195 |
| **ScrappedQty** | INT | Quantite mise au rebut (defauts de fabrication). | 6, 11 |
| **StartDate** | DATETIME | Date de debut de fabrication. | 2019-04-14 |
| **EndDate** | DATETIME | Date de fin effective (NULL si en cours). | 2019-04-26 |
| **DueDate** | DATETIME | Date de fin prevue. | 2019-05-02 |
| **ScrapReasonID** | INT (FK) | Reference vers le motif de rebut (nullable). | 6, 7, 8, NULL |

**Signification metier**: Suivi de la production. Permet de calculer le taux de rebut (ScrapRate), le rendement (YieldRate), et le respect des delais.

---

### 2.5 Production.ProductInventory - Stock

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **ProductID** | INT (PK, FK) | Produit en stock. | 1, 2 |
| **LocationID** | INT (PK, FK) | Emplacement de stockage. | 1, 2, 3, 5 |
| **Shelf** | CHAR(1) | Identifiant de l'etagere dans l'emplacement. | A, B, C, D, E |
| **Bin** | INT | Numero du casier sur l'etagere. | 1-99 |
| **Quantity** | INT | Quantite en stock a cet emplacement. | 0-500 |

**Signification metier**: Position physique des stocks. Cle composite (ProductID + LocationID). Un meme produit peut etre stocke a plusieurs endroits.

---

### 2.6 Production.Location - Emplacements

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **LocationID** | INT (PK) | Identifiant unique de l'emplacement. | 1, 2, 3... |
| **Name** | VARCHAR | Nom descriptif de l'emplacement/zone. | Tool Crib, Sheet Metal Racks, Paint Shop |

**Signification metier**: Zones de l'entrepot/usine. Permet de localiser les stocks et d'optimiser les flux.

---

## 3. DOMAINE ACHATS (Purchasing)

### 3.1 Purchasing.PurchaseOrderHeader - Commandes d'Achat

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **PurchaseOrderID** | INT (PK) | Identifiant unique de la commande d'achat. | 1, 2, 3... |
| **VendorID** | INT (FK) | Reference vers le fournisseur. | 52, 77, 36 |
| **OrderDate** | DATETIME | Date de passation de commande au fournisseur. | 2018-12-11 |
| **ShipDate** | DATETIME | Date de livraison prevue/reelle. | 2018-12-19 |
| **Status** | INT | Statut: 1=En attente, 2=Approuvee, 3=Rejetee, 4=Complete. | 2, 3, 4 |
| **SubTotal** | DECIMAL | Total des lignes de commande. | 216805.66 |
| **TaxAmt** | DECIMAL | Taxes. | 17344.45 |
| **Freight** | DECIMAL | Frais de port. | 5086.86 |
| **TotalDue** | DECIMAL | Total a payer au fournisseur. | 239236.97 |

**Signification metier**: Approvisionnement. Source pour l'analyse des depenses fournisseurs, la performance achats.

---

### 3.2 Purchasing.PurchaseOrderDetail - Lignes de Commande d'Achat

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **PurchaseOrderID** | INT (FK) | Reference vers l'en-tete de commande. | 1 |
| **PurchaseOrderDetailID** | INT (PK) | Identifiant unique de la ligne. | 1, 2, 3... |
| **ProductID** | INT (FK) | Produit commande. | 281, 63 |
| **OrderQty** | INT | Quantite commandee. | 177, 407 |
| **UnitPrice** | DECIMAL | Prix unitaire negocie avec le fournisseur. | 325.93, 58.96 |
| **LineTotal** | DECIMAL | Total de la ligne = OrderQty * UnitPrice. | 57689.50 |
| **ReceivedQty** | INT | Quantite effectivement recue. | 159, 407 |
| **RejectedQty** | INT | Quantite rejetee pour non-conformite. | 0, 1, 8, 13 |
| **DueDate** | DATETIME | Date de livraison attendue pour cette ligne. | 2018-12-23 |

**Signification metier**: Detail des achats. RejectedQty permet de calculer le taux de rejet fournisseur (qualite).

---

### 3.3 Purchasing.Vendor - Fournisseurs

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **BusinessEntityID** | INT (PK) | Identifiant unique du fournisseur. | 1, 2, 3... |
| **Name** | VARCHAR | Nom commercial du fournisseur. | Vendor-001, Acme Corp |
| **AccountNumber** | VARCHAR | Numero de compte fournisseur. | VEN00001 |
| **CreditRating** | INT | Note de solvabilite (1=Excellent a 5=Mauvais). | 1, 2, 3, 4, 5 |
| **ActiveFlag** | BOOL | Fournisseur actif (True) ou inactif (False). | True, False |

**Signification metier**: Carnet d'adresses fournisseurs. CreditRating aide a la gestion des risques fournisseurs.

---

## 4. DOMAINE RH (HumanResources)

### 4.1 HumanResources.Employee - Employes

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **BusinessEntityID** | INT (PK) | Identifiant unique de l'employe. | 1, 2, 3... |
| **JobTitle** | VARCHAR | Intitule du poste occupe. | Design Engineer, Production Technician |
| **BirthDate** | DATE | Date de naissance (pour calculs d'age). | 1965-08-24 |
| **HireDate** | DATE | Date d'embauche (pour calculs d'anciennete). | 2013-11-16 |
| **Gender** | CHAR(1) | Genre: 'M' = Masculin, 'F' = Feminin. | M, F |
| **VacationHours** | INT | Solde d'heures de conges payes. | 0-99 |
| **SickLeaveHours** | INT | Solde d'heures de conge maladie. | 0-79 |
| **DepartmentID** | INT (FK) | Reference vers le departement. | 5, 8, 15, 16 |

**Signification metier**: Registre du personnel. Permet d'analyser les effectifs, l'anciennete, l'absenteisme.

---

### 4.2 HumanResources.Department - Departements

| Colonne | Type | Description Semantique | Exemple |
|---------|------|------------------------|---------|
| **DepartmentID** | INT (PK) | Identifiant unique du departement. | 1, 2, 3... |
| **Name** | VARCHAR | Nom du departement. | Engineering, Sales, Production |
| **GroupName** | VARCHAR | Division/groupe fonctionnel. | Research and Development, Sales and Marketing, Manufacturing |

**Signification metier**: Structure organisationnelle. GroupName represente les grandes divisions de l'entreprise.

---

## 5. RESUME DES TYPES DE DONNEES

### Conventions de nommage

| Suffixe | Signification | Exemple |
|---------|---------------|---------|
| **ID** | Identifiant (cle primaire ou etrangere) | CustomerID, ProductID |
| **Date** | Date ou datetime | OrderDate, HireDate |
| **Qty** | Quantite (entier) | OrderQty, ReceivedQty |
| **Amt** | Montant monetaire | TaxAmt, TotalDue |
| **Pct** | Pourcentage (decimal) | CommissionPct, UnitPriceDiscount |
| **Flag** | Booleen (True/False) | OnlineOrderFlag, ActiveFlag |
| **YTD** | Year To Date (cumul annuel) | SalesYTD |
| **Level** | Niveau/seuil | SafetyStockLevel |
| **Point** | Seuil de declenchement | ReorderPoint |

---

## 6. RELATIONS ENTRE TABLES

```
Sales.SalesTerritory (1) ----< (N) Sales.Customer
                     (1) ----< (N) Sales.SalesPerson
                     (1) ----< (N) Sales.SalesOrderHeader

Sales.Customer (1) ----< (N) Sales.SalesOrderHeader
Sales.SalesPerson (1) ----< (N) Sales.SalesOrderHeader

Sales.SalesOrderHeader (1) ----< (N) Sales.SalesOrderDetail
Sales.SalesOrderDetail (N) >---- (1) Production.Product

Production.ProductCategory (1) ----< (N) Production.ProductSubcategory
Production.ProductSubcategory (1) ----< (N) Production.Product
Production.Product (1) ----< (N) Production.WorkOrder
                   (1) ----< (N) Production.ProductInventory

Production.Location (1) ----< (N) Production.ProductInventory

Purchasing.Vendor (1) ----< (N) Purchasing.PurchaseOrderHeader
Purchasing.PurchaseOrderHeader (1) ----< (N) Purchasing.PurchaseOrderDetail

HumanResources.Department (1) ----< (N) HumanResources.Employee
```

---

## 7. COLONNES CRITIQUES POUR LES KPIs

| Domaine | Colonne | KPIs Associes |
|---------|---------|---------------|
| **Ventes** | TotalDue | Chiffre d'affaires, Revenue par client, par territoire |
| **Ventes** | OrderQty | Unites vendues, Taille moyenne des commandes |
| **Ventes** | UnitPriceDiscount | Analyse des remises |
| **Production** | StandardCost | Marge brute, Cout des ventes |
| **Production** | ScrappedQty, OrderQty | Taux de rebut, Rendement |
| **Production** | Quantity, SafetyStockLevel | Alertes stock, Rotation |
| **Achats** | TotalDue | Depenses fournisseurs |
| **Achats** | RejectedQty, ReceivedQty | Taux de rejet qualite |
| **RH** | HireDate | Anciennete moyenne |
| **RH** | VacationHours, SickLeaveHours | Absenteisme |

---

*Document genere le 2025-12-08*
*Base sur l'analyse des donnees reelles AdventureWorks*
