/**
 * Entity Resolver - Vector search for fuzzy entity name resolution
 *
 * Uses pgvector in Supabase to find similar entity names when users
 * mention products, vendors, customers, etc. by approximate names.
 */

const { createClient } = require('@supabase/supabase-js');
const OpenAI = require('openai');

class EntityResolver {
    constructor(config = {}) {
        // Initialize Supabase client
        this.supabase = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY
        );

        // Initialize OpenAI for embeddings
        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });

        this.embeddingModel = 'text-embedding-3-small';
        this.defaultThreshold = config.threshold || 0.7;
        this.defaultLimit = config.limit || 5;

        // Simple LRU cache for embeddings
        this.cache = new Map();
        this.cacheMaxSize = config.cacheSize || 500;

        // Category mappings
        this.categoryMappings = {
            'product': 'products',
            'products': 'products',
            'item': 'products',
            'vendor': 'vendors',
            'vendors': 'vendors',
            'supplier': 'vendors',
            'suppliers': 'vendors',
            'customer': 'customers',
            'customers': 'customers',
            'client': 'customers',
            'territory': 'territories',
            'territories': 'territories',
            'region': 'territories',
            'category': 'categories',
            'categories': 'categories',
            'department': 'departments',
            'departments': 'departments',
            'employee': 'employees',
            'employees': 'employees',
            'worker': 'employees'
        };
    }

    /**
     * Pre-resolve entities from raw question text BEFORE parsing
     * This allows the parser to receive entity hints for better accuracy
     */
    async preResolveFromText(questionText) {
        const potentialEntities = this.extractPotentialEntities(questionText);
        const preResolved = [];

        for (const potential of potentialEntities) {
            try {
                const match = await this.resolveEntity({
                    value: potential.text,
                    type: potential.inferredType
                });

                if (match && match.confidence > 0.75) {
                    preResolved.push({
                        ...match,
                        originalText: potential.text,
                        startIndex: potential.startIndex,
                        endIndex: potential.endIndex
                    });
                }
            } catch (error) {
                console.log(`    Entity pre-resolve error for "${potential.text}":`, error.message);
            }
        }

        return preResolved;
    }

    /**
     * Extract potential entity mentions from question text using patterns
     */
    extractPotentialEntities(text) {
        const entities = [];
        const seen = new Set();

        // Pattern 1: Quoted strings (highest confidence)
        const quotedRegex = /"([^"]+)"|'([^']+)'/g;
        let match;
        while ((match = quotedRegex.exec(text)) !== null) {
            const value = match[1] || match[2];
            if (!seen.has(value.toLowerCase())) {
                entities.push({
                    text: value,
                    inferredType: 'unknown',
                    startIndex: match.index,
                    endIndex: match.index + match[0].length,
                    confidence: 0.9
                });
                seen.add(value.toLowerCase());
            }
        }

        // Pattern 2: Product-like patterns (contains product keywords)
        const productPatterns = [
            /\b([A-Z][a-zA-Z0-9-]+(?:\s+[A-Z][a-zA-Z0-9-]+)*\s*(?:Bike|Frame|Wheel|Tire|Pedal|Handlebar|Seat|Chain|Gear|Component)s?)\b/gi,
            /\b((?:Road|Mountain|Touring|Racing)\s+[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)\b/g,
            /\b(HL|ML|LL)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)/g
        ];

        for (const pattern of productPatterns) {
            while ((match = pattern.exec(text)) !== null) {
                const value = match[0].trim();
                if (!seen.has(value.toLowerCase()) && value.length > 3) {
                    entities.push({
                        text: value,
                        inferredType: 'product',
                        startIndex: match.index,
                        endIndex: match.index + match[0].length,
                        confidence: 0.7
                    });
                    seen.add(value.toLowerCase());
                }
            }
        }

        // Pattern 3: Company-like patterns (ends with Inc, Corp, Ltd, etc.)
        const companyRegex = /\b([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*\s*(?:Inc|Corp|Ltd|LLC|Co|Company|Industries|Manufacturing)\.?)\b/gi;
        while ((match = companyRegex.exec(text)) !== null) {
            const value = match[0].trim();
            if (!seen.has(value.toLowerCase())) {
                entities.push({
                    text: value,
                    inferredType: 'vendor',
                    startIndex: match.index,
                    endIndex: match.index + match[0].length,
                    confidence: 0.8
                });
                seen.add(value.toLowerCase());
            }
        }

        // Pattern 4: Multi-word capitalized phrases (potential entity names)
        const capitalizedRegex = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g;
        while ((match = capitalizedRegex.exec(text)) !== null) {
            const value = match[0].trim();
            // Skip common phrases that aren't entities
            const skipPhrases = ['Show Me', 'Tell Me', 'Give Me', 'How Many', 'What Is', 'Revenue By', 'Sales By'];
            if (!seen.has(value.toLowerCase()) && !skipPhrases.includes(value)) {
                entities.push({
                    text: value,
                    inferredType: 'unknown',
                    startIndex: match.index,
                    endIndex: match.index + match[0].length,
                    confidence: 0.5
                });
                seen.add(value.toLowerCase());
            }
        }

        // Sort by confidence (highest first)
        return entities.sort((a, b) => b.confidence - a.confidence);
    }

    /**
     * Resolve a single entity using vector similarity search
     */
    async resolveEntity(entity) {
        const { value, type } = entity;

        // Check cache first
        const cacheKey = `${type || 'any'}:${value.toLowerCase()}`;
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        // Generate embedding for the search term
        const embedding = await this.generateEmbedding(value);

        // Map type to category
        const category = this.categoryMappings[type?.toLowerCase()] || null;

        // Search using vector similarity
        const matches = await this.vectorSearch(embedding, category);

        if (matches.length === 0) {
            return null;
        }

        // Build result
        const best = matches[0];
        const result = {
            original: value,
            resolved: best.name,
            displayName: best.display_name || best.name,
            category: best.category,
            confidence: best.similarity,
            metadata: best.metadata,
            alternatives: matches.slice(1, 4).map(m => ({
                name: m.name,
                displayName: m.display_name,
                similarity: m.similarity
            }))
        };

        // Cache the result
        this.addToCache(cacheKey, result);

        return result;
    }

    /**
     * Resolve multiple entities from a parsed intent
     */
    async resolveEntities(parsedIntent) {
        const entities = parsedIntent.entities || [];
        const resolved = [];
        const unresolved = [];

        for (const entity of entities) {
            const match = await this.resolveEntity(entity);
            if (match && match.confidence > this.defaultThreshold) {
                resolved.push(match);
            } else {
                unresolved.push(entity);
            }
        }

        return { resolved, unresolved };
    }

    /**
     * Generate embedding using OpenAI
     */
    async generateEmbedding(text) {
        // Check embedding cache
        const cacheKey = `emb:${text.toLowerCase()}`;
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const response = await this.openai.embeddings.create({
                model: this.embeddingModel,
                input: text
            });

            const embedding = response.data[0].embedding;
            this.addToCache(cacheKey, embedding);
            return embedding;
        } catch (error) {
            console.error('Embedding generation error:', error.message);
            throw new Error(`Failed to generate embedding: ${error.message}`);
        }
    }

    /**
     * Vector similarity search in Supabase
     */
    async vectorSearch(embedding, category = null, limit = null) {
        try {
            const { data, error } = await this.supabase.rpc('match_embeddings', {
                query_embedding: embedding,
                match_type: 'entity',
                match_category: category,
                match_threshold: this.defaultThreshold,
                match_count: limit || this.defaultLimit
            });

            if (error) {
                console.error('Vector search error:', error);
                return [];
            }

            return data || [];
        } catch (error) {
            console.error('Vector search exception:', error.message);
            return [];
        }
    }

    /**
     * Search with fallback - try exact match first, then fuzzy
     */
    async searchWithFallback(term, category = null) {
        // First try exact/prefix match in database
        const exactMatch = await this.exactSearch(term, category);
        if (exactMatch && exactMatch.length > 0) {
            return {
                type: 'exact',
                results: exactMatch
            };
        }

        // Fall back to vector search
        const embedding = await this.generateEmbedding(term);
        const vectorResults = await this.vectorSearch(embedding, category);

        return {
            type: 'vector',
            results: vectorResults
        };
    }

    /**
     * Exact/prefix search in database
     */
    async exactSearch(term, category = null) {
        try {
            let query = this.supabase
                .from('embeddings')
                .select('name, display_name, category, metadata')
                .eq('type', 'entity')
                .ilike('name', `%${term}%`)
                .limit(5);

            if (category) {
                query = query.eq('category', category);
            }

            const { data, error } = await query;

            if (error) {
                console.error('Exact search error:', error);
                return [];
            }

            return (data || []).map(row => ({
                ...row,
                similarity: 1.0 // Exact matches get max similarity
            }));
        } catch (error) {
            console.error('Exact search exception:', error.message);
            return [];
        }
    }

    /**
     * Add item to LRU cache
     */
    addToCache(key, value) {
        if (this.cache.size >= this.cacheMaxSize) {
            // Remove oldest entry
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
        this.cache.set(key, value);
    }

    /**
     * Clear the cache
     */
    clearCache() {
        this.cache.clear();
    }

    /**
     * Get filter dimension for a resolved entity category
     */
    getFilterDimension(category) {
        const dimensionMap = {
            'products': 'sales_analytics.products_name',
            'vendors': 'purchasing_analytics.vendors_name',
            'customers': 'sales_analytics.customers_customer_id',
            'territories': 'sales_analytics.territories_name',
            'categories': 'sales_analytics.categories_name',
            'subcategories': 'sales_analytics.subcategories_name',
            'departments': 'hr_analytics.departments_name',
            'employees': 'hr_analytics.employees_employee_id'
        };
        return dimensionMap[category] || null;
    }

    /**
     * Convert resolved entities to Cube.js filters
     */
    entitiesToFilters(resolvedEntities) {
        const filters = [];

        for (const entity of resolvedEntities) {
            const dimension = this.getFilterDimension(entity.category);
            if (dimension) {
                filters.push({
                    member: dimension,
                    operator: 'equals',
                    values: [entity.resolved],
                    _entityResolution: {
                        original: entity.original,
                        confidence: entity.confidence,
                        alternatives: entity.alternatives
                    }
                });
            }
        }

        return filters;
    }
}

// Singleton instance
let instance = null;

function getEntityResolver(config = {}) {
    if (!instance) {
        instance = new EntityResolver(config);
    }
    return instance;
}

module.exports = {
    EntityResolver,
    getEntityResolver
};
