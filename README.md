# AdventureWorks Ontology & Semantic Model

## Description

Ce projet contient une **ontologie complète** et un **modèle sémantique** pour la base de données AdventureWorks de Microsoft, basés sur les meilleures pratiques d'ontologie (W3C OWL, Schema.org, FOAF, SKOS).

AdventureWorks simule une entreprise fictive de fabrication et vente de vélos : **Adventure Works Cycles**.

---

## Structure du Projet

```
Ontologie+semantique_model/
│
├── README.md                              # Ce fichier
│
├── ontology/
│   ├── adventureworks.ttl                 # Ontologie principale en Turtle (RDF)
│   └── adventureworks_kpi.ttl             # Extension ontologie pour KPIs
│
├── semantic_model/
│   └── semantic_model.md                  # Modèle sémantique avec diagrammes ASCII
│
├── diagrams/
│   ├── domain_diagram.mmd                 # Diagramme des domaines (Mermaid)
│   └── class_hierarchy.mmd                # Hiérarchie des classes (Mermaid)
│
├── documentation/
│   └── classes_reference.md               # Documentation détaillée des classes
│
├── kpis/
│   └── kpi_catalog.md                     # Catalogue complet des 100+ KPIs
│
└── data_exploration/
    ├── import_adventureworks.py           # Script Python d'import et exploration
    └── raw_data/                          # Données générées (CSV)
```

---

## Les 5 Domaines Métier

| Domaine | Description | Classes Principales |
|---------|-------------|---------------------|
| **Person** | Gestion des personnes et adresses | Person, Address, StateProvince |
| **Human Resources** | Gestion des employés | Employee, Department, Shift |
| **Production** | Catalogue et fabrication | Product, ProductCategory, WorkOrder |
| **Purchasing** | Achats fournisseurs | Vendor, PurchaseOrder |
| **Sales** | Ventes clients | Customer, SalesOrder, SalesPerson |

---

## Architecture de l'Ontologie

```
                    ┌─────────────────┐
                    │ BusinessEntity  │  ← Supertype
                    └────────┬────────┘
           ┌─────────────────┼─────────────────┐
           ▼                 ▼                 ▼
      ┌─────────┐       ┌─────────┐       ┌─────────┐
      │ Person  │       │ Vendor  │       │Customer │
      └────┬────┘       └─────────┘       └─────────┘
           ▼
      ┌─────────┐
      │Employee │
      └────┬────┘
           ▼
      ┌─────────┐
      │SalesPers│
      └─────────┘
```

---

## Standards Utilisés

Cette ontologie s'appuie sur les standards sémantiques suivants :

| Standard | Utilisation |
|----------|-------------|
| **OWL** | Structure de l'ontologie |
| **RDFS** | Labels et descriptions multilingues |
| **Schema.org** | Product, Order, Organization, Place |
| **FOAF** | Person |
| **SKOS** | Concepts et classifications |
| **W3C ORG** | Structure organisationnelle |

---

## Contenu des Fichiers

### 1. `ontology/adventureworks.ttl`

Ontologie complète en format **Turtle** contenant :
- 31 classes
- 30+ propriétés d'objet (relations)
- 40+ propriétés de données (attributs)
- Labels en anglais et français
- Alignement avec Schema.org, FOAF, SKOS

### 2. `semantic_model/semantic_model.md`

Modèle sémantique visuel avec :
- Diagrammes ASCII de chaque domaine
- Relations entre les entités
- Types de données standards

### 3. `diagrams/*.mmd`

Diagrammes **Mermaid** pour visualisation :
- Diagramme des domaines avec relations
- Diagramme de classes UML complet

### 4. `documentation/classes_reference.md`

Documentation exhaustive :
- Description de chaque classe
- Attributs avec types et contraintes
- Relations avec cardinalités
- Instances typiques et valeurs

### 5. `kpis/kpi_catalog.md`

Catalogue complet de **100+ KPIs** organisés par domaine :
- KPIs Ventes (Revenue, Orders, Delivery)
- KPIs Production (OEE, Scrap, Yield)
- KPIs Achats (Vendor Performance, Spend)
- KPIs RH (Headcount, Turnover, Productivity)
- KPIs Clients (CLV, Retention, Churn)
- KPIs Inventaire (Turnover, Stockout, Fill Rate)
- KPIs Financiers (Margins, Cash Flow)

### 6. `ontology/adventureworks_kpi.ttl`

Extension de l'ontologie pour les métriques :
- Classes KPI avec formules
- Dimensions d'analyse (Temps, Géographie, Produit)
- Mapping vers les classes de données sources
- Compatible W3C Data Cube Vocabulary

### 7. `data_exploration/import_adventureworks.py`

Script Python pour :
- Import depuis SQL Server ou CSV
- Génération de données d'exemple
- Calcul automatique des KPIs
- Exploration et profiling des données

---

## Utilisation des Diagrammes Mermaid

Les fichiers `.mmd` peuvent être visualisés avec :

1. **VS Code** : Extension "Mermaid Preview"
2. **GitHub** : Rendu automatique dans les fichiers markdown
3. **Mermaid Live Editor** : https://mermaid.live

Pour les intégrer dans un markdown :

```markdown
\`\`\`mermaid
// Copier le contenu du fichier .mmd ici
\`\`\`
```

---

## Requêtes SPARQL Exemples

### Lister tous les produits d'une catégorie

```sparql
PREFIX aw: <http://adventureworks.com/ontology#>

SELECT ?product ?name ?price
WHERE {
  ?product a aw:Product ;
           aw:productName ?name ;
           aw:listPrice ?price ;
           aw:hasSubcategory/aw:belongsToCategory ?category .
  ?category rdfs:label "Bikes"@en .
}
ORDER BY ?price
```

### Trouver les employés d'un département

```sparql
PREFIX aw: <http://adventureworks.com/ontology#>

SELECT ?employee ?firstName ?lastName ?jobTitle
WHERE {
  ?employee a aw:Employee ;
            aw:firstName ?firstName ;
            aw:lastName ?lastName ;
            aw:jobTitle ?jobTitle ;
            aw:worksIn ?dept .
  ?dept rdfs:label "Engineering"@en .
}
```

### Commandes par territoire de vente

```sparql
PREFIX aw: <http://adventureworks.com/ontology#>

SELECT ?territory (SUM(?total) as ?totalSales)
WHERE {
  ?order a aw:SalesOrder ;
         aw:totalDue ?total ;
         aw:handledBy/aw:assignedToTerritory ?territory .
}
GROUP BY ?territory
ORDER BY DESC(?totalSales)
```

---

## Sources et Références

- [AdventureWorks Sample Database - Microsoft Learn](https://learn.microsoft.com/en-us/sql/samples/adventureworks-install-configure)
- [AdventureWorks Database Schema - dbdocs.io](https://dbdocs.io/blog/posts/adventure-works-database-schema/)
- [Dataedo - AdventureWorks Tables](https://dataedo.com/samples/html/AdventureWorks/doc/AdventureWorks_2/tables.html)
- [Ontology Design Best Practices - Enterprise Knowledge](https://enterprise-knowledge.com/ontology-design-best-practices-part/)
- [Semantic Arts - Best Practices](https://www.semanticarts.com/the-data-centric-revolution-best-practices-and-schools-of-ontology-design/)

---

## Licence

Ce projet est fourni à des fins éducatives et de démonstration.
AdventureWorks est un exemple fourni par Microsoft.
