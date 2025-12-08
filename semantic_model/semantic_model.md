# AdventureWorks - Modèle Sémantique

## Vue d'ensemble

Ce modèle sémantique représente le domaine métier d'**Adventure Works Cycles**, une entreprise fictive de fabrication et vente de vélos.

---

## Architecture du Modèle

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          BUSINESS ENTITY (Supertype)                        │
│                    Entité de base pour toutes les relations                 │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
           ┌──────────────────────────┼──────────────────────────┐
           │                          │                          │
           ▼                          ▼                          ▼
    ┌─────────────┐            ┌─────────────┐            ┌─────────────┐
    │   PERSON    │            │   VENDOR    │            │  CUSTOMER   │
    │  (Personne) │            │(Fournisseur)│            │   (Client)  │
    └─────────────┘            └─────────────┘            └─────────────┘
           │                          │                          │
           ▼                          │                          │
    ┌─────────────┐                   │                          │
    │  EMPLOYEE   │                   │                          │
    │  (Employé)  │                   │                          │
    └─────────────┘                   │                          │
           │                          │                          │
           ▼                          │                          │
    ┌─────────────┐                   │                          │
    │ SALESPERSON │                   │                          │
    │ (Commercial)│                   │                          │
    └─────────────┘                   │                          │
                                      │                          │
                                      ▼                          ▼
                            ┌─────────────────────────────────────────┐
                            │              TRANSACTIONS               │
                            │    (Purchase Orders / Sales Orders)     │
                            └─────────────────────────────────────────┘
                                              │
                                              ▼
                                    ┌─────────────────┐
                                    │     PRODUCT     │
                                    │    (Produit)    │
                                    └─────────────────┘
```

---

## Les 5 Domaines Métier

### 1. 👤 PERSON (Personnes)

```
┌────────────────────────────────────────────────────────────────┐
│                        PERSON DOMAIN                           │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │  BusinessEntity  │────▶│      Person      │                │
│  │   (Supertype)    │     │    (Personne)    │                │
│  └──────────────────┘     └────────┬─────────┘                │
│                                    │                           │
│                           hasAddress│                          │
│                                    ▼                           │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │   AddressType    │◀────│     Address      │                │
│  │ (Type d'adresse) │     │    (Adresse)     │                │
│  └──────────────────┘     └────────┬─────────┘                │
│                                    │locatedIn                  │
│                                    ▼                           │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │  CountryRegion   │◀────│  StateProvince   │                │
│  │      (Pays)      │     │ (État/Province)  │                │
│  └──────────────────┘     └──────────────────┘                │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Classes principales:**
| Classe | Description |
|--------|-------------|
| `Person` | Personne physique (prénom, nom, email, téléphone) |
| `Address` | Adresse postale avec ville et code postal |
| `StateProvince` | État ou province |
| `CountryRegion` | Pays ou région |
| `AddressType` | Type d'adresse (domicile, bureau, livraison) |

---

### 2. 🏢 HUMAN RESOURCES (Ressources Humaines)

```
┌────────────────────────────────────────────────────────────────┐
│                   HUMAN RESOURCES DOMAIN                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────┐                                         │
│  │      Person      │                                         │
│  └────────┬─────────┘                                         │
│           │ (inheritance)                                      │
│           ▼                                                    │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │     Employee     │────▶│    Department    │                │
│  │    (Employé)     │works│  (Département)   │                │
│  │                  │ In  │                  │                │
│  └────────┬─────────┘     └──────────────────┘                │
│           │                                                    │
│           │hasShift       ┌──────────────────┐                │
│           └──────────────▶│      Shift       │                │
│           │               │    (Équipe)      │                │
│           │               └──────────────────┘                │
│           │reportsTo                                           │
│           └──────────────▶ Employee (relation récursive)      │
│                                                                │
│  ┌──────────────────┐                                         │
│  │   JobCandidate   │ (Candidats à l'embauche)                │
│  └──────────────────┘                                         │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Attributs clés Employee:**
- `jobTitle` - Titre du poste
- `hireDate` - Date d'embauche
- `salary` - Salaire
- `vacationHours` - Heures de congé
- `sickLeaveHours` - Heures de maladie

---

### 3. �icing PRODUCTION (Fabrication)

```
┌────────────────────────────────────────────────────────────────┐
│                      PRODUCTION DOMAIN                         │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────┐                                         │
│  │ ProductCategory  │  (Vélos, Composants, Vêtements, Access.)│
│  └────────┬─────────┘                                         │
│           │belongsToCategory                                   │
│           ▼                                                    │
│  ┌──────────────────┐                                         │
│  │ProductSubcategory│  (VTT, Route, Freins, Roues...)         │
│  └────────┬─────────┘                                         │
│           │hasSubcategory                                      │
│           ▼                                                    │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │     Product      │────▶│   ProductModel   │                │
│  │    (Produit)     │has  │    (Modèle)      │                │
│  │                  │Model│                  │                │
│  └─┬──────────────┬─┘     └────────┬─────────┘                │
│    │              │                │                           │
│    │              │                ▼                           │
│    │              │       ┌──────────────────┐                │
│    │              │       │ProductDescription│                │
│    │              │       │  (Description)   │                │
│    │              │       └──────────────────┘                │
│    │              │                                            │
│    │hasComponent  │inventoryOf                                 │
│    ▼              ▼                                            │
│  ┌────────┐  ┌──────────────────┐     ┌──────────────────┐   │
│  │Product │  │ ProductInventory │────▶│     Location     │   │
│  │(Compo- │  │     (Stock)      │stor │  (Emplacement)   │   │
│  │ sant)  │  │                  │edAt │                  │   │
│  └────────┘  └──────────────────┘     └──────────────────┘   │
│                                                                │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │    WorkOrder     │────▶│   ScrapReason    │                │
│  │(Ordre de Fabric.)│     │(Motif de Rebut)  │                │
│  └──────────────────┘     └──────────────────┘                │
│                                                                │
│  ┌──────────────────┐                                         │
│  │ BillOfMaterials  │  (Nomenclature - composants nécessaires)│
│  └──────────────────┘                                         │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Catégories de Produits:**
```
ProductCategory
├── Bikes (Vélos)
│   ├── Mountain Bikes (VTT)
│   ├── Road Bikes (Vélos de route)
│   └── Touring Bikes (Vélos de tourisme)
├── Components (Composants)
│   ├── Brakes (Freins)
│   ├── Chains (Chaînes)
│   ├── Wheels (Roues)
│   └── ...
├── Clothing (Vêtements)
│   ├── Jerseys (Maillots)
│   ├── Shorts
│   └── ...
└── Accessories (Accessoires)
    ├── Helmets (Casques)
    ├── Lights (Éclairages)
    └── ...
```

---

### 4. 📦 PURCHASING (Achats)

```
┌────────────────────────────────────────────────────────────────┐
│                      PURCHASING DOMAIN                         │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────┐                                         │
│  │      Vendor      │  (Fournisseur)                          │
│  │  - vendorName    │                                         │
│  │  - creditRating  │                                         │
│  └────────┬─────────┘                                         │
│           │                                                    │
│           │orderedFrom                                         │
│           ▼                                                    │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │  PurchaseOrder   │────▶│    ShipMethod    │                │
│  │(Commande Achat)  │ship │(Mode Expédition) │                │
│  │  - orderNumber   │Via  │                  │                │
│  │  - orderDate     │     └──────────────────┘                │
│  │  - totalDue      │                                         │
│  └────────┬─────────┘                                         │
│           │                                                    │
│           │hasPurchaseLine                                     │
│           ▼                                                    │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │PurchaseOrderLine │────▶│     Product      │                │
│  │ (Ligne Commande) │     │    (Produit)     │                │
│  │  - quantity      │     │                  │                │
│  │  - unitPrice     │     └──────────────────┘                │
│  └──────────────────┘                                         │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Flux d'achat:**
```
Vendor ──suppliedBy──▶ Product
   │
   │ orderedFrom
   ▼
PurchaseOrder ──hasPurchaseLine──▶ PurchaseOrderLine ──product──▶ Product
   │
   │ shippedVia
   ▼
ShipMethod
```

---

### 5. 💰 SALES (Ventes)

```
┌────────────────────────────────────────────────────────────────┐
│                        SALES DOMAIN                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │     Customer     │────▶│  SalesTerritory  │                │
│  │     (Client)     │ in  │   (Territoire)   │                │
│  └────────┬─────────┘Terr │  - salesQuota    │                │
│           │         itory │  - salesYTD      │                │
│           │               └────────▲─────────┘                │
│           │                        │                           │
│           │                        │assignedTo                 │
│           │               ┌────────┴─────────┐                │
│           │               │   SalesPerson    │                │
│           │               │   (Commercial)   │                │
│           │               └────────▲─────────┘                │
│           │                        │                           │
│           │placedBy                │handledBy                  │
│           ▼                        │                           │
│  ┌──────────────────┐──────────────┘                          │
│  │   SalesOrder     │                                         │
│  │(Commande Vente)  │     ┌──────────────────┐                │
│  │  - orderNumber   │────▶│   SalesReason    │                │
│  │  - orderDate     │has  │ (Motif d'achat)  │                │
│  │  - totalDue      │Sales│                  │                │
│  │  - status        │Reas.└──────────────────┘                │
│  └────────┬─────────┘                                         │
│           │                                                    │
│           │hasSalesLine                                        │
│           ▼                                                    │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │  SalesOrderLine  │────▶│   SpecialOffer   │                │
│  │ (Ligne Commande) │has  │ (Offre Spéciale) │                │
│  │  - quantity      │Spec │  - discount      │                │
│  │  - unitPrice     │Offer│                  │                │
│  │  - lineTotal     │     └──────────────────┘                │
│  └────────┬─────────┘                                         │
│           │                                                    │
│           │salesLineProduct                                    │
│           ▼                                                    │
│  ┌──────────────────┐                                         │
│  │     Product      │                                         │
│  └──────────────────┘                                         │
│                                                                │
│  Moyens de paiement:                                          │
│  ┌──────────────────┐     ┌──────────────────┐                │
│  │    CreditCard    │     │     Currency     │                │
│  │(Carte de Crédit) │     │     (Devise)     │                │
│  └──────────────────┘     └──────────────────┘                │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Modèle Sémantique Intégré

```
                              ┌─────────────────┐
                              │  COUNTRY REGION │
                              └────────▲────────┘
                                       │
                              ┌────────┴────────┐
                              │  STATE PROVINCE │
                              └────────▲────────┘
                                       │
                              ┌────────┴────────┐
                              │     ADDRESS     │
                              └────────▲────────┘
                                       │
         ┌─────────────────────────────┼─────────────────────────────┐
         │                             │                             │
┌────────┴────────┐          ┌────────┴────────┐          ┌────────┴────────┐
│     VENDOR      │          │     PERSON      │          │    CUSTOMER     │
│  (Fournisseur)  │          │   (Personne)    │          │    (Client)     │
└────────┬────────┘          └────────┬────────┘          └────────┬────────┘
         │                            │                            │
         │                   ┌────────┴────────┐                   │
         │                   │    EMPLOYEE     │                   │
         │                   │    (Employé)    │                   │
         │                   └────────┬────────┘                   │
         │                            │                            │
         │                   ┌────────┴────────┐                   │
         │                   │   SALESPERSON   │                   │
         │                   │   (Commercial)  │                   │
         │                   └────────┬────────┘                   │
         │                            │                            │
         │              ┌─────────────┼─────────────┐              │
         │              │             │             │              │
         │              │    ┌────────┴────────┐    │              │
         │              │    │ SALES TERRITORY │    │              │
         │              │    │  (Territoire)   │    │              │
         │              │    └─────────────────┘    │              │
         │              │                           │              │
         │     handledBy│                           │inTerritory   │
         │              │                           │              │
         ▼              ▼                           │              ▼
┌─────────────────┐                               │      ┌─────────────────┐
│ PURCHASE ORDER  │                               │      │   SALES ORDER   │
│(Commande Achat) │                               │      │(Commande Vente) │
└────────┬────────┘                               │      └────────┬────────┘
         │                                        │               │
         │                                        │               │
         ▼                                        │               ▼
┌─────────────────┐                               │      ┌─────────────────┐
│  PURCHASE LINE  │                               │      │   SALES LINE    │
└────────┬────────┘                               │      └────────┬────────┘
         │                                        │               │
         └────────────────────┬───────────────────┴───────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │     PRODUCT     │◀──────┐
                    │    (Produit)    │       │ hasComponent
                    └────────┬────────┘───────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
              ▼              ▼              ▼
    ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
    │   PRODUCT   │  │   PRODUCT   │  │  INVENTORY  │
    │   MODEL     │  │ SUBCATEGORY │  │   (Stock)   │
    └─────────────┘  └──────┬──────┘  └──────┬──────┘
                            │                │
                            ▼                ▼
                   ┌─────────────┐   ┌─────────────┐
                   │   PRODUCT   │   │  LOCATION   │
                   │  CATEGORY   │   │(Emplacement)│
                   └─────────────┘   └─────────────┘
```

---

## Relations Principales

| Relation | Domaine | Portée | Description |
|----------|---------|--------|-------------|
| `hasAddress` | BusinessEntity | Address | Une entité possède une adresse |
| `worksIn` | Employee | Department | Un employé travaille dans un département |
| `reportsTo` | Employee | Employee | Hiérarchie managériale |
| `belongsToCategory` | ProductSubcategory | ProductCategory | Classification produit |
| `hasComponent` | Product | Product | Nomenclature (BOM) |
| `suppliedBy` | Product | Vendor | Produit fourni par |
| `orderedFrom` | PurchaseOrder | Vendor | Commande passée à |
| `placedBy` | SalesOrder | Customer | Commande passée par |
| `handledBy` | SalesOrder | SalesPerson | Commande gérée par |
| `assignedToTerritory` | SalesPerson | SalesTerritory | Territoire de vente |

---

## Types de Données Standards

| Propriété | Type | Exemple |
|-----------|------|---------|
| Identifiants | `xsd:integer` | 12345 |
| Noms | `xsd:string` | "Mountain Bike" |
| Dates | `xsd:date` | 2024-01-15 |
| Prix/Montants | `xsd:decimal` | 1299.99 |
| Quantités | `xsd:integer` | 100 |
| Indicateurs | `xsd:boolean` | true/false |

---

## Standards Utilisés

Cette ontologie s'appuie sur les standards suivants:

- **OWL** (Web Ontology Language) - Structure de l'ontologie
- **RDFS** - Labels et descriptions
- **Schema.org** - Classes communes (Product, Order, Organization)
- **FOAF** - Informations sur les personnes
- **SKOS** - Concepts et classifications
- **W3C ORG** - Structure organisationnelle

---

## Fichiers du Projet

```
Ontologie+semantique_model/
├── ontology/
│   └── adventureworks.ttl      # Ontologie complète en Turtle
├── semantic_model/
│   └── semantic_model.md       # Ce document
└── diagrams/
    └── domain_diagram.mmd      # Diagramme Mermaid
```
