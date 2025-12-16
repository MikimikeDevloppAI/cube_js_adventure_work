/**
 * Schema and Entity Resolver Module
 * Uses dynamic schema loading from Cube.js /meta endpoint
 */

require('dotenv').config();

const {
    loadSchema,
    findMeasure,
    findDimension,
    findSegment,
    canJoin,
    generateSchemaContext
} = require('./schemaLoader');

/**
 * Determine the best cube by analyzing ALL parsed elements (metrics, dimensions, segments)
 * This prevents the "first measure wins" problem where a measure like "order_count" might
 * match production_analytics.work_order_count when the context is clearly about sales.
 */
function determineBestCube(parsedIntent, schema) {
    const cubeScores = {};

    // Helper to add score for a cube
    const addScore = (cubeName, score, reason) => {
        if (!cubeScores[cubeName]) {
            cubeScores[cubeName] = { total: 0, reasons: [] };
        }
        cubeScores[cubeName].total += score;
        cubeScores[cubeName].reasons.push(reason);
    };

    // Analyze metrics - each metric vote for its best-matching cube
    for (const metric of (parsedIntent.metrics || [])) {
        const match = findMeasure(metric, schema, null, false);
        if (match) {
            // Views get higher weight since they have proper joins
            const weight = match.isView ? 2.0 : 1.0;
            addScore(match.cube, match.confidence * weight, `metric:"${metric}"`);
        }
    }

    // Analyze dimensions - these are strong signals for the correct cube
    for (const dim of (parsedIntent.dimensions || [])) {
        const match = findDimension(dim, schema, null);
        if (match) {
            const weight = match.isView ? 2.5 : 1.5; // Dimensions are strong signals
            addScore(match.cube, match.confidence * weight, `dimension:"${dim}"`);
        }
    }

    // Analyze segments - these are very strong signals (often unique per cube)
    for (const seg of (parsedIntent.segments || [])) {
        const match = findSegment(seg, schema, null);
        if (match) {
            const weight = match.isView ? 3.0 : 2.0; // Segments are very specific
            addScore(match.cube, match.confidence * weight, `segment:"${seg}"`);
        }
    }

    // Analyze question context for domain keywords
    const q = (parsedIntent.originalQuestion || '').toLowerCase();
    const domainKeywords = {
        'sales_analytics': ['sales', 'order', 'revenue', 'territory', 'customer', 'shipped', 'late', 'on time', 'online', 'offline', 'channel'],
        'production_analytics': ['production', 'work order', 'manufacturing', 'scrap', 'yield', 'assembly'],
        'purchasing_analytics': ['purchase', 'vendor', 'supplier', 'procurement', 'spend', 'buying'],
        'hr_analytics': ['employee', 'staff', 'hire', 'vacation', 'department', 'headcount'],
        'inventory_analytics': ['inventory', 'stock', 'warehouse', 'shelf', 'bin', 'stockout']
    };

    for (const [cube, keywords] of Object.entries(domainKeywords)) {
        for (const keyword of keywords) {
            if (q.includes(keyword)) {
                addScore(cube, 0.5, `keyword:"${keyword}"`);
            }
        }
    }

    // Find the best cube
    let bestCube = null;
    let bestScore = 0;

    for (const [cube, data] of Object.entries(cubeScores)) {
        if (data.total > bestScore) {
            bestScore = data.total;
            bestCube = cube;
        }
    }

    if (bestCube) {
        console.log(`    Cube selection scores: ${JSON.stringify(Object.fromEntries(
            Object.entries(cubeScores).map(([k, v]) => [k, v.total.toFixed(2)])
        ))}`);
        console.log(`    Selected cube: ${bestCube} (score: ${bestScore.toFixed(2)})`);
    }

    return bestCube;
}

/**
 * Resolve parsed intent to actual schema elements using dynamic schema
 *
 * KEY INSIGHT: Views (like sales_analytics) are pre-joined cubes that contain
 * measures and dimensions from multiple base cubes. When we select a measure
 * from a view, we MUST use dimensions from that SAME view to avoid join errors.
 */
async function resolveIntent(parsedIntent) {
    console.log('  Loading schema from Cube.js...');
    const schema = await loadSchema();

    const resolved = {
        measures: [],
        dimensions: [],
        segments: [],
        entities: [],
        timeFilter: parsedIntent.timeFilter,
        language: parsedIntent.language,
        originalQuestion: parsedIntent.originalQuestion
    };

    // Step 0: Analyze ALL elements to determine the best cube BEFORE resolving any
    // This prevents the "first measure wins" problem
    let preferredCube = determineBestCube(parsedIntent, schema);

    // Step 1: Resolve metrics - now ALL measures use strict mode if preferredCube is set
    if (parsedIntent.metrics && parsedIntent.metrics.length > 0) {
        for (const metric of parsedIntent.metrics) {
            // Use strict mode if we've determined a preferred cube
            const strictMode = (preferredCube !== null);
            const match = findMeasure(metric, schema, preferredCube, strictMode);

            if (match) {
                resolved.measures.push({
                    name: match.name,
                    cubeName: match.cube,
                    fullName: match.fullName,
                    title: match.shortTitle || match.title,
                    confidence: match.confidence,
                    isView: match.isView
                });
                // If no preferred cube was determined, set from first match
                if (preferredCube === null) {
                    preferredCube = match.cube;
                    console.log(`    Using cube: ${preferredCube} (isView: ${match.isView})`);
                }
            } else {
                if (strictMode) {
                    console.log(`    Warning: No match for "${metric}" in cube ${preferredCube} - skipped`);
                } else {
                    console.log(`    Warning: No match found for metric "${metric}"`);
                }
            }
        }
    }

    // If no measures found, infer from question context
    if (resolved.measures.length === 0) {
        resolved.measures = await inferDefaultMeasures(parsedIntent, schema, preferredCube);
        if (resolved.measures.length > 0 && preferredCube === null) {
            preferredCube = resolved.measures[0].cubeName;
            console.log(`    Inferred cube: ${preferredCube}`);
        }
    }

    // Step 2: Resolve dimensions - RESTRICT to preferredCube to avoid join errors
    if (parsedIntent.dimensions && parsedIntent.dimensions.length > 0) {
        for (const dim of parsedIntent.dimensions) {
            // Pass preferredCube to restrict search to that cube/view only
            const match = findDimension(dim, schema, preferredCube);
            if (match) {
                resolved.dimensions.push({
                    name: match.name,
                    cubeName: match.cube,
                    fullName: match.fullName,
                    title: match.shortTitle || match.title,
                    confidence: match.confidence
                });
            } else {
                console.log(`    Warning: No match found for dimension "${dim}" in cube ${preferredCube}`);
            }
        }
    }

    // Step 3: Resolve segments - also restrict to preferredCube
    if (parsedIntent.segments && parsedIntent.segments.length > 0) {
        for (const seg of parsedIntent.segments) {
            const match = findSegment(seg, schema, preferredCube);
            if (match) {
                resolved.segments.push({
                    name: match.name,
                    cubeName: match.cube,
                    fullName: match.fullName,
                    title: match.shortTitle || match.title,
                    confidence: match.confidence
                });
            } else {
                console.log(`    Warning: No match found for segment "${seg}" in cube ${preferredCube}`);
            }
        }
    }

    // Handle filters - resolve measure filters to proper Cube.js names
    if (parsedIntent.filters && parsedIntent.filters.length > 0) {
        resolved.filters = [];
        for (const filter of parsedIntent.filters) {
            if (filter.isMeasureFilter) {
                // Resolve measure filter field to actual Cube.js measure name
                const measureMatch = findMeasure(filter.field, schema, preferredCube, true);
                if (measureMatch) {
                    resolved.filters.push({
                        member: measureMatch.fullName,
                        operator: filter.operator,
                        values: [String(filter.value)],
                        isMeasureFilter: true
                    });
                    console.log(`    Resolved measure filter: ${filter.field} → ${measureMatch.fullName}`);
                } else {
                    console.log(`    Warning: Could not resolve measure filter field "${filter.field}"`);
                }
            } else {
                // Dimension filter - resolve to proper dimension name
                const dimMatch = findDimension(filter.field, schema, preferredCube);
                if (dimMatch) {
                    resolved.filters.push({
                        member: dimMatch.fullName,
                        operator: filter.operator,
                        values: [String(filter.value)],
                        isMeasureFilter: false
                    });
                    console.log(`    Resolved dimension filter: ${filter.field} → ${dimMatch.fullName}`);
                } else {
                    // Pass through if can't resolve - queryBuilder will handle validation
                    resolved.filters.push({
                        member: filter.field,
                        operator: filter.operator,
                        values: [String(filter.value)],
                        isMeasureFilter: false
                    });
                }
            }
        }
    }

    // Post-process: Add display names
    resolved.measures = resolved.measures.map(m => ({
        ...m,
        displayName: m.title || m.name
    }));
    resolved.dimensions = resolved.dimensions.map(d => ({
        ...d,
        displayName: d.title || d.name
    }));

    console.log(`  Resolved: ${resolved.measures.length} measures, ${resolved.dimensions.length} dimensions, ${resolved.segments.length} segments`);

    return resolved;
}

/**
 * Infer default measures when none are explicitly mentioned
 * IMPORTANT: Use strict mode with preferredCube to ensure all measures come from same cube
 */
async function inferDefaultMeasures(parsedIntent, schema, preferredCube = null) {
    const defaults = [];
    const q = (parsedIntent.originalQuestion || '').toLowerCase();
    const strictMode = (preferredCube !== null);

    // Keywords and their associated measure patterns
    const keywordPatterns = [
        { keywords: ['revenue', 'sales', 'chiffre', 'ventes', 'ca'], pattern: 'revenue' },
        { keywords: ['order', 'commande', 'pedido'], pattern: 'order_count' },
        { keywords: ['vendor', 'fournisseur', 'supplier'], pattern: 'vendor' },
        { keywords: ['product', 'produit', 'producto'], pattern: 'product' },
        { keywords: ['customer', 'client', 'cliente'], pattern: 'customer' },
        { keywords: ['employee', 'employé', 'staff'], pattern: 'headcount' },
        { keywords: ['inventory', 'stock', 'inventaire'], pattern: 'quantity' },
        { keywords: ['production', 'manufacturing'], pattern: 'production' },
        { keywords: ['spend', 'purchase', 'achat'], pattern: 'spend' },
        { keywords: ['late', 'retard', 'delayed'], pattern: 'late' },
        { keywords: ['scrap', 'rebut', 'defect'], pattern: 'scrap' }
    ];

    // Find relevant keywords in question
    for (const { keywords, pattern } of keywordPatterns) {
        if (keywords.some(k => q.includes(k))) {
            const match = findMeasure(pattern, schema, preferredCube, strictMode);
            if (match && !defaults.find(d => d.fullName === match.fullName)) {
                defaults.push({
                    name: match.name,
                    cubeName: match.cube,
                    fullName: match.fullName,
                    title: match.shortTitle || match.title,
                    confidence: match.confidence * 0.8, // Slightly lower confidence for inferred
                    connectedComponent: match.connectedComponent
                });
            }
        }
    }

    // Default fallback to total revenue (from preferredCube if set)
    if (defaults.length === 0) {
        const revMatch = findMeasure('total_revenue', schema, preferredCube, strictMode) ||
                         findMeasure('revenue', schema, preferredCube, strictMode);
        if (revMatch) {
            defaults.push({
                name: revMatch.name,
                cubeName: revMatch.cube,
                fullName: revMatch.fullName,
                title: revMatch.shortTitle || revMatch.title,
                confidence: 0.5,
                connectedComponent: revMatch.connectedComponent
            });
        }
    }

    return defaults;
}

/**
 * Get schema context for parser prompt
 */
async function getSchemaContext() {
    const schema = await loadSchema();
    return generateSchemaContext(schema);
}

module.exports = {
    resolveIntent,
    getSchemaContext
};
