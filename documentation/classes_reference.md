# AdventureWorks Ontology - Référence des Classes

## Table des Matières

1. [Vue d'ensemble](#vue-densemble)
2. [Classes du Domaine Person](#classes-du-domaine-person)
3. [Classes du Domaine Human Resources](#classes-du-domaine-human-resources)
4. [Classes du Domaine Production](#classes-du-domaine-production)
5. [Classes du Domaine Purchasing](#classes-du-domaine-purchasing)
6. [Classes du Domaine Sales](#classes-du-domaine-sales)

---

## Vue d'ensemble

Cette ontologie comprend **31 classes** réparties en **5 domaines métier** + 1 supertype.

| Domaine | Nombre de Classes | Description |
|---------|-------------------|-------------|
| Core | 1 | Supertype BusinessEntity |
| Person | 6 | Gestion des personnes et adresses |
| Human Resources | 4 | Gestion des employés |
| Production | 13 | Catalogue et fabrication produits |
| Purchasing | 4 | Achats et fournisseurs |
| Sales | 12 | Ventes et clients |

---

## Classes du Domaine Person

### `aw:BusinessEntity`

**Supertype** - Classe abstraite représentant toute entité commerciale.

| Propriété | Type | Description |
|-----------|------|-------------|
| - | - | Classe abstraite, pas d'attributs directs |

**Sous-classes:** Person, Vendor, Customer

---

### `aw:Person`

Représente une personne physique.

| Propriété | Type | Obligatoire | Description |
|-----------|------|-------------|-------------|
| `firstName` | string | Oui | Prénom |
| `lastName` | string | Oui | Nom de famille |
| `middleName` | string | Non | Deuxième prénom |
| `emailAddress` | string | Non | Adresse email |
| `phoneNumber` | string | Non | Numéro de téléphone |

**Relations:**
- `hasAddress` → Address (0..*)
- `ownsCreditCard` → CreditCard (0..*)

**Hérite de:** BusinessEntity, foaf:Person

---

### `aw:Address`

Adresse postale d'une entité.

| Propriété | Type | Obligatoire | Description |
|-----------|------|-------------|-------------|
| `addressLine1` | string | Oui | Ligne d'adresse 1 |
| `addressLine2` | string | Non | Ligne d'adresse 2 |
| `city` | string | Oui | Ville |
| `postalCode` | string | Oui | Code postal |

**Relations:**
- `addressType` → AddressType (1)
- `locatedIn` → StateProvince (1)

**Hérite de:** schema:PostalAddress

---

### `aw:AddressType`

Classification des types d'adresses.

**Instances typiques:**
- Home (Domicile)
- Office (Bureau)
- Billing (Facturation)
- Shipping (Livraison)

**Hérite de:** skos:Concept

---

### `aw:StateProvince`

État ou province au sein d'un pays.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom de l'état/province |
| `stateProvinceCode` | string | Code (ex: CA, TX) |

**Relations:**
- `partOfCountry` → CountryRegion (1)

**Hérite de:** schema:AdministrativeArea

---

### `aw:CountryRegion`

Pays ou région géographique.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom du pays |
| `countryRegionCode` | string | Code ISO (ex: US, FR) |

**Hérite de:** schema:Country

---

## Classes du Domaine Human Resources

### `aw:Employee`

Personne employée par Adventure Works.

| Propriété | Type | Obligatoire | Description |
|-----------|------|-------------|-------------|
| `jobTitle` | string | Oui | Titre du poste |
| `birthDate` | date | Oui | Date de naissance |
| `hireDate` | date | Oui | Date d'embauche |
| `salary` | decimal | Oui | Salaire |
| `gender` | string | Oui | Genre (M/F) |
| `vacationHours` | integer | Non | Heures de congé |
| `sickLeaveHours` | integer | Non | Heures de maladie |

**Relations:**
- `worksIn` → Department (1)
- `hasShift` → Shift (1)
- `reportsTo` → Employee (0..1)

**Hérite de:** Person

---

### `aw:Department`

Unité organisationnelle.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom du département |
| `groupName` | string | Groupe (Executive, R&D, Sales, etc.) |

**Instances typiques:**
- Engineering
- Sales
- Marketing
- Human Resources
- Production

**Hérite de:** org:OrganizationalUnit

---

### `aw:Shift`

Période de travail.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom de l'équipe |
| `startTime` | time | Heure de début |
| `endTime` | time | Heure de fin |

**Instances typiques:**
- Day (Jour): 07:00 - 15:00
- Evening (Soir): 15:00 - 23:00
- Night (Nuit): 23:00 - 07:00

---

### `aw:JobCandidate`

Candidat à un emploi.

| Propriété | Type | Description |
|-----------|------|-------------|
| `resume` | string | CV du candidat (XML) |

**Hérite de:** Person

---

## Classes du Domaine Production

### `aw:Product`

Article manufacturé ou vendu.

| Propriété | Type | Obligatoire | Description |
|-----------|------|-------------|-------------|
| `productName` | string | Oui | Nom du produit |
| `productNumber` | string | Oui | Numéro unique |
| `color` | string | Non | Couleur |
| `size` | string | Non | Taille |
| `weight` | decimal | Non | Poids |
| `listPrice` | decimal | Oui | Prix catalogue |
| `standardCost` | decimal | Oui | Coût standard |
| `sellStartDate` | date | Oui | Début de vente |
| `sellEndDate` | date | Non | Fin de vente |
| `safetyStockLevel` | integer | Oui | Stock de sécurité |
| `reorderPoint` | integer | Oui | Seuil de réappro |

**Relations:**
- `hasSubcategory` → ProductSubcategory (0..1)
- `hasModel` → ProductModel (0..1)
- `hasComponent` → Product (0..*) - relation récursive

**Hérite de:** schema:Product

---

### `aw:ProductCategory`

Catégorie de haut niveau.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom de la catégorie |

**Instances:**
| ID | Nom | Description |
|----|-----|-------------|
| 1 | Bikes | Vélos complets |
| 2 | Components | Pièces détachées |
| 3 | Clothing | Vêtements cyclistes |
| 4 | Accessories | Accessoires |

**Hérite de:** skos:Concept

---

### `aw:ProductSubcategory`

Sous-catégorie de produits.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom de la sous-catégorie |

**Exemples par catégorie:**

| Catégorie | Sous-catégories |
|-----------|-----------------|
| Bikes | Mountain Bikes, Road Bikes, Touring Bikes |
| Components | Brakes, Chains, Cranksets, Derailleurs, Forks, Handlebars, Pedals, Saddles, Wheels |
| Clothing | Bib-Shorts, Caps, Gloves, Jerseys, Shorts, Socks, Tights, Vests |
| Accessories | Bike Racks, Bike Stands, Bottles, Cages, Cleaners, Fenders, Helmets, Lights, Locks, Pumps, Tires, Tubes |

**Relations:**
- `belongsToCategory` → ProductCategory (1)

**Hérite de:** skos:Concept

---

### `aw:ProductModel`

Modèle ou ligne de produits.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom du modèle |
| `catalogDescription` | string | Description catalogue (XML) |

**Relations:**
- `hasDescription` → ProductDescription (0..*)

---

### `aw:ProductDescription`

Description textuelle multilingue.

| Propriété | Type | Description |
|-----------|------|-------------|
| `description` | string | Texte de description |
| `culture` | string | Code langue (en, fr, etc.) |

---

### `aw:BillOfMaterials`

Nomenclature - composants d'un produit.

| Propriété | Type | Description |
|-----------|------|-------------|
| `perAssemblyQty` | decimal | Quantité par assemblage |
| `startDate` | date | Date de début validité |
| `endDate` | date | Date de fin validité |

**Relations:**
- Produit parent → Product
- Produit composant → Product

---

### `aw:WorkOrder`

Ordre de fabrication.

| Propriété | Type | Description |
|-----------|------|-------------|
| `orderQty` | integer | Quantité commandée |
| `startDate` | date | Date de début |
| `endDate` | date | Date de fin |
| `dueDate` | date | Date d'échéance |
| `scrappedQty` | integer | Quantité rebutée |

**Relations:**
- `producesProduct` → Product (1)
- `scrappedFor` → ScrapReason (0..1)

---

### `aw:Location`

Emplacement physique (entrepôt/usine).

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom de l'emplacement |
| `costRate` | decimal | Taux de coût horaire |
| `availability` | decimal | Heures disponibles |

**Hérite de:** schema:Place

---

### `aw:ProductInventory`

Stock de produit à un emplacement.

| Propriété | Type | Description |
|-----------|------|-------------|
| `quantity` | integer | Quantité en stock |
| `bin` | integer | Numéro de casier |
| `shelf` | string | Étagère |

**Relations:**
- `inventoryOf` → Product (1)
- `storedAt` → Location (1)

---

### `aw:UnitMeasure`

Unité de mesure.

| Propriété | Type | Description |
|-----------|------|-------------|
| `unitMeasureCode` | string | Code (EA, KG, M, etc.) |
| `name` | string | Nom complet |

---

### `aw:ScrapReason`

Motif de mise au rebut.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom du motif |

**Instances typiques:**
- Brake assembly not as per spec
- Color incorrect
- Drill size too large
- Gouge in metal
- Trim length too long

---

## Classes du Domaine Purchasing

### `aw:Vendor`

Fournisseur de l'entreprise.

| Propriété | Type | Obligatoire | Description |
|-----------|------|-------------|-------------|
| `vendorName` | string | Oui | Nom du fournisseur |
| `accountNumber` | string | Oui | Numéro de compte |
| `creditRating` | integer | Oui | Note de crédit (1-5) |
| `activeFlag` | boolean | Oui | Fournisseur actif |

**Relations:**
- `hasAddress` → Address (1..*)

**Hérite de:** BusinessEntity, schema:Organization

---

### `aw:PurchaseOrder`

Commande d'achat passée à un fournisseur.

| Propriété | Type | Obligatoire | Description |
|-----------|------|-------------|-------------|
| `orderNumber` | string | Oui | Numéro de commande |
| `orderDate` | date | Oui | Date de commande |
| `shipDate` | date | Non | Date d'expédition |
| `subTotal` | decimal | Oui | Sous-total |
| `taxAmount` | decimal | Oui | Montant taxes |
| `freight` | decimal | Oui | Frais de port |
| `totalDue` | decimal | Oui | Montant total |
| `status` | integer | Oui | Statut (1-4) |

**Statuts:**
| Code | Signification |
|------|---------------|
| 1 | Pending (En attente) |
| 2 | Approved (Approuvé) |
| 3 | Rejected (Rejeté) |
| 4 | Complete (Terminé) |

**Relations:**
- `orderedFrom` → Vendor (1)
- `hasPurchaseLine` → PurchaseOrderLine (1..*)
- `shippedVia` → ShipMethod (1)

**Hérite de:** schema:Order

---

### `aw:PurchaseOrderLine`

Ligne de détail d'une commande d'achat.

| Propriété | Type | Description |
|-----------|------|-------------|
| `quantity` | integer | Quantité commandée |
| `unitPrice` | decimal | Prix unitaire |
| `lineTotal` | decimal | Total de la ligne |
| `dueDate` | date | Date de livraison prévue |
| `receivedQty` | decimal | Quantité reçue |
| `rejectedQty` | decimal | Quantité rejetée |

**Relations:**
- `purchaseLineProduct` → Product (1)

---

### `aw:ShipMethod`

Mode d'expédition.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom du transporteur |
| `shipBase` | decimal | Frais de base |
| `shipRate` | decimal | Taux par unité |

**Instances typiques:**
- XRQ - TRUCK GROUND
- ZY - EXPRESS
- OVERNIGHT J-FAST
- CARGO TRANSPORT 5

---

## Classes du Domaine Sales

### `aw:Customer`

Client achetant des produits.

| Propriété | Type | Description |
|-----------|------|-------------|
| `accountNumber` | string | Numéro de compte client |

**Relations:**
- `inTerritory` → SalesTerritory (0..1)

**Hérite de:** BusinessEntity

---

### `aw:Store`

Point de vente ou revendeur.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom du magasin |
| `demographics` | string | Données démographiques (XML) |

**Relations:**
- `salesPerson` → SalesPerson (0..1)

**Hérite de:** Customer, schema:Store

---

### `aw:SalesOrder`

Commande de vente d'un client.

| Propriété | Type | Obligatoire | Description |
|-----------|------|-------------|-------------|
| `orderNumber` | string | Oui | Numéro de commande |
| `orderDate` | date | Oui | Date de commande |
| `dueDate` | date | Oui | Date d'échéance |
| `shipDate` | date | Non | Date d'expédition |
| `subTotal` | decimal | Oui | Sous-total |
| `taxAmount` | decimal | Oui | Montant taxes |
| `freight` | decimal | Oui | Frais de port |
| `totalDue` | decimal | Oui | Montant total |
| `status` | string | Oui | Statut |
| `onlineOrderFlag` | boolean | Oui | Commande en ligne |

**Statuts:**
| Code | Signification |
|------|---------------|
| 1 | In process (En cours) |
| 2 | Approved (Approuvé) |
| 3 | Backordered (En rupture) |
| 4 | Rejected (Rejeté) |
| 5 | Shipped (Expédié) |
| 6 | Cancelled (Annulé) |

**Relations:**
- `placedBy` → Customer (1)
- `handledBy` → SalesPerson (0..1)
- `hasSalesLine` → SalesOrderLine (1..*)
- `hasSalesReason` → SalesReason (0..*)
- `paidWith` → CreditCard (0..1)
- `usedCurrency` → Currency (0..1)
- `shipToAddress` → Address (1)
- `billToAddress` → Address (1)

**Hérite de:** schema:Order

---

### `aw:SalesOrderLine`

Ligne de détail d'une commande de vente.

| Propriété | Type | Description |
|-----------|------|-------------|
| `quantity` | integer | Quantité commandée |
| `unitPrice` | decimal | Prix unitaire |
| `discount` | decimal | Remise (%) |
| `lineTotal` | decimal | Total de la ligne |

**Relations:**
- `salesLineProduct` → Product (1)
- `hasSpecialOffer` → SpecialOffer (0..1)

---

### `aw:SalesPerson`

Employé responsable des ventes.

| Propriété | Type | Description |
|-----------|------|-------------|
| `salesQuota` | decimal | Quota de ventes |
| `bonus` | decimal | Prime |
| `commissionPct` | decimal | % de commission |
| `salesYTD` | decimal | Ventes année en cours |
| `salesLastYear` | decimal | Ventes année précédente |

**Relations:**
- `assignedToTerritory` → SalesTerritory (0..1)

**Hérite de:** Employee

---

### `aw:SalesTerritory`

Zone géographique de ventes.

| Propriété | Type | Description |
|-----------|------|-------------|
| `territoryName` | string | Nom du territoire |
| `countryRegionCode` | string | Code pays |
| `group` | string | Groupe (North America, Europe, Pacific) |
| `salesQuota` | decimal | Quota de ventes |
| `salesYTD` | decimal | Ventes année en cours |
| `costYTD` | decimal | Coûts année en cours |

**Instances:**
| ID | Territoire | Groupe |
|----|------------|--------|
| 1 | Northwest | North America |
| 2 | Northeast | North America |
| 3 | Central | North America |
| 4 | Southwest | North America |
| 5 | Southeast | North America |
| 6 | Canada | North America |
| 7 | France | Europe |
| 8 | Germany | Europe |
| 9 | Australia | Pacific |
| 10 | United Kingdom | Europe |

**Hérite de:** schema:Place

---

### `aw:SpecialOffer`

Promotion ou réduction sur les produits.

| Propriété | Type | Description |
|-----------|------|-------------|
| `description` | string | Description de l'offre |
| `discountPct` | decimal | Pourcentage de réduction |
| `type` | string | Type d'offre |
| `startDate` | date | Date de début |
| `endDate` | date | Date de fin |
| `minQty` | integer | Quantité minimum |
| `maxQty` | integer | Quantité maximum |

**Hérite de:** schema:Offer

---

### `aw:SalesReason`

Motif pour lequel un client a effectué un achat.

| Propriété | Type | Description |
|-----------|------|-------------|
| `name` | string | Nom du motif |
| `reasonType` | string | Type (Marketing, Other, Promotion) |

**Instances typiques:**
- Price
- On Promotion
- Magazine Advertisement
- Television Advertisement
- Manufacturer
- Review
- Demo Event
- Sponsorship

---

### `aw:Currency`

Devise monétaire.

| Propriété | Type | Description |
|-----------|------|-------------|
| `currencyCode` | string | Code ISO (USD, EUR, etc.) |
| `name` | string | Nom de la devise |

**Instances principales:**
| Code | Devise |
|------|--------|
| USD | US Dollar |
| EUR | Euro |
| GBP | British Pound |
| CAD | Canadian Dollar |
| AUD | Australian Dollar |

---

### `aw:CreditCard`

Carte de crédit d'un client.

| Propriété | Type | Description |
|-----------|------|-------------|
| `cardType` | string | Type de carte |
| `cardNumber` | string | Numéro (masqué) |
| `expMonth` | integer | Mois d'expiration |
| `expYear` | integer | Année d'expiration |

**Types de cartes:**
- Vista
- Distinguish
- ColonialVoice
- SuperiorCard

---

### `aw:ShoppingCartItem`

Article dans le panier d'achat en ligne.

| Propriété | Type | Description |
|-----------|------|-------------|
| `quantity` | integer | Quantité |
| `dateCreated` | datetime | Date d'ajout |

**Relations:**
- `product` → Product (1)

---

## Index des Propriétés d'Objet (Relations)

| Propriété | Domaine | Portée | Cardinalité |
|-----------|---------|--------|-------------|
| `hasAddress` | BusinessEntity | Address | 0..* |
| `addressType` | Address | AddressType | 1 |
| `locatedIn` | Address | StateProvince | 1 |
| `partOfCountry` | StateProvince | CountryRegion | 1 |
| `worksIn` | Employee | Department | 1 |
| `hasShift` | Employee | Shift | 1 |
| `reportsTo` | Employee | Employee | 0..1 |
| `belongsToCategory` | ProductSubcategory | ProductCategory | 1 |
| `hasSubcategory` | Product | ProductSubcategory | 0..1 |
| `hasModel` | Product | ProductModel | 0..1 |
| `hasDescription` | ProductModel | ProductDescription | 0..* |
| `hasComponent` | Product | Product | 0..* |
| `inventoryOf` | ProductInventory | Product | 1 |
| `storedAt` | ProductInventory | Location | 1 |
| `producesProduct` | WorkOrder | Product | 1 |
| `scrappedFor` | WorkOrder | ScrapReason | 0..1 |
| `suppliedBy` | Product | Vendor | 0..* |
| `orderedFrom` | PurchaseOrder | Vendor | 1 |
| `hasPurchaseLine` | PurchaseOrder | PurchaseOrderLine | 1..* |
| `purchaseLineProduct` | PurchaseOrderLine | Product | 1 |
| `shippedVia` | PurchaseOrder | ShipMethod | 1 |
| `placedBy` | SalesOrder | Customer | 1 |
| `handledBy` | SalesOrder | SalesPerson | 0..1 |
| `hasSalesLine` | SalesOrder | SalesOrderLine | 1..* |
| `salesLineProduct` | SalesOrderLine | Product | 1 |
| `hasSpecialOffer` | SalesOrderLine | SpecialOffer | 0..1 |
| `assignedToTerritory` | SalesPerson | SalesTerritory | 0..1 |
| `inTerritory` | Customer | SalesTerritory | 0..1 |
| `hasSalesReason` | SalesOrder | SalesReason | 0..* |
| `paidWith` | SalesOrder | CreditCard | 0..1 |
| `ownsCreditCard` | Person | CreditCard | 0..* |
| `usedCurrency` | SalesOrder | Currency | 0..1 |
