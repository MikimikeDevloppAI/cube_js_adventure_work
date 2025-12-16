/**
 * Dynamic Schema Loader Module
 * Loads Cube.js schema from /meta endpoint and builds a navigable map
 *
 * IMPORTANT: Views (like sales_analytics) are pre-joined combinations of cubes.
 * When querying, we should prefer views because they have proper join paths.
 * Base cubes may not join directly with each other.
 */

require('dotenv').config();

const CUBEJS_API_URL = process.env.CUBEJS_API_URL || 'http://localhost:4000';

// Views are the recommended way to query - they have proper joins
const VIEW_NAMES = ['sales_analytics', 'production_analytics', 'purchasing_analytics', 'hr_analytics', 'inventory_analytics'];
const VIEW_BOOST = 1.8; // Strongly prefer views over base cubes

// Cache for loaded schema
let schemaCache = null;
let schemaCacheTime = null;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Load schema from Cube.js meta endpoint
 */
async function loadSchema() {
    // Check cache
    if (schemaCache && schemaCacheTime && (Date.now() - schemaCacheTime < CACHE_TTL_MS)) {
        return schemaCache;
    }

    try {
        const response = await fetch(`${CUBEJS_API_URL}/cubejs-api/v1/meta`, {
            headers: {
                'Authorization': process.env.CUBEJS_API_SECRET || ''
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to load schema: ${response.status}`);
        }

        const data = await response.json();
        schemaCache = buildSchemaMap(data);
        schemaCacheTime = Date.now();

        console.log(`  Loaded schema: ${schemaCache.cubes.length} cubes, ${schemaCache.allMeasures.length} measures, ${schemaCache.allDimensions.length} dimensions`);

        return schemaCache;
    } catch (error) {
        console.error('Error loading schema:', error.message);
        throw error;
    }
}

/**
 * Build a navigable schema map from Cube.js metadata
 */
function buildSchemaMap(metadata) {
    const cubes = metadata.cubes || [];

    // Build lookup maps
    const cubesByName = {};
    const measuresByName = {};
    const dimensionsByName = {};
    const segmentsByName = {};

    // Also build search indexes by various terms
    const measureSearchIndex = [];  // [{term, fullName, cube, ...}]
    const dimensionSearchIndex = [];
    const segmentSearchIndex = [];

    // Connected components (which cubes can be joined)
    const connectedComponents = {};

    for (const cube of cubes) {
        cubesByName[cube.name] = cube;

        // Check if this is a view (pre-joined cube)
        const isView = VIEW_NAMES.includes(cube.name);

        // Track connected component
        if (cube.connectedComponent !== undefined) {
            if (!connectedComponents[cube.connectedComponent]) {
                connectedComponents[cube.connectedComponent] = [];
            }
            connectedComponents[cube.connectedComponent].push(cube.name);
        }

        // Index measures
        for (const measure of (cube.measures || [])) {
            measuresByName[measure.name] = measure;

            // Add to search index with various terms
            const searchTerms = extractSearchTerms(measure, cube);
            measureSearchIndex.push({
                fullName: measure.name,
                cube: cube.name,
                cubeTitle: cube.title,
                name: measure.name.split('.')[1],
                title: measure.title,
                shortTitle: measure.shortTitle,
                description: measure.description,
                type: measure.type,
                aggType: measure.aggType,
                searchTerms,
                connectedComponent: cube.connectedComponent,
                isView  // Mark if from a view
            });
        }

        // Index dimensions
        for (const dimension of (cube.dimensions || [])) {
            dimensionsByName[dimension.name] = dimension;

            // Skip hidden dimensions (like IDs)
            if (!dimension.isVisible && dimension.primaryKey) continue;

            const searchTerms = extractSearchTerms(dimension, cube);
            dimensionSearchIndex.push({
                fullName: dimension.name,
                cube: cube.name,
                cubeTitle: cube.title,
                name: dimension.name.split('.')[1],
                title: dimension.title,
                shortTitle: dimension.shortTitle,
                description: dimension.description,
                type: dimension.type,
                primaryKey: dimension.primaryKey,
                searchTerms,
                connectedComponent: cube.connectedComponent,
                isView  // Mark if from a view
            });
        }

        // Index segments
        for (const segment of (cube.segments || [])) {
            segmentsByName[segment.name] = segment;

            const searchTerms = extractSearchTerms(segment, cube);
            segmentSearchIndex.push({
                fullName: segment.name,
                cube: cube.name,
                cubeTitle: cube.title,
                name: segment.name.split('.')[1],
                title: segment.title,
                shortTitle: segment.shortTitle,
                description: segment.description,
                searchTerms,
                connectedComponent: cube.connectedComponent,
                isView  // Mark if from a view
            });
        }
    }

    return {
        cubes,
        cubesByName,
        measuresByName,
        dimensionsByName,
        segmentsByName,
        measureSearchIndex,
        dimensionSearchIndex,
        segmentSearchIndex,
        connectedComponents,
        allMeasures: measureSearchIndex,
        allDimensions: dimensionSearchIndex,
        allSegments: segmentSearchIndex
    };
}

/**
 * Extract search terms from a schema element
 */
function extractSearchTerms(element, cube) {
    const terms = new Set();

    // Add the short name (after the dot)
    const shortName = element.name.split('.')[1];
    if (shortName) {
        terms.add(shortName.toLowerCase());
        // Also add without underscores
        terms.add(shortName.replace(/_/g, ' ').toLowerCase());
        // Add individual words
        shortName.split('_').forEach(word => terms.add(word.toLowerCase()));
    }

    // Add title terms
    if (element.title) {
        terms.add(element.title.toLowerCase());
        element.title.split(' ').forEach(word => {
            if (word.length > 2) terms.add(word.toLowerCase());
        });
    }

    // Add short title terms
    if (element.shortTitle) {
        terms.add(element.shortTitle.toLowerCase());
        element.shortTitle.split(' ').forEach(word => {
            if (word.length > 2) terms.add(word.toLowerCase());
        });
    }

    // Add description terms (key words only)
    if (element.description) {
        terms.add(element.description.toLowerCase());
        // Extract meaningful words
        element.description.split(/\s+/).forEach(word => {
            const clean = word.replace(/[^a-z]/gi, '').toLowerCase();
            if (clean.length > 3) terms.add(clean);
        });
    }

    // Add cube name as context
    terms.add(cube.name.toLowerCase());
    if (cube.title) {
        cube.title.split(' ').forEach(word => {
            if (word.length > 2) terms.add(word.toLowerCase());
        });
    }

    return Array.from(terms);
}

/**
 * Find best matching measure for a given term
 * @param {string} term - Search term
 * @param {Object} schema - Loaded schema
 * @param {string|null} preferredCube - If set, strongly prefer this cube (for keeping measures/dimensions together)
 * @param {boolean} strictMode - If true, ONLY return measures from preferredCube (prevents cross-cube errors)
 */
function findMeasure(term, schema, preferredCube = null, strictMode = false) {
    const searchTerm = term.toLowerCase().replace(/\s+/g, '_');
    const searchWords = searchTerm.split('_');

    let bestMatch = null;
    let bestScore = 0;

    for (const measure of schema.measureSearchIndex) {
        // STRICT MODE: Only consider measures from preferred cube (prevents cross-cube join errors)
        if (strictMode && preferredCube && measure.cube !== preferredCube) {
            continue;
        }

        let score = calculateMatchScore(searchTerm, searchWords, measure);

        // STRONGLY boost if from preferred cube (same view)
        if (preferredCube && measure.cube === preferredCube) {
            score *= 2.0;
        }
        // Boost score if from a view (views have proper joins)
        else if (measure.isView) {
            score *= VIEW_BOOST;
        }

        if (score > bestScore) {
            bestScore = score;
            bestMatch = measure;
        }
    }

    return bestMatch && bestScore > 0.3 ? { ...bestMatch, confidence: bestScore } : null;
}

/**
 * Find best matching dimension for a given term
 * @param {string} term - Search term
 * @param {Object} schema - Loaded schema
 * @param {string|null} preferredCube - If set, ONLY return dimensions from this cube (critical for view compatibility)
 */
function findDimension(term, schema, preferredCube = null) {
    const searchTerm = term.toLowerCase().replace(/\s+/g, '_');
    const searchWords = searchTerm.split('_');

    let bestMatch = null;
    let bestScore = 0;

    for (const dimension of schema.dimensionSearchIndex) {
        // Skip primary keys and hidden dimensions
        if (dimension.primaryKey && !dimension.isVisible) continue;

        // If a preferred cube is set (from a view), ONLY consider dimensions from that cube
        // This prevents join path errors
        if (preferredCube && dimension.cube !== preferredCube) continue;

        let score = calculateMatchScore(searchTerm, searchWords, dimension);

        // Boost score if from a view (views have proper joins)
        if (dimension.isView) {
            score *= VIEW_BOOST;
        }

        if (score > bestScore) {
            bestScore = score;
            bestMatch = dimension;
        }
    }

    return bestMatch && bestScore > 0.3 ? { ...bestMatch, confidence: bestScore } : null;
}

/**
 * Find best matching segment for a given term
 * @param {string} term - Search term
 * @param {Object} schema - Loaded schema
 * @param {string|null} preferredCube - If set, ONLY return segments from this cube
 */
function findSegment(term, schema, preferredCube = null) {
    const searchTerm = term.toLowerCase().replace(/\s+/g, '_');
    const searchWords = searchTerm.split('_');

    let bestMatch = null;
    let bestScore = 0;

    for (const segment of schema.segmentSearchIndex) {
        // If a preferred cube is set, only consider segments from that cube
        if (preferredCube && segment.cube !== preferredCube) continue;

        let score = calculateMatchScore(searchTerm, searchWords, segment);

        // Boost score if from a view
        if (segment.isView) {
            score *= VIEW_BOOST;
        }

        if (score > bestScore) {
            bestScore = score;
            bestMatch = segment;
        }
    }

    return bestMatch && bestScore > 0.3 ? { ...bestMatch, confidence: bestScore } : null;
}

/**
 * Calculate match score between search term and schema element
 */
function calculateMatchScore(searchTerm, searchWords, element) {
    let score = 0;

    // Exact name match (highest priority)
    if (element.name === searchTerm) {
        score = 1.0;
    }
    // Name contains search term
    else if (element.name.includes(searchTerm)) {
        score = 0.8;
    }
    // Search term in searchTerms array
    else {
        for (const term of element.searchTerms) {
            if (term === searchTerm) {
                score = Math.max(score, 0.9);
            } else if (term.includes(searchTerm) || searchTerm.includes(term)) {
                score = Math.max(score, 0.7);
            }
        }
    }

    // Word-level matching
    if (score < 0.7) {
        let wordMatches = 0;
        for (const word of searchWords) {
            if (word.length < 3) continue;
            for (const term of element.searchTerms) {
                if (term.includes(word) || word.includes(term)) {
                    wordMatches++;
                    break;
                }
            }
        }
        const wordScore = searchWords.length > 0 ? wordMatches / searchWords.length : 0;
        score = Math.max(score, wordScore * 0.6);
    }

    return score;
}

/**
 * Get cubes that can be joined together (same connected component)
 */
function getJoinableCubes(cubeName, schema) {
    const cube = schema.cubesByName[cubeName];
    if (!cube || cube.connectedComponent === undefined) return [cubeName];

    return schema.connectedComponents[cube.connectedComponent] || [cubeName];
}

/**
 * Check if two cubes can be joined
 */
function canJoin(cube1, cube2, schema) {
    const c1 = schema.cubesByName[cube1];
    const c2 = schema.cubesByName[cube2];

    if (!c1 || !c2) return false;
    if (c1.connectedComponent === undefined || c2.connectedComponent === undefined) return false;

    return c1.connectedComponent === c2.connectedComponent;
}

/**
 * Generate schema summary for Claude prompt
 */
function generateSchemaContext(schema) {
    let context = 'Available Analytics Cubes:\n';

    for (const cube of schema.cubes) {
        if (!cube.isVisible) continue;

        const measures = (cube.measures || [])
            .filter(m => m.isVisible)
            .map(m => m.shortTitle || m.name.split('.')[1])
            .slice(0, 6)
            .join(', ');

        const dimensions = (cube.dimensions || [])
            .filter(d => d.isVisible && !d.primaryKey)
            .map(d => d.shortTitle || d.name.split('.')[1])
            .slice(0, 4)
            .join(', ');

        context += `- ${cube.title || cube.name}: ${cube.description || ''}\n`;
        context += `  Measures: ${measures}\n`;
        if (dimensions) context += `  Dimensions: ${dimensions}\n`;

        if (cube.segments?.length > 0) {
            const segments = cube.segments
                .filter(s => s.isVisible)
                .map(s => s.shortTitle || s.name.split('.')[1])
                .join(', ');
            context += `  Segments: ${segments}\n`;
        }
    }

    return context;
}

module.exports = {
    loadSchema,
    findMeasure,
    findDimension,
    findSegment,
    getJoinableCubes,
    canJoin,
    generateSchemaContext
};
