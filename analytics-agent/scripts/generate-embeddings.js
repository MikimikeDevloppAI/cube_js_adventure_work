/**
 * Embedding Generation Script
 * Generates embeddings for schema metadata and entity values
 * Uses OpenAI text-embedding-3-small model
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const OpenAI = require('openai');
const initSqlJs = require('sql.js');
require('dotenv').config();

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

// Paths
const CUBES_PATH = path.resolve(__dirname, '../../cube-adventureworks/model/cubes');
const VIEWS_PATH = path.resolve(__dirname, '../../cube-adventureworks/model/views');
const SQLITE_PATH = path.resolve(__dirname, process.env.SQLITE_DB_PATH || '../../database/adventureworks.db');
const OUTPUT_PATH = path.resolve(__dirname, '../src/embeddings');

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_PATH)) {
    fs.mkdirSync(OUTPUT_PATH, { recursive: true });
}

/**
 * Generate embedding for text using OpenAI
 */
async function generateEmbedding(text) {
    const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: text,
        encoding_format: 'float'
    });
    return response.data[0].embedding;
}

/**
 * Generate embeddings in batches
 */
async function generateEmbeddingsBatch(texts, batchSize = 100) {
    const embeddings = [];

    for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);
        console.log(`  Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(texts.length / batchSize)}...`);

        const response = await openai.embeddings.create({
            model: 'text-embedding-3-small',
            input: batch,
            encoding_format: 'float'
        });

        embeddings.push(...response.data.map(d => d.embedding));

        // Rate limiting
        if (i + batchSize < texts.length) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }

    return embeddings;
}

/**
 * Parse all Cube.js YAML files and extract schema metadata
 */
function parseSchemaFiles() {
    const items = [];

    // Parse cubes
    console.log('\nParsing cube files...');
    const cubeFiles = fs.readdirSync(CUBES_PATH).filter(f => f.endsWith('.yml'));

    for (const file of cubeFiles) {
        const content = fs.readFileSync(path.join(CUBES_PATH, file), 'utf8');
        const parsed = yaml.load(content);

        if (!parsed.cubes) continue;

        for (const cube of parsed.cubes) {
            // Cube itself
            items.push({
                type: 'cube',
                name: cube.name,
                display_name: cube.title || cube.name,
                description: cube.description || '',
                cube_name: cube.name,
                text: `${cube.title || cube.name}: ${cube.description || 'Data cube for analytics'}`
            });

            // Measures
            if (cube.measures) {
                for (const measure of cube.measures) {
                    items.push({
                        type: 'measure',
                        name: measure.name,
                        display_name: measure.title || measure.name,
                        description: measure.description || '',
                        cube_name: cube.name,
                        metadata: { type: measure.type, sql: measure.sql },
                        text: `${cube.title || cube.name} - ${measure.title || measure.name}: ${measure.description || `${measure.type} metric`}`
                    });
                }
            }

            // Dimensions
            if (cube.dimensions) {
                for (const dimension of cube.dimensions) {
                    items.push({
                        type: 'dimension',
                        name: dimension.name,
                        display_name: dimension.title || dimension.name,
                        description: dimension.description || '',
                        cube_name: cube.name,
                        metadata: { type: dimension.type, sql: dimension.sql, primary_key: dimension.primary_key },
                        text: `${cube.title || cube.name} - ${dimension.title || dimension.name}: ${dimension.description || dimension.type + ' dimension for grouping'}`
                    });
                }
            }

            // Segments
            if (cube.segments) {
                for (const segment of cube.segments) {
                    items.push({
                        type: 'segment',
                        name: segment.name,
                        display_name: segment.name.replace(/_/g, ' '),
                        description: segment.description || '',
                        cube_name: cube.name,
                        metadata: { sql: segment.sql },
                        text: `${cube.title || cube.name} segment - ${segment.name}: ${segment.description || 'Filter segment'}`
                    });
                }
            }
        }
    }

    // Parse views
    console.log('Parsing view files...');
    if (fs.existsSync(VIEWS_PATH)) {
        const viewFiles = fs.readdirSync(VIEWS_PATH).filter(f => f.endsWith('.yml'));

        for (const file of viewFiles) {
            const content = fs.readFileSync(path.join(VIEWS_PATH, file), 'utf8');
            const parsed = yaml.load(content);

            if (!parsed.views) continue;

            for (const view of parsed.views) {
                items.push({
                    type: 'view',
                    name: view.name,
                    display_name: view.title || view.name,
                    description: view.description || '',
                    cube_name: null,
                    text: `Analytics View - ${view.title || view.name}: ${view.description || 'Combined analytics view'}`
                });
            }
        }
    }

    console.log(`  Found ${items.length} schema items`);
    return items;
}

/**
 * Extract entity values from SQLite database using sql.js
 */
async function extractEntities() {
    const entities = [];

    console.log('\nExtracting entities from database...');

    let db;
    try {
        const SQL = await initSqlJs();
        const fileBuffer = fs.readFileSync(SQLITE_PATH);
        db = new SQL.Database(fileBuffer);
    } catch (error) {
        console.error('  Could not open SQLite database:', error.message);
        return entities;
    }

    // Helper function to run query
    function runQuery(sql) {
        try {
            const result = db.exec(sql);
            if (result.length === 0) return [];

            const columns = result[0].columns;
            const values = result[0].values;

            return values.map(row => {
                const obj = {};
                columns.forEach((col, idx) => {
                    obj[col] = row[idx];
                });
                return obj;
            });
        } catch (e) {
            return [];
        }
    }

    // Products
    const products = runQuery('SELECT ProductID, Name, ProductNumber FROM Product');
    for (const p of products) {
        entities.push({
            type: 'entity',
            category: 'products',
            name: p.Name,
            display_name: p.Name,
            metadata: { id: p.ProductID, product_number: p.ProductNumber },
            text: `Product: ${p.Name} (${p.ProductNumber || 'no SKU'})`
        });
    }
    console.log(`  Products: ${products.length}`);

    // Product Categories
    const categories = runQuery('SELECT ProductCategoryID, Name FROM ProductCategory');
    for (const c of categories) {
        entities.push({
            type: 'entity',
            category: 'categories',
            name: c.Name,
            display_name: c.Name,
            metadata: { id: c.ProductCategoryID },
            text: `Product Category: ${c.Name}`
        });
    }
    console.log(`  Categories: ${categories.length}`);

    // Product Subcategories
    const subcategories = runQuery('SELECT ProductSubcategoryID, Name FROM ProductSubcategory');
    for (const s of subcategories) {
        entities.push({
            type: 'entity',
            category: 'subcategories',
            name: s.Name,
            display_name: s.Name,
            metadata: { id: s.ProductSubcategoryID },
            text: `Product Subcategory: ${s.Name}`
        });
    }
    console.log(`  Subcategories: ${subcategories.length}`);

    // Vendors
    const vendors = runQuery('SELECT BusinessEntityID, Name, AccountNumber FROM Vendor');
    for (const v of vendors) {
        entities.push({
            type: 'entity',
            category: 'vendors',
            name: v.Name,
            display_name: v.Name,
            metadata: { id: v.BusinessEntityID, account: v.AccountNumber },
            text: `Vendor: ${v.Name} (${v.AccountNumber || 'no account'})`
        });
    }
    console.log(`  Vendors: ${vendors.length}`);

    // Territories
    const territories = runQuery('SELECT TerritoryID, Name, "Group" as TerritoryGroup, CountryRegionCode FROM SalesTerritory');
    for (const t of territories) {
        entities.push({
            type: 'entity',
            category: 'territories',
            name: t.Name,
            display_name: t.Name,
            metadata: { id: t.TerritoryID, group: t.TerritoryGroup, country: t.CountryRegionCode },
            text: `Sales Territory: ${t.Name} (${t.TerritoryGroup || ''} - ${t.CountryRegionCode || ''})`
        });
    }
    console.log(`  Territories: ${territories.length}`);

    // Departments
    const departments = runQuery('SELECT DepartmentID, Name, GroupName FROM Department');
    for (const d of departments) {
        entities.push({
            type: 'entity',
            category: 'departments',
            name: d.Name,
            display_name: d.Name,
            metadata: { id: d.DepartmentID, group: d.GroupName },
            text: `Department: ${d.Name} (${d.GroupName || ''})`
        });
    }
    console.log(`  Departments: ${departments.length}`);

    // Locations
    const locations = runQuery('SELECT LocationID, Name FROM Location');
    for (const l of locations) {
        entities.push({
            type: 'entity',
            category: 'locations',
            name: l.Name,
            display_name: l.Name,
            metadata: { id: l.LocationID },
            text: `Warehouse Location: ${l.Name}`
        });
    }
    console.log(`  Locations: ${locations.length}`);

    db.close();

    console.log(`  Total entities: ${entities.length}`);
    return entities;
}

/**
 * Main function to generate all embeddings
 */
async function main() {
    console.log('='.repeat(60));
    console.log('Embedding Generation Script');
    console.log('='.repeat(60));

    // Check for API key
    if (!process.env.OPENAI_API_KEY) {
        console.error('\nError: OPENAI_API_KEY not set in environment');
        console.log('Please set your OpenAI API key in .env file');
        process.exit(1);
    }

    // 1. Parse schema
    const schemaItems = parseSchemaFiles();

    // 2. Extract entities
    const entityItems = await extractEntities();

    // 3. Combine all items
    const allItems = [...schemaItems, ...entityItems];
    console.log(`\nTotal items to embed: ${allItems.length}`);

    // 4. Generate embeddings
    console.log('\nGenerating embeddings with OpenAI...');
    const texts = allItems.map(item => item.text);

    try {
        const embeddings = await generateEmbeddingsBatch(texts);

        // 5. Attach embeddings to items
        for (let i = 0; i < allItems.length; i++) {
            allItems[i].embedding = embeddings[i];
            allItems[i].text_content = allItems[i].text;
            delete allItems[i].text; // Clean up
        }

        // 6. Save schema embeddings
        const schemaWithEmbeddings = allItems.filter(i => i.type !== 'entity');
        fs.writeFileSync(
            path.join(OUTPUT_PATH, 'schema.json'),
            JSON.stringify(schemaWithEmbeddings, null, 2)
        );
        console.log(`\nSaved ${schemaWithEmbeddings.length} schema embeddings to schema.json`);

        // 7. Save entity embeddings
        const entitiesWithEmbeddings = allItems.filter(i => i.type === 'entity');
        fs.writeFileSync(
            path.join(OUTPUT_PATH, 'entities.json'),
            JSON.stringify(entitiesWithEmbeddings, null, 2)
        );
        console.log(`Saved ${entitiesWithEmbeddings.length} entity embeddings to entities.json`);

        // 8. Save combined file for seeding
        fs.writeFileSync(
            path.join(OUTPUT_PATH, 'all-embeddings.json'),
            JSON.stringify(allItems, null, 2)
        );
        console.log(`Saved all ${allItems.length} embeddings to all-embeddings.json`);

        console.log('\n' + '='.repeat(60));
        console.log('Embedding generation completed!');
        console.log('='.repeat(60));
        console.log('\nNext step: Run "npm run seed" to upload embeddings to Supabase');

    } catch (error) {
        console.error('\nError generating embeddings:', error.message);
        process.exit(1);
    }
}

// Run
main().catch(console.error);
