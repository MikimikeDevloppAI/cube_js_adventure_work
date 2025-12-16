# AdventureWorks Cube.js Semantic Model

A comprehensive semantic layer for the AdventureWorks database using Cube.js.

## Overview

This project provides a complete semantic model that defines:
- **12 Cubes** - Data entities with measures and dimensions
- **5 Views** - Pre-built KPI dashboards combining multiple cubes
- **24+ KPIs** - Business metrics across Sales, Production, Purchasing, Inventory, and HR

## Project Structure

```
cube-adventureworks/
├── cube.js                    # Main configuration
├── .env                       # Environment variables
├── package.json               # Dependencies
├── model/
│   ├── cubes/
│   │   ├── sales_orders.yml       # Sales transactions
│   │   ├── sales_order_details.yml # Order line items
│   │   ├── customers.yml          # Customer master
│   │   ├── products.yml           # Product catalog
│   │   ├── product_categories.yml # Category hierarchy
│   │   ├── territories.yml        # Sales regions
│   │   ├── vendors.yml            # Supplier master
│   │   ├── purchase_orders.yml    # Procurement
│   │   ├── work_orders.yml        # Manufacturing
│   │   ├── inventory.yml          # Stock levels
│   │   ├── locations.yml          # Warehouse locations
│   │   ├── employees.yml          # HR data
│   │   └── departments.yml        # Org structure
│   └── views/
│       ├── sales_analytics.yml      # Sales KPIs
│       ├── production_analytics.yml # Production KPIs
│       ├── purchasing_analytics.yml # Purchasing KPIs
│       ├── inventory_analytics.yml  # Inventory KPIs
│       └── hr_analytics.yml         # HR KPIs
```

## KPI Reference

### Sales KPIs
| Code | Name | Description |
|------|------|-------------|
| S001 | Total Revenue | Sum of all sales revenue |
| S005 | Average Order Value | Average value per order |
| S011 | Total Orders | Count of sales orders |
| S013 | Total Units Sold | Sum of quantities sold |
| S032 | On-Time Delivery Rate | % of orders shipped on time |
| S037 | Late Orders | Count of late deliveries |

### Production KPIs
| Code | Name | Description |
|------|------|-------------|
| P002 | Production Volume | Total units manufactured |
| P004 | Average Cycle Time | Avg production days |
| P009 | Scrap Rate | % of production scrapped |
| P010 | Yield Rate | % of successful production |
| P018 | On-Time Completion | % of work orders on time |

### Purchasing KPIs
| Code | Name | Description |
|------|------|-------------|
| PU001 | Total Purchase Spend | Sum of procurement spend |
| PU004 | Vendor Quality Rate | % passing quality checks |
| PU017 | Rejection Rate | % of items rejected |

### Inventory KPIs
| Code | Name | Description |
|------|------|-------------|
| I001 | Inventory Value | Total stock value at cost |
| I012 | Stockout Count | Products with zero stock |
| I017 | Below Reorder Point | Products needing reorder |

### HR KPIs
| Code | Name | Description |
|------|------|-------------|
| H001 | Total Headcount | Number of employees |
| H013 | Avg Sick Leave Hours | Average sick leave |
| H014 | Avg Vacation Hours | Average vacation hours |

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
cd cube-adventureworks
npm install
```

### Running the Development Server

```bash
npm run dev
```

The Cube.js Playground will be available at http://localhost:4000

### Environment Variables

Configure in `.env`:

```
CUBEJS_DB_TYPE=sqlite
CUBEJS_DB_PATH=../database/adventureworks.db
CUBEJS_API_SECRET=your-secret-key
CUBEJS_DEV_MODE=true
```

## API Access

### REST API
```bash
curl http://localhost:4000/cubejs-api/v1/load \
  -H "Authorization: your-api-token" \
  -G --data-urlencode 'query={"measures":["sales_orders.total_revenue"]}'
```

### SQL API (PostgreSQL Protocol)
Connect any BI tool using PostgreSQL connection:
- Host: localhost
- Port: 15432
- Database: cube
- User: cube
- Password: (from CUBEJS_API_SECRET)

## Example Queries

### Total Revenue by Territory
```json
{
  "measures": ["sales_analytics.s001_total_revenue"],
  "dimensions": ["sales_analytics.territory_name"],
  "order": {"sales_analytics.s001_total_revenue": "desc"}
}
```

### Production Scrap Rate by Product Category
```json
{
  "measures": ["production_analytics.p009_scrap_rate"],
  "dimensions": ["production_analytics.category_name"]
}
```

### Inventory Below Reorder Point
```json
{
  "measures": ["inventory_analytics.i017_below_reorder_count"],
  "dimensions": ["inventory_analytics.product_name", "inventory_analytics.stock_status"],
  "filters": [{
    "member": "inventory_analytics.stock_status",
    "operator": "equals",
    "values": ["Critical", "Low"]
  }]
}
```

## Data Model

### Entity Relationships

```
SalesTerritory
  └─→ Customer
      └─→ SalesOrderHeader
          └─→ SalesOrderDetail
              └─→ Product
                  ├─→ ProductSubcategory
                  │   └─→ ProductCategory
                  ├─→ ProductInventory
                  │   └─→ Location
                  └─→ WorkOrder

Vendor
  └─→ PurchaseOrderHeader
      └─→ PurchaseOrderDetail

Department
  └─→ Employee
```

## License

MIT
