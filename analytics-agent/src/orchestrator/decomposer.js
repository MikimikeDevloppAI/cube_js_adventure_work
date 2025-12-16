/**
 * Query Decomposer - LLM-powered query analysis and decomposition
 *
 * Analyzes user questions against Cube.js limitations and decomposes
 * complex queries into simpler sub-queries that can be executed and combined.
 */

const Anthropic = require('@anthropic-ai/sdk');
const { CUBEJS_RULES, AVAILABLE_VIEWS, generateDecomposerPrompt, detectLimitations } = require('./prompts/cubeRules');

class QueryDecomposer {
    constructor(config = {}) {
        this.anthropic = new Anthropic({
            apiKey: process.env.ANTHROPIC_API_KEY
        });
        this.model = config.model || 'claude-sonnet-4-20250514';
        this.maxTokens = config.maxTokens || 2048;
    }

    /**
     * Main decomposition method - analyze and decompose if needed
     */
    async decompose(parsedIntent, resolvedSchema = null) {
        console.log('  [Decomposer] Analyzing query complexity...');

        // Step 1: Analyze complexity
        const complexity = this.analyzeComplexity(parsedIntent, resolvedSchema);
        console.log(`  [Decomposer] Limitations detected: ${complexity.limitations.join(', ') || 'none'}`);

        // Step 2: If simple query, return single query plan
        if (complexity.canExecuteDirectly) {
            console.log('  [Decomposer] Simple query - no decomposition needed');
            return this.buildSingleQueryPlan(parsedIntent, resolvedSchema);
        }

        // Step 3: Use LLM to create decomposition plan
        console.log('  [Decomposer] Complex query - using LLM for decomposition...');
        const decomposition = await this.llmDecompose(parsedIntent, complexity, resolvedSchema);

        return decomposition;
    }

    /**
     * Analyze query complexity and detect limitations
     */
    analyzeComplexity(parsedIntent, resolvedSchema) {
        const analysis = {
            canExecuteDirectly: true,
            limitations: [],
            requiredViews: new Set(),
            hasNestedAggregation: false,
            hasTimeComparison: false,
            hasCrossView: false,
            hasTopNPerGroup: false,
            hasDynamicHaving: false
        };

        const question = (parsedIntent.originalQuestion || '').toLowerCase();

        // Detect view requirements from resolved schema
        if (resolvedSchema) {
            for (const measure of resolvedSchema.measures || []) {
                const view = measure.cubeName || measure.fullName?.split('.')[0];
                if (view) analysis.requiredViews.add(view);
            }
            for (const dim of resolvedSchema.dimensions || []) {
                const view = dim.cubeName || dim.fullName?.split('.')[0];
                if (view) analysis.requiredViews.add(view);
            }
        }

        // Check for cross-view queries (different domains)
        if (analysis.requiredViews.size > 1) {
            const views = Array.from(analysis.requiredViews);
            // Check if views are from different domains
            const domains = new Set(views.map(v => this.getViewDomain(v)));
            if (domains.size > 1) {
                analysis.hasCrossView = true;
                analysis.canExecuteDirectly = false;
                analysis.limitations.push('CROSS_CUBE');
            }
        }

        // Check for nested aggregation patterns
        const nestedPatterns = [
            /how many .* have (more than|greater than|over|at least|fewer than|less than)/i,
            /number of .* (with|where|having) .* (>|<|more|greater|less|fewer)/i,
            /count.* (territories|customers|products|categories|vendors).* (with|having|where)/i,
            /average of .* per /i,
            /total .* per .* (where|with|having)/i
        ];
        for (const pattern of nestedPatterns) {
            if (pattern.test(question)) {
                analysis.hasNestedAggregation = true;
                analysis.canExecuteDirectly = false;
                analysis.limitations.push('NESTED_AGG');
                break;
            }
        }

        // Check for time comparisons
        const timePatterns = [
            /year over year|yoy|y\/y/i,
            /month over month|mom|m\/m/i,
            /quarter over quarter|qoq/i,
            /compared to (last|previous) (year|month|quarter|week)/i,
            /vs\.? (last|previous) (year|month|quarter|week)/i,
            /growth (from|between|this)/i,
            /change (from|between|since)/i,
            /(this|current) year.*(last|previous) year/i,
            /(increase|decrease|growth|decline) .* (year|month|quarter)/i
        ];
        for (const pattern of timePatterns) {
            if (pattern.test(question)) {
                analysis.hasTimeComparison = true;
                analysis.canExecuteDirectly = false;
                analysis.limitations.push('TIME_COMPARE');
                break;
            }
        }

        // Check for top-N per group
        const rankPatterns = [
            /top \d+ .* (per|by|for each|in each|within)/i,
            /bottom \d+ .* (per|by|for each|in each|within)/i,
            /best \d* .* (per|in each|for each)/i,
            /worst \d* .* (per|in each|for each)/i,
            /leading .* (per|in each)/i,
            /rank.* within/i
        ];
        for (const pattern of rankPatterns) {
            if (pattern.test(question)) {
                analysis.hasTopNPerGroup = true;
                analysis.canExecuteDirectly = false;
                analysis.limitations.push('RANK');
                break;
            }
        }

        // Check for dynamic HAVING (comparing to averages, etc.)
        const havingPatterns = [
            /above average/i,
            /below average/i,
            /above median/i,
            /below median/i,
            /more than average/i,
            /less than average/i,
            /top \d+%/i,
            /bottom \d+%/i,
            /percentile/i
        ];
        for (const pattern of havingPatterns) {
            if (pattern.test(question)) {
                analysis.hasDynamicHaving = true;
                analysis.canExecuteDirectly = false;
                analysis.limitations.push('HAVING');
                break;
            }
        }

        return analysis;
    }

    /**
     * Get the domain for a view name
     */
    getViewDomain(viewName) {
        const domainMap = {
            'sales_analytics': 'sales',
            'sales_orders': 'sales',
            'sales_order_details': 'sales',
            'customers': 'sales',
            'territories': 'sales',
            'purchasing_analytics': 'purchasing',
            'purchase_orders': 'purchasing',
            'vendors': 'purchasing',
            'production_analytics': 'production',
            'work_orders': 'production',
            'hr_analytics': 'hr',
            'employees': 'hr',
            'departments': 'hr',
            'inventory_analytics': 'inventory',
            'inventory': 'inventory',
            'products': 'shared',
            'product_categories': 'shared'
        };
        return domainMap[viewName] || 'unknown';
    }

    /**
     * Build a simple single-query plan when no decomposition needed
     */
    buildSingleQueryPlan(parsedIntent, resolvedSchema) {
        const query = this.buildQueryFromResolved(resolvedSchema);

        return {
            type: 'SINGLE',
            analysis: {
                limitations_detected: [],
                can_execute_directly: true,
                reasoning: 'Query can be executed directly without decomposition'
            },
            queries: [{
                id: 'main',
                purpose: 'Main query',
                dependsOn: [],
                query
            }],
            combinationStrategy: null
        };
    }

    /**
     * Build Cube.js query from resolved schema
     */
    buildQueryFromResolved(resolvedSchema) {
        if (!resolvedSchema) {
            return { measures: [], dimensions: [], limit: 1000 };
        }

        const query = {
            measures: (resolvedSchema.measures || []).map(m => m.fullName),
            dimensions: (resolvedSchema.dimensions || []).map(d => d.fullName),
            filters: [],
            segments: (resolvedSchema.segments || []).map(s => s.fullName),
            limit: 1000
        };

        // Add filters
        if (resolvedSchema.filters) {
            query.filters = resolvedSchema.filters.map(f => ({
                member: f.member,
                operator: f.operator,
                values: Array.isArray(f.values) ? f.values : [f.values]
            }));
        }

        // Add time dimensions
        if (resolvedSchema.timeFilter) {
            query.timeDimensions = [{
                dimension: resolvedSchema.timeFilter.dimension || 'sales_analytics.sales_orders_order_date',
                dateRange: [resolvedSchema.timeFilter.from, resolvedSchema.timeFilter.to]
            }];
        }

        // Add order
        if (resolvedSchema.orderBy) {
            query.order = resolvedSchema.orderBy;
        }

        return query;
    }

    /**
     * Use LLM to decompose complex query
     */
    async llmDecompose(parsedIntent, complexity, resolvedSchema) {
        const systemPrompt = generateDecomposerPrompt();

        const userPrompt = `Decompose this analytics question into executable Cube.js queries.

## QUESTION
"${parsedIntent.originalQuestion}"

## PARSED INTENT
${JSON.stringify(parsedIntent, null, 2)}

## RESOLVED SCHEMA (if available)
${resolvedSchema ? JSON.stringify(resolvedSchema, null, 2) : 'Not yet resolved'}

## DETECTED LIMITATIONS
${complexity.limitations.join(', ')}

## REQUIRED VIEWS
${Array.from(complexity.requiredViews).join(', ') || 'To be determined'}

## ANALYSIS DETAILS
- Has nested aggregation: ${complexity.hasNestedAggregation}
- Has time comparison: ${complexity.hasTimeComparison}
- Has cross-view query: ${complexity.hasCrossView}
- Has top-N per group: ${complexity.hasTopNPerGroup}
- Has dynamic HAVING: ${complexity.hasDynamicHaving}

Create a decomposition plan that handles these limitations. Return ONLY valid JSON.`;

        try {
            const response = await this.anthropic.messages.create({
                model: this.model,
                max_tokens: this.maxTokens,
                messages: [{
                    role: 'user',
                    content: systemPrompt + '\n\n---\n\n' + userPrompt
                }]
            });

            const content = response.content[0].text;

            // Extract JSON from response (handle potential markdown code blocks)
            let jsonStr = content;
            const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (jsonMatch) {
                jsonStr = jsonMatch[1];
            }

            const rawPlan = JSON.parse(jsonStr.trim());

            // Handle nested plan structure (LLM sometimes returns { analysis, plan })
            const plan = rawPlan.plan || rawPlan;
            if (rawPlan.analysis) {
                plan.analysis = rawPlan.analysis;
            }

            // Validate and enhance the plan
            return this.validateAndEnhancePlan(plan, complexity, resolvedSchema);

        } catch (error) {
            console.error('  [Decomposer] LLM decomposition error:', error.message);

            // Fall back to rule-based decomposition
            return this.fallbackDecomposition(parsedIntent, complexity, resolvedSchema);
        }
    }

    /**
     * Validate and enhance the decomposition plan
     */
    validateAndEnhancePlan(plan, complexity, resolvedSchema) {
        // Ensure required fields exist
        if (!plan.type) {
            plan.type = complexity.limitations.length > 0 ? 'SEQUENTIAL' : 'SINGLE';
        }
        if (!plan.queries || !Array.isArray(plan.queries) || plan.queries.length === 0) {
            // If no queries were generated by LLM, fall back to building from resolved schema
            console.log('  [Decomposer] No queries in plan, using fallback from resolved schema');
            return this.fallbackDecomposition({ originalQuestion: '' }, complexity, resolvedSchema);
        }
        if (!plan.analysis) {
            plan.analysis = {
                limitations_detected: complexity.limitations,
                can_execute_directly: complexity.canExecuteDirectly,
                reasoning: 'Generated by LLM decomposer'
            };
        }

        // Ensure each query has required fields and correct names
        plan.queries = plan.queries.map((q, idx) => {
            const query = q.query || {};

            // Fix measure names - LLM often uses short names, need full names
            if (query.measures && resolvedSchema?.measures) {
                query.measures = query.measures.map(m => {
                    // If already full name and exists, keep it
                    const existsAsIs = resolvedSchema.measures.some(rm => rm.fullName === m);
                    if (existsAsIs) return m;

                    // Try to match by short name
                    const shortName = m.split('.').pop();
                    const match = resolvedSchema.measures.find(rm =>
                        rm.fullName.endsWith(shortName) ||
                        rm.name === shortName ||
                        rm.fullName.includes(shortName)
                    );
                    if (match) return match.fullName;

                    // Default to first resolved measure if no match
                    return resolvedSchema.measures[0]?.fullName || m;
                });
            } else if (resolvedSchema?.measures) {
                // No measures provided, use resolved ones
                query.measures = resolvedSchema.measures.map(m => m.fullName);
            }

            // Fix dimension names
            if (query.dimensions && resolvedSchema?.dimensions) {
                query.dimensions = query.dimensions.map(d => {
                    const existsAsIs = resolvedSchema.dimensions.some(rd => rd.fullName === d);
                    if (existsAsIs) return d;

                    const shortName = d.split('.').pop();
                    const match = resolvedSchema.dimensions.find(rd =>
                        rd.fullName.endsWith(shortName) ||
                        rd.name === shortName ||
                        rd.fullName.includes(shortName)
                    );
                    if (match) return match.fullName;

                    return resolvedSchema.dimensions[0]?.fullName || d;
                });
            } else if (resolvedSchema?.dimensions) {
                query.dimensions = resolvedSchema.dimensions.map(d => d.fullName);
            }

            if (!query.limit) {
                query.limit = 1000;
            }

            return {
                id: q.id || `q${idx + 1}`,
                purpose: q.purpose || `Query ${idx + 1}`,
                dependsOn: q.dependsOn || [],
                query
            };
        });

        return plan;
    }

    /**
     * Fallback rule-based decomposition when LLM fails
     */
    fallbackDecomposition(parsedIntent, complexity, resolvedSchema) {
        console.log('  [Decomposer] Using fallback rule-based decomposition');

        const plan = {
            type: 'SEQUENTIAL',
            analysis: {
                limitations_detected: complexity.limitations,
                can_execute_directly: false,
                reasoning: 'Fallback decomposition based on detected limitations'
            },
            queries: [],
            combinationStrategy: null
        };

        const baseQuery = this.buildQueryFromResolved(resolvedSchema);

        // Handle nested aggregation
        if (complexity.hasNestedAggregation) {
            plan.queries.push({
                id: 'base',
                purpose: 'Get base aggregation by dimension',
                dependsOn: [],
                query: baseQuery
            });
            plan.combinationStrategy = {
                type: 'FILTER',
                operations: [
                    { operation: 'filter', filterExpression: 'auto_detect' },
                    { operation: 'aggregate', aggregation: 'count' }
                ]
            };
            return plan;
        }

        // Handle time comparison
        if (complexity.hasTimeComparison) {
            plan.type = 'PARALLEL';
            const queryWithoutTime = { ...baseQuery };
            delete queryWithoutTime.timeDimensions;

            plan.queries.push({
                id: 'current_period',
                purpose: 'Get current period data',
                dependsOn: [],
                query: {
                    ...queryWithoutTime,
                    timeDimensions: [{
                        dimension: 'sales_analytics.sales_orders_order_date',
                        dateRange: 'this year'
                    }]
                }
            });
            plan.queries.push({
                id: 'previous_period',
                purpose: 'Get previous period data',
                dependsOn: [],
                query: {
                    ...queryWithoutTime,
                    timeDimensions: [{
                        dimension: 'sales_analytics.sales_orders_order_date',
                        dateRange: 'last year'
                    }]
                }
            });
            plan.combinationStrategy = {
                type: 'COMPUTE',
                operations: [{
                    operation: 'calculate',
                    expression: '((current_period - previous_period) / previous_period) * 100',
                    outputField: 'growth_percentage'
                }]
            };
            return plan;
        }

        // Handle top-N per group
        if (complexity.hasTopNPerGroup) {
            plan.type = 'SINGLE';
            plan.queries.push({
                id: 'all_data',
                purpose: 'Get all data for ranking',
                dependsOn: [],
                query: baseQuery
            });
            plan.combinationStrategy = {
                type: 'RANK',
                config: {
                    groupBy: 'auto_detect',
                    orderBy: baseQuery.measures?.[0] || 'auto_detect',
                    order: 'desc',
                    limit: 3
                }
            };
            return plan;
        }

        // Handle cross-view
        if (complexity.hasCrossView) {
            plan.type = 'PARALLEL';
            // Split by view/domain
            const views = Array.from(complexity.requiredViews);
            views.forEach((view, idx) => {
                plan.queries.push({
                    id: `query_${view}`,
                    purpose: `Get data from ${view}`,
                    dependsOn: [],
                    query: {
                        measures: baseQuery.measures?.filter(m => m.startsWith(view)) || [],
                        dimensions: baseQuery.dimensions?.filter(d => d.startsWith(view)) || [],
                        limit: 1000
                    }
                });
            });
            plan.combinationStrategy = {
                type: 'UNION',
                presentation: 'side_by_side'
            };
            return plan;
        }

        // Default: single query
        plan.type = 'SINGLE';
        plan.queries.push({
            id: 'main',
            purpose: 'Main query',
            dependsOn: [],
            query: baseQuery
        });

        return plan;
    }

    /**
     * Parse top-N value from question
     */
    parseTopN(question) {
        const match = question.match(/top\s+(\d+)/i) || question.match(/best\s+(\d+)/i);
        return match ? parseInt(match[1], 10) : 3;
    }
}

// Singleton instance
let instance = null;

function getDecomposer(config = {}) {
    if (!instance) {
        instance = new QueryDecomposer(config);
    }
    return instance;
}

module.exports = {
    QueryDecomposer,
    getDecomposer
};
