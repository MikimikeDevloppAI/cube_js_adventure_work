/**
 * Analytics Agent Express Server
 * Main entry point for the analytics AI agent
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Agent modules
const { parseQuestion } = require('./src/agent/parser');
const { resolveIntent } = require('./src/agent/resolver');
const { buildCubeQuery, validateQuery } = require('./src/agent/queryBuilder');
const { formatResponse, formatError } = require('./src/agent/formatter');

// Smart Orchestrator
const { createSmartOrchestrator } = require('./src/orchestrator/orchestrator');

const app = express();
const PORT = process.env.PORT || 3001;
const CUBEJS_API_URL = process.env.CUBEJS_API_URL || 'http://localhost:4000';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Create Cube.js client for orchestrator
const cubeClient = {
    async load(query) {
        const response = await fetch(`${CUBEJS_API_URL}/cubejs-api/v1/load`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': process.env.CUBEJS_API_SECRET || ''
            },
            body: JSON.stringify({ query })
        });
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Cube.js error: ${errorText}`);
        }
        const data = await response.json();
        return { data: data.data || [] };
    }
};

// Initialize Smart Orchestrator
const smartOrchestrator = createSmartOrchestrator(cubeClient);

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        cubeApiUrl: CUBEJS_API_URL
    });
});

/**
 * Main question answering endpoint
 */
app.post('/api/ask', async (req, res) => {
    const startTime = Date.now();
    const { question } = req.body;

    if (!question || typeof question !== 'string') {
        return res.status(400).json({
            error: 'Question is required',
            success: false
        });
    }

    console.log('\n' + '='.repeat(60));
    console.log(`Question: "${question}"`);
    console.log('='.repeat(60));

    try {
        // Step 1: Parse the question
        console.log('\n[1] Parsing question...');
        const parsed = await parseQuestion(question);
        console.log('  Intent:', parsed.intent);
        console.log('  Metrics:', parsed.metrics);
        console.log('  Entities:', parsed.entities);
        console.log('  Language:', parsed.language);

        // Step 2: Resolve to schema
        console.log('\n[2] Resolving to schema...');
        const resolved = await resolveIntent(parsed);
        console.log('  Resolved measures:', resolved.measures?.map(m => m.fullName));
        console.log('  Resolved dimensions:', resolved.dimensions?.map(d => d.fullName));
        console.log('  Resolved segments:', resolved.segments?.map(s => s.fullName));

        // Step 3: Build Cube.js query
        console.log('\n[3] Building Cube.js query...');
        let query = buildCubeQuery(resolved);
        query = validateQuery(query);
        console.log('  Query:', JSON.stringify(query, null, 2));

        // Step 4: Execute query against Cube.js
        console.log('\n[4] Executing Cube.js query...');
        const cubeResponse = await fetch(`${CUBEJS_API_URL}/cubejs-api/v1/load`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': process.env.CUBEJS_API_SECRET || ''
            },
            body: JSON.stringify({ query })
        });

        if (!cubeResponse.ok) {
            const errorText = await cubeResponse.text();
            console.error('  Cube.js error:', errorText);
            throw new Error(`Cube.js query failed: ${cubeResponse.status}`);
        }

        const cubeData = await cubeResponse.json();
        const results = cubeData.data || [];
        console.log(`  Results: ${results.length} rows`);

        // Step 5: Format response
        console.log('\n[5] Formatting response...');
        const response = await formatResponse(results, resolved, parsed.language);

        const duration = Date.now() - startTime;
        console.log(`\n[Done] Total time: ${duration}ms`);
        console.log('Response:', response.substring(0, 200) + '...');

        // Return response
        res.json({
            success: true,
            response,
            debug: {
                parsed,
                resolved: {
                    measures: resolved.measures,
                    dimensions: resolved.dimensions,
                    segments: resolved.segments,
                    entities: resolved.entities,
                    timeFilter: resolved.timeFilter
                },
                query,
                resultCount: results.length,
                duration: `${duration}ms`
            }
        });

    } catch (error) {
        console.error('\n[Error]', error.message);

        const language = 'en'; // Could extract from parsed if available
        const errorMessage = formatError(error.message, language);

        res.status(500).json({
            success: false,
            error: errorMessage,
            debug: {
                message: error.message,
                duration: `${Date.now() - startTime}ms`
            }
        });
    }
});

/**
 * Smart Orchestrator endpoint (v2)
 * Handles complex queries with:
 * - LLM-powered query decomposition
 * - Vector search for entity resolution
 * - Multi-query execution and result combination
 */
app.post('/api/ask/v2', async (req, res) => {
    const startTime = Date.now();
    const { question, debug: showDebug } = req.body;

    if (!question || typeof question !== 'string') {
        return res.status(400).json({
            error: 'Question is required',
            success: false
        });
    }

    console.log('\n' + '='.repeat(60));
    console.log('[Smart Orchestrator v2]');
    console.log(`Question: "${question}"`);
    console.log('='.repeat(60));

    try {
        const result = await smartOrchestrator.processQuestion(question, {
            debug: showDebug !== false // Debug on by default
        });

        const duration = Date.now() - startTime;
        console.log(`\n[Done] Total time: ${duration}ms`);

        res.json({
            success: true,
            response: result.response,
            debug: showDebug !== false ? {
                ...result.debug,
                totalDuration: `${duration}ms`
            } : undefined
        });

    } catch (error) {
        console.error('\n[Error]', error.message);
        console.error(error.stack);

        res.status(500).json({
            success: false,
            error: error.message,
            debug: {
                message: error.message,
                stack: error.stack,
                duration: `${Date.now() - startTime}ms`
            }
        });
    }
});

/**
 * Direct Cube.js query endpoint (for debugging)
 */
app.post('/api/query', async (req, res) => {
    const { query } = req.body;

    if (!query) {
        return res.status(400).json({ error: 'Query is required' });
    }

    try {
        const cubeResponse = await fetch(`${CUBEJS_API_URL}/cubejs-api/v1/load`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': process.env.CUBEJS_API_SECRET || ''
            },
            body: JSON.stringify({ query })
        });

        const data = await cubeResponse.json();
        res.json(data);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Get schema info endpoint
 */
app.get('/api/schema', async (req, res) => {
    try {
        const metaResponse = await fetch(`${CUBEJS_API_URL}/cubejs-api/v1/meta`, {
            headers: {
                'Authorization': process.env.CUBEJS_API_SECRET || ''
            }
        });

        const meta = await metaResponse.json();
        res.json(meta);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Serve the web interface
 */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('Analytics Agent Server');
    console.log('='.repeat(60));
    console.log(`Server running at: http://localhost:${PORT}`);
    console.log(`Cube.js API at: ${CUBEJS_API_URL}`);
    console.log('');
    console.log('Endpoints:');
    console.log('  POST /api/ask     - Ask a question (basic)');
    console.log('  POST /api/ask/v2  - Ask a question (Smart Orchestrator)');
    console.log('  POST /api/query   - Direct Cube.js query');
    console.log('  GET  /api/schema  - Get Cube.js schema');
    console.log('  GET  /api/health  - Health check');
    console.log('');
    console.log('Smart Orchestrator features:');
    console.log('  - LLM-powered query decomposition');
    console.log('  - Vector search entity resolution');
    console.log('  - Multi-query execution & combination');
    console.log('='.repeat(60));
});

module.exports = app;
