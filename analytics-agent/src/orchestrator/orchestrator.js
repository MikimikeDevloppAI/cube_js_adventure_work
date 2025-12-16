/**
 * Smart Orchestrator - Main orchestration controller
 *
 * Coordinates the entire analytics pipeline:
 * 1. Entity pre-resolution (vector search)
 * 2. Question parsing (LLM)
 * 3. Schema resolution
 * 4. Query decomposition (LLM)
 * 5. Query execution + combination
 * 6. Response formatting (LLM)
 */

const { getEntityResolver } = require('./entityResolver');
const { getDecomposer } = require('./decomposer');
const { QueryCombinator } = require('./combinator');
const { parseQuestion } = require('../agent/parser');
const { resolveIntent } = require('../agent/resolver');
const { formatResponse } = require('../agent/formatter');

class SmartOrchestrator {
    constructor(config = {}) {
        this.entityResolver = getEntityResolver(config.entityResolver);
        this.decomposer = getDecomposer(config.decomposer);
        this.combinator = new QueryCombinator(config.cubeClient);
        this.cubeClient = config.cubeClient;
        this.config = config;
    }

    /**
     * Main entry point - process a natural language question
     */
    async processQuestion(question, options = {}) {
        const executionContext = {
            startTime: Date.now(),
            question,
            steps: [],
            language: 'en'
        };

        console.log('\n' + '='.repeat(60));
        console.log(`[Smart Orchestrator] Processing: "${question}"`);
        console.log('='.repeat(60));

        try {
            // Step 1: Pre-resolve entities from raw text
            this.logStep(executionContext, 'ENTITY_PRE_RESOLUTION', 'start');
            let preResolvedEntities = [];
            try {
                preResolvedEntities = await this.entityResolver.preResolveFromText(question);
                console.log(`  Found ${preResolvedEntities.length} pre-resolved entities`);
            } catch (error) {
                console.log(`  Entity pre-resolution skipped: ${error.message}`);
            }
            this.logStep(executionContext, 'ENTITY_PRE_RESOLUTION', 'complete', {
                entitiesFound: preResolvedEntities.length,
                entities: preResolvedEntities.map(e => ({ original: e.original, resolved: e.resolved, confidence: e.confidence }))
            });

            // Step 2: Parse the question with entity hints
            this.logStep(executionContext, 'QUESTION_PARSING', 'start');
            const parsedIntent = await parseQuestion(question, {
                entityHints: preResolvedEntities
            });
            executionContext.language = parsedIntent.language || 'en';
            console.log(`  Intent: ${parsedIntent.intent}, Metrics: ${parsedIntent.metrics?.length || 0}, Dimensions: ${parsedIntent.dimensions?.length || 0}`);
            this.logStep(executionContext, 'QUESTION_PARSING', 'complete', {
                intent: parsedIntent.intent,
                metricsCount: parsedIntent.metrics?.length,
                dimensionsCount: parsedIntent.dimensions?.length,
                language: parsedIntent.language
            });

            // Step 3: Resolve entities mentioned in parsed intent
            this.logStep(executionContext, 'ENTITY_RESOLUTION', 'start');
            let resolvedEntities = [];
            if (parsedIntent.entities && parsedIntent.entities.length > 0) {
                try {
                    const { resolved } = await this.entityResolver.resolveEntities(parsedIntent);
                    resolvedEntities = resolved;
                } catch (error) {
                    console.log(`  Entity resolution skipped: ${error.message}`);
                }
            }
            this.logStep(executionContext, 'ENTITY_RESOLUTION', 'complete', {
                resolvedCount: resolvedEntities.length
            });

            // Step 4: Enhance intent with resolved entities
            const enhancedIntent = this.enhanceIntentWithEntities(parsedIntent, [...preResolvedEntities, ...resolvedEntities]);

            // Step 5: Resolve to Cube.js schema
            this.logStep(executionContext, 'SCHEMA_RESOLUTION', 'start');
            const resolvedSchema = await resolveIntent(enhancedIntent);
            console.log(`  Resolved: ${resolvedSchema.measures?.length || 0} measures, ${resolvedSchema.dimensions?.length || 0} dimensions`);
            this.logStep(executionContext, 'SCHEMA_RESOLUTION', 'complete', {
                measuresCount: resolvedSchema.measures?.length,
                dimensionsCount: resolvedSchema.dimensions?.length,
                preferredCube: resolvedSchema.preferredCube
            });

            // Step 6: Decompose query if needed
            this.logStep(executionContext, 'QUERY_DECOMPOSITION', 'start');
            const decompositionPlan = await this.decomposer.decompose(enhancedIntent, resolvedSchema);
            console.log(`  Plan type: ${decompositionPlan.type}, Queries: ${decompositionPlan.queries?.length || 0}`);
            this.logStep(executionContext, 'QUERY_DECOMPOSITION', 'complete', {
                type: decompositionPlan.type,
                queryCount: decompositionPlan.queries?.length,
                limitations: decompositionPlan.analysis?.limitations_detected,
                combinationStrategy: decompositionPlan.combinationStrategy?.type
            });

            // Step 7: Execute queries
            this.logStep(executionContext, 'QUERY_EXECUTION', 'start');
            const executionResult = await this.combinator.execute(decompositionPlan);
            const resultCount = Array.isArray(executionResult.data) ? executionResult.data.length : 1;
            console.log(`  Execution: ${executionResult.success ? 'SUCCESS' : 'FAILED'}, Results: ${resultCount} rows`);
            this.logStep(executionContext, 'QUERY_EXECUTION', 'complete', {
                success: executionResult.success,
                rowCount: resultCount,
                queryCount: executionResult.queryCount,
                totalDuration: executionResult.totalDuration
            });

            if (!executionResult.success) {
                throw new Error(executionResult.error || 'Query execution failed');
            }

            // Step 8: Format response
            this.logStep(executionContext, 'RESPONSE_FORMATTING', 'start');

            // Ensure data is in array format for formatter
            let dataForFormatting = executionResult.data;
            if (!Array.isArray(dataForFormatting)) {
                // Handle object results (like FILTER with count, or side-by-side)
                if (dataForFormatting && typeof dataForFormatting === 'object') {
                    if (dataForFormatting.type === 'side_by_side') {
                        // Side-by-side results - format specially
                        dataForFormatting = dataForFormatting.datasets?.flatMap(d => d.data) || [];
                    } else if (dataForFormatting.result !== undefined || dataForFormatting.count !== undefined) {
                        // Single result object from FILTER aggregation
                        dataForFormatting = [dataForFormatting];
                    } else {
                        // Generic object - wrap in array
                        dataForFormatting = [dataForFormatting];
                    }
                } else {
                    dataForFormatting = [];
                }
            }

            const formattedResponse = await formatResponse(
                dataForFormatting,
                resolvedSchema,
                executionContext.language
            );
            this.logStep(executionContext, 'RESPONSE_FORMATTING', 'complete');

            // Build final result
            const totalDuration = Date.now() - executionContext.startTime;
            console.log(`\n[Smart Orchestrator] Completed in ${totalDuration}ms`);
            console.log('='.repeat(60) + '\n');

            return {
                success: true,
                response: formattedResponse,
                data: executionResult.data,
                debug: options.debug ? {
                    executionContext,
                    parsedIntent: enhancedIntent,
                    resolvedSchema,
                    decompositionPlan,
                    executionResult: {
                        ...executionResult,
                        individualResults: undefined // Remove to reduce size
                    }
                } : undefined,
                timing: {
                    total: totalDuration,
                    steps: executionContext.steps
                },
                metadata: {
                    queryCount: executionResult.queryCount,
                    planType: decompositionPlan.type,
                    limitations: decompositionPlan.analysis?.limitations_detected,
                    language: executionContext.language
                }
            };

        } catch (error) {
            const totalDuration = Date.now() - executionContext.startTime;
            console.error(`\n[Smart Orchestrator] Error: ${error.message}`);
            console.log('='.repeat(60) + '\n');

            this.logStep(executionContext, 'ERROR', 'failed', {
                message: error.message,
                stack: error.stack
            });

            return {
                success: false,
                error: error.message,
                debug: options.debug ? { executionContext } : undefined,
                timing: {
                    total: totalDuration,
                    steps: executionContext.steps
                }
            };
        }
    }

    /**
     * Enhance parsed intent with resolved entity information
     */
    enhanceIntentWithEntities(parsedIntent, resolvedEntities) {
        const enhanced = { ...parsedIntent };
        enhanced.resolvedEntities = resolvedEntities;

        // Convert resolved entities to filters
        if (resolvedEntities.length > 0) {
            if (!enhanced.filters) enhanced.filters = [];

            for (const entity of resolvedEntities) {
                const dimension = this.entityResolver.getFilterDimension(entity.category);
                if (dimension) {
                    // Check if filter already exists
                    const exists = enhanced.filters.some(f =>
                        f.member === dimension && f.values?.includes(entity.resolved)
                    );

                    if (!exists) {
                        enhanced.filters.push({
                            member: dimension,
                            operator: 'equals',
                            values: [entity.resolved],
                            isMeasureFilter: false,
                            _fromEntityResolution: true,
                            _originalText: entity.original,
                            _confidence: entity.confidence
                        });
                    }
                }
            }
        }

        return enhanced;
    }

    /**
     * Log a step in the execution context
     */
    logStep(context, stepName, status, data = {}) {
        const timestamp = Date.now();
        const prevStep = context.steps[context.steps.length - 1];
        const duration = prevStep ? timestamp - prevStep.timestamp : 0;

        context.steps.push({
            step: stepName,
            status,
            timestamp,
            duration,
            ...data
        });
    }

    /**
     * Simple query execution (bypass orchestration for simple queries)
     */
    async executeSimpleQuery(query) {
        return await this.cubeClient.load(query);
    }
}

// Factory function to create orchestrator with default config
function createSmartOrchestrator(cubeClient) {
    return new SmartOrchestrator({
        cubeClient,
        entityResolver: {
            threshold: 0.7,
            limit: 5
        },
        decomposer: {
            model: 'claude-sonnet-4-20250514',
            maxTokens: 2048
        }
    });
}

module.exports = {
    SmartOrchestrator,
    createSmartOrchestrator
};
