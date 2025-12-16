-- AdventureWorks PostgreSQL Schema for Supabase
-- Run this in Supabase SQL Editor
-- Using lowercase identifiers (PostgreSQL convention)

-- Enable pgvector extension for embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================
-- DROP EXISTING TABLES (in reverse dependency order)
-- ============================================

DROP TABLE IF EXISTS embeddings CASCADE;
DROP TABLE IF EXISTS employee CASCADE;
DROP TABLE IF EXISTS department CASCADE;
DROP TABLE IF EXISTS purchaseorderdetail CASCADE;
DROP TABLE IF EXISTS purchaseorderheader CASCADE;
DROP TABLE IF EXISTS vendor CASCADE;
DROP TABLE IF EXISTS workorder CASCADE;
DROP TABLE IF EXISTS productinventory CASCADE;
DROP TABLE IF EXISTS location CASCADE;
DROP TABLE IF EXISTS salesorderdetail CASCADE;
DROP TABLE IF EXISTS salesorderheader CASCADE;
DROP TABLE IF EXISTS customer CASCADE;
DROP TABLE IF EXISTS salesperson CASCADE;
DROP TABLE IF EXISTS product CASCADE;
DROP TABLE IF EXISTS productsubcategory CASCADE;
DROP TABLE IF EXISTS productcategory CASCADE;
DROP TABLE IF EXISTS salesterritory CASCADE;

-- Also drop old PascalCase tables if they exist
DROP TABLE IF EXISTS "Employee" CASCADE;
DROP TABLE IF EXISTS "Department" CASCADE;
DROP TABLE IF EXISTS "PurchaseOrderDetail" CASCADE;
DROP TABLE IF EXISTS "PurchaseOrderHeader" CASCADE;
DROP TABLE IF EXISTS "Vendor" CASCADE;
DROP TABLE IF EXISTS "WorkOrder" CASCADE;
DROP TABLE IF EXISTS "ProductInventory" CASCADE;
DROP TABLE IF EXISTS "Location" CASCADE;
DROP TABLE IF EXISTS "SalesOrderDetail" CASCADE;
DROP TABLE IF EXISTS "SalesOrderHeader" CASCADE;
DROP TABLE IF EXISTS "Customer" CASCADE;
DROP TABLE IF EXISTS "SalesPerson" CASCADE;
DROP TABLE IF EXISTS "Product" CASCADE;
DROP TABLE IF EXISTS "ProductSubcategory" CASCADE;
DROP TABLE IF EXISTS "ProductCategory" CASCADE;
DROP TABLE IF EXISTS "SalesTerritory" CASCADE;

-- ============================================
-- SALES TABLES
-- ============================================

-- Sales Territory
CREATE TABLE salesterritory (
    territoryid SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    countryregioncode TEXT,
    "group" TEXT
);

-- Sales Person
CREATE TABLE salesperson (
    businessentityid INTEGER PRIMARY KEY,
    territoryid INTEGER REFERENCES salesterritory(territoryid),
    salesquota DECIMAL,
    bonus DECIMAL,
    commissionpct DECIMAL,
    salesytd DECIMAL,
    saleslastyear DECIMAL
);

-- Customer
CREATE TABLE customer (
    customerid SERIAL PRIMARY KEY,
    territoryid INTEGER REFERENCES salesterritory(territoryid),
    accountnumber TEXT,
    customertype TEXT
);

-- Sales Order Header
CREATE TABLE salesorderheader (
    salesorderid SERIAL PRIMARY KEY,
    orderdate DATE,
    duedate DATE,
    shipdate DATE,
    status INTEGER,
    onlineorderflag INTEGER,
    customerid INTEGER REFERENCES customer(customerid),
    salespersonid INTEGER REFERENCES salesperson(businessentityid),
    territoryid INTEGER REFERENCES salesterritory(territoryid),
    subtotal DECIMAL,
    taxamt DECIMAL,
    freight DECIMAL,
    totaldue DECIMAL
);

-- ============================================
-- PRODUCTION TABLES
-- ============================================

-- Product Category
CREATE TABLE productcategory (
    productcategoryid SERIAL PRIMARY KEY,
    name TEXT NOT NULL
);

-- Product Subcategory
CREATE TABLE productsubcategory (
    productsubcategoryid SERIAL PRIMARY KEY,
    productcategoryid INTEGER REFERENCES productcategory(productcategoryid),
    name TEXT NOT NULL
);

-- Product
CREATE TABLE product (
    productid SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    productnumber TEXT,
    productsubcategoryid INTEGER REFERENCES productsubcategory(productsubcategoryid),
    listprice DECIMAL,
    standardcost DECIMAL,
    safetystocklevel INTEGER,
    reorderpoint INTEGER,
    color TEXT,
    size TEXT,
    weight DECIMAL
);

-- Sales Order Detail
CREATE TABLE salesorderdetail (
    salesorderid INTEGER REFERENCES salesorderheader(salesorderid),
    salesorderdetailid INTEGER,
    productid INTEGER REFERENCES product(productid),
    orderqty INTEGER,
    unitprice DECIMAL,
    unitpricediscount DECIMAL,
    linetotal DECIMAL,
    PRIMARY KEY (salesorderid, salesorderdetailid)
);

-- Location
CREATE TABLE location (
    locationid SERIAL PRIMARY KEY,
    name TEXT NOT NULL
);

-- Product Inventory
CREATE TABLE productinventory (
    productid INTEGER REFERENCES product(productid),
    locationid INTEGER REFERENCES location(locationid),
    shelf TEXT,
    bin INTEGER,
    quantity INTEGER,
    PRIMARY KEY (productid, locationid)
);

-- Work Order
CREATE TABLE workorder (
    workorderid SERIAL PRIMARY KEY,
    productid INTEGER REFERENCES product(productid),
    orderqty INTEGER,
    stockedqty INTEGER,
    scrappedqty INTEGER,
    startdate DATE,
    enddate DATE,
    duedate DATE,
    scrapreasonid INTEGER
);

-- ============================================
-- PURCHASING TABLES
-- ============================================

-- Vendor
CREATE TABLE vendor (
    businessentityid SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    accountnumber TEXT,
    creditrating INTEGER,
    activeflag INTEGER,
    preferredvendorstatus INTEGER DEFAULT 0
);

-- Purchase Order Header
CREATE TABLE purchaseorderheader (
    purchaseorderid SERIAL PRIMARY KEY,
    vendorid INTEGER REFERENCES vendor(businessentityid),
    orderdate DATE,
    shipdate DATE,
    status INTEGER,
    subtotal DECIMAL,
    taxamt DECIMAL,
    freight DECIMAL,
    totaldue DECIMAL
);

-- Purchase Order Detail
CREATE TABLE purchaseorderdetail (
    purchaseorderid INTEGER REFERENCES purchaseorderheader(purchaseorderid),
    purchaseorderdetailid INTEGER,
    productid INTEGER REFERENCES product(productid),
    orderqty INTEGER,
    unitprice DECIMAL,
    linetotal DECIMAL,
    receivedqty DECIMAL,
    rejectedqty DECIMAL,
    duedate DATE,
    PRIMARY KEY (purchaseorderid, purchaseorderdetailid)
);

-- ============================================
-- HUMAN RESOURCES TABLES
-- ============================================

-- Department
CREATE TABLE department (
    departmentid SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    groupname TEXT
);

-- Employee
CREATE TABLE employee (
    businessentityid SERIAL PRIMARY KEY,
    jobtitle TEXT,
    birthdate DATE,
    hiredate DATE,
    gender TEXT,
    vacationhours INTEGER,
    sickleavehours INTEGER,
    departmentid INTEGER REFERENCES department(departmentid)
);

-- ============================================
-- EMBEDDINGS TABLE FOR SEMANTIC SEARCH
-- ============================================

CREATE TABLE embeddings (
    id SERIAL PRIMARY KEY,
    type TEXT NOT NULL,           -- 'cube', 'measure', 'dimension', 'segment', 'entity'
    category TEXT,                -- 'products', 'vendors', 'customers', etc.
    name TEXT NOT NULL,           -- Cube/measure/entity name
    display_name TEXT,            -- Human-readable title
    description TEXT,             -- Description for context
    cube_name TEXT,               -- Parent cube (for measures/dimensions)
    metadata JSONB,               -- Additional attributes (id, sql, etc.)
    text_content TEXT,            -- Original text that was embedded
    embedding vector(1536),       -- OpenAI text-embedding-3-small dimension
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

-- Sales indexes
CREATE INDEX idx_soh_orderdate ON salesorderheader(orderdate);
CREATE INDEX idx_soh_customerid ON salesorderheader(customerid);
CREATE INDEX idx_soh_territoryid ON salesorderheader(territoryid);
CREATE INDEX idx_sod_productid ON salesorderdetail(productid);

-- Production indexes
CREATE INDEX idx_wo_startdate ON workorder(startdate);
CREATE INDEX idx_wo_productid ON workorder(productid);
CREATE INDEX idx_pi_productid ON productinventory(productid);

-- Purchasing indexes
CREATE INDEX idx_poh_orderdate ON purchaseorderheader(orderdate);
CREATE INDEX idx_poh_vendorid ON purchaseorderheader(vendorid);
CREATE INDEX idx_pod_productid ON purchaseorderdetail(productid);

-- Embeddings indexes for fast similarity search
CREATE INDEX idx_embeddings_type ON embeddings(type);
CREATE INDEX idx_embeddings_category ON embeddings(category);
CREATE INDEX idx_embeddings_cube ON embeddings(cube_name);

-- Vector similarity search index (using HNSW for better performance)
CREATE INDEX idx_embeddings_vector ON embeddings
USING hnsw (embedding vector_cosine_ops);

-- ============================================
-- FUNCTION FOR SIMILARITY SEARCH
-- ============================================

CREATE OR REPLACE FUNCTION match_embeddings(
    query_embedding vector(1536),
    match_type TEXT DEFAULT NULL,
    match_category TEXT DEFAULT NULL,
    match_threshold FLOAT DEFAULT 0.7,
    match_count INT DEFAULT 5
)
RETURNS TABLE (
    id INT,
    type TEXT,
    category TEXT,
    name TEXT,
    display_name TEXT,
    description TEXT,
    cube_name TEXT,
    metadata JSONB,
    similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        e.id,
        e.type,
        e.category,
        e.name,
        e.display_name,
        e.description,
        e.cube_name,
        e.metadata,
        1 - (e.embedding <=> query_embedding) AS similarity
    FROM embeddings e
    WHERE
        (match_type IS NULL OR e.type = match_type)
        AND (match_category IS NULL OR e.category = match_category)
        AND 1 - (e.embedding <=> query_embedding) > match_threshold
    ORDER BY e.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;
