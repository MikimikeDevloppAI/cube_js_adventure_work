/**
 * Seed Embeddings to Supabase
 * Uploads pre-generated embeddings to Supabase pgvector
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { supabase, clearEmbeddings } = require('../src/db/supabase');

const EMBEDDINGS_PATH = path.resolve(__dirname, '../src/embeddings/all-embeddings.json');

/**
 * Upload embeddings to Supabase in batches
 */
async function seedEmbeddings(clearFirst = true) {
    console.log('='.repeat(60));
    console.log('Seeding Embeddings to Supabase');
    console.log('='.repeat(60));

    // Check if embeddings file exists
    if (!fs.existsSync(EMBEDDINGS_PATH)) {
        console.error('\nError: Embeddings file not found at:', EMBEDDINGS_PATH);
        console.log('Please run "npm run generate-embeddings" first');
        process.exit(1);
    }

    // Load embeddings
    console.log('\nLoading embeddings from file...');
    const embeddings = JSON.parse(fs.readFileSync(EMBEDDINGS_PATH, 'utf8'));
    console.log(`  Loaded ${embeddings.length} embeddings`);

    // Clear existing embeddings if requested
    if (clearFirst) {
        console.log('\nClearing existing embeddings...');
        try {
            await clearEmbeddings();
            console.log('  Cleared existing embeddings');
        } catch (error) {
            console.log('  Note: Could not clear embeddings (table might not exist yet)');
        }
    }

    // Upload in batches
    const batchSize = 100;
    console.log(`\nUploading embeddings in batches of ${batchSize}...`);

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < embeddings.length; i += batchSize) {
        const batch = embeddings.slice(i, i + batchSize);

        // Prepare batch for insertion
        const records = batch.map(item => ({
            type: item.type,
            category: item.category || null,
            name: item.name,
            display_name: item.display_name,
            description: item.description || null,
            cube_name: item.cube_name || null,
            metadata: item.metadata || null,
            text_content: item.text_content,
            embedding: item.embedding
        }));

        try {
            const { error } = await supabase
                .from('embeddings')
                .insert(records);

            if (error) {
                console.error(`  Batch ${Math.floor(i / batchSize) + 1} error:`, error.message);
                errorCount += batch.length;
            } else {
                successCount += batch.length;
                console.log(`  Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(embeddings.length / batchSize)}: ${batch.length} records inserted`);
            }
        } catch (error) {
            console.error(`  Batch ${Math.floor(i / batchSize) + 1} exception:`, error.message);
            errorCount += batch.length;
        }
    }

    console.log('\n' + '='.repeat(60));
    console.log('Seeding completed!');
    console.log(`  Success: ${successCount}`);
    console.log(`  Errors: ${errorCount}`);
    console.log('='.repeat(60));

    // Verify count
    const { count, error } = await supabase
        .from('embeddings')
        .select('*', { count: 'exact', head: true });

    if (!error) {
        console.log(`\nVerification: ${count} embeddings in database`);
    }
}

// Run
const args = process.argv.slice(2);
const noClear = args.includes('--no-clear');

seedEmbeddings(!noClear)
    .then(() => process.exit(0))
    .catch(error => {
        console.error('Seeding failed:', error);
        process.exit(1);
    });
