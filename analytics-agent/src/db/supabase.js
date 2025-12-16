/**
 * Supabase Client Module
 * Provides database connection and utility functions
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Initialize Supabase client
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY // Use service key for server-side operations
);

/**
 * Find similar embeddings using vector similarity search
 * @param {number[]} embedding - Query embedding vector
 * @param {string} type - Type filter (cube, measure, dimension, segment, entity)
 * @param {string} category - Category filter (products, vendors, etc.)
 * @param {number} threshold - Minimum similarity threshold (0-1)
 * @param {number} limit - Maximum results to return
 */
async function findSimilarEmbeddings(embedding, type = null, category = null, threshold = 0.7, limit = 5) {
    const { data, error } = await supabase.rpc('match_embeddings', {
        query_embedding: embedding,
        match_type: type,
        match_category: category,
        match_threshold: threshold,
        match_count: limit
    });

    if (error) {
        console.error('Error finding similar embeddings:', error);
        throw error;
    }

    return data;
}

/**
 * Insert embeddings into the database
 * @param {Object[]} embeddings - Array of embedding objects
 */
async function insertEmbeddings(embeddings) {
    const { data, error } = await supabase
        .from('embeddings')
        .insert(embeddings);

    if (error) {
        console.error('Error inserting embeddings:', error);
        throw error;
    }

    return data;
}

/**
 * Clear all embeddings (useful for re-seeding)
 */
async function clearEmbeddings() {
    const { error } = await supabase
        .from('embeddings')
        .delete()
        .neq('id', 0); // Delete all

    if (error) {
        console.error('Error clearing embeddings:', error);
        throw error;
    }
}

/**
 * Get all embeddings of a specific type
 */
async function getEmbeddingsByType(type) {
    const { data, error } = await supabase
        .from('embeddings')
        .select('*')
        .eq('type', type);

    if (error) {
        console.error('Error getting embeddings:', error);
        throw error;
    }

    return data;
}

/**
 * Insert data into a table (for migration)
 */
async function insertData(tableName, data) {
    const { data: result, error } = await supabase
        .from(tableName)
        .insert(data);

    if (error) {
        console.error(`Error inserting into ${tableName}:`, error);
        throw error;
    }

    return result;
}

/**
 * Upsert data into a table (for migration)
 */
async function upsertData(tableName, data, conflictColumn) {
    const { data: result, error } = await supabase
        .from(tableName)
        .upsert(data, { onConflict: conflictColumn });

    if (error) {
        console.error(`Error upserting into ${tableName}:`, error);
        throw error;
    }

    return result;
}

/**
 * Clear a table (for migration reset)
 */
async function clearTable(tableName) {
    const { error } = await supabase
        .from(tableName)
        .delete()
        .neq('id', 0);

    if (error && error.code !== '42P01') { // Ignore "table does not exist" errors
        console.error(`Error clearing ${tableName}:`, error);
    }
}

module.exports = {
    supabase,
    findSimilarEmbeddings,
    insertEmbeddings,
    clearEmbeddings,
    getEmbeddingsByType,
    insertData,
    upsertData,
    clearTable
};
