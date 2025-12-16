/**
 * Query Combinator - Execute queries and combine results
 *
 * Executes decomposed queries (parallel or sequential) and applies
 * combination strategies to merge the results.
 */

class QueryCombinator {
    constructor(cubeClient) {
        this.cube = cubeClient;

        // Strategy handlers
        this.strategies = {
            UNION: this.unionStrategy.bind(this),
            JOIN: this.joinStrategy.bind(this),
            COMPUTE: this.computeStrategy.bind(this),
            FILTER: this.filterStrategy.bind(this),
            RANK: this.rankStrategy.bind(this),
            DIRECT: this.directStrategy.bind(this)
        };
    }

    /**
     * Execute a decomposition plan
     */
    async execute(plan) {
        const results = {};
        const executionLog = [];
        const startTime = Date.now();

        console.log(`  [Combinator] Executing ${plan.type} plan with ${plan.queries.length} queries`);

        try {
            // Build execution phases based on dependencies
            const phases = this.buildExecutionPhases(plan.queries);

            // Execute each phase
            for (const phase of phases) {
                const phaseStart = Date.now();
                console.log(`  [Combinator] Phase ${phase.id}: ${phase.queries.length} queries (parallel: ${phase.parallel})`);

                if (phase.parallel && phase.queries.length > 1) {
                    // Execute queries in parallel
                    const parallelResults = await this.executeParallel(phase.queries, results);
                    Object.assign(results, parallelResults);
                } else {
                    // Execute queries sequentially
                    for (const query of phase.queries) {
                        const result = await this.executeQuery(query, results);
                        results[query.id] = result;
                    }
                }

                executionLog.push({
                    phase: phase.id,
                    parallel: phase.parallel,
                    duration: Date.now() - phaseStart,
                    queriesExecuted: phase.queries.map(q => q.id),
                    success: phase.queries.every(q => results[q.id]?.success)
                });
            }

            // Apply combination strategy if specified
            let combinedResult;
            if (plan.combinationStrategy) {
                console.log(`  [Combinator] Applying ${plan.combinationStrategy.type} combination strategy`);
                combinedResult = await this.applyCombinationStrategy(plan.combinationStrategy, results);
            } else if (plan.queries.length === 1) {
                // Single query - return directly
                combinedResult = results[plan.queries[0].id]?.data || [];
            } else {
                // Multiple queries without strategy - return all results
                combinedResult = Object.fromEntries(
                    Object.entries(results).map(([id, r]) => [id, r.data])
                );
            }

            return {
                success: true,
                data: combinedResult,
                executionLog,
                queryCount: plan.queries.length,
                totalDuration: Date.now() - startTime,
                individualResults: results
            };

        } catch (error) {
            console.error('  [Combinator] Execution error:', error.message);
            return {
                success: false,
                error: error.message,
                executionLog,
                queryCount: plan.queries.length,
                totalDuration: Date.now() - startTime,
                individualResults: results
            };
        }
    }

    /**
     * Build execution phases respecting dependencies
     */
    buildExecutionPhases(queries) {
        const phases = [];
        const executed = new Set();
        let phaseId = 1;

        while (executed.size < queries.length) {
            const phase = {
                id: phaseId++,
                queries: [],
                parallel: true
            };

            // Find queries whose dependencies are satisfied
            for (const query of queries) {
                if (executed.has(query.id)) continue;

                const deps = query.dependsOn || [];
                if (deps.every(d => executed.has(d))) {
                    phase.queries.push(query);
                }
            }

            // If no queries found, we have a circular dependency - break it
            if (phase.queries.length === 0 && executed.size < queries.length) {
                console.warn('  [Combinator] Warning: Possible circular dependency');
                const remaining = queries.filter(q => !executed.has(q.id));
                phase.queries = remaining;
                phase.parallel = false;
            }

            // Mark queries as executed
            phase.queries.forEach(q => executed.add(q.id));

            // Single query in phase doesn't need parallel execution
            if (phase.queries.length === 1) {
                phase.parallel = false;
            }

            phases.push(phase);
        }

        return phases;
    }

    /**
     * Execute queries in parallel
     */
    async executeParallel(queries, previousResults) {
        const executions = queries.map(async (query) => {
            const result = await this.executeQuery(query, previousResults);
            return { id: query.id, result };
        });

        const results = await Promise.all(executions);

        return results.reduce((acc, { id, result }) => {
            acc[id] = result;
            return acc;
        }, {});
    }

    /**
     * Execute a single query against Cube.js
     */
    async executeQuery(querySpec, previousResults) {
        const startTime = Date.now();

        try {
            // Resolve any references to previous results in filters
            const resolvedQuery = this.resolveQueryReferences(querySpec.query, previousResults);

            console.log(`  [Combinator] Executing query "${querySpec.id}": ${querySpec.purpose}`);

            // Execute against Cube.js
            const response = await this.cube.load(resolvedQuery);

            return {
                success: true,
                data: response.data || response,
                query: resolvedQuery,
                purpose: querySpec.purpose,
                duration: Date.now() - startTime,
                rowCount: Array.isArray(response.data) ? response.data.length : (response.length || 1)
            };

        } catch (error) {
            console.error(`  [Combinator] Query "${querySpec.id}" failed:`, error.message);
            return {
                success: false,
                error: error.message,
                query: querySpec.query,
                purpose: querySpec.purpose,
                duration: Date.now() - startTime
            };
        }
    }

    /**
     * Resolve references to previous query results (e.g., $q1.field)
     */
    resolveQueryReferences(query, previousResults) {
        const resolved = JSON.parse(JSON.stringify(query));

        if (resolved.filters) {
            resolved.filters = resolved.filters.map(filter => {
                if (Array.isArray(filter.values)) {
                    filter.values = filter.values.map(value => {
                        if (typeof value === 'string' && value.startsWith('$')) {
                            // Parse reference like $q1.customer_id
                            const match = value.match(/\$(\w+)\.(\w+)/);
                            if (match) {
                                const [, queryId, field] = match;
                                const prevResult = previousResults[queryId];
                                if (prevResult?.data && Array.isArray(prevResult.data)) {
                                    // Extract values from previous result
                                    const values = prevResult.data.map(row => {
                                        // Handle both full qualified and short field names
                                        return row[field] || row[Object.keys(row).find(k => k.endsWith(`.${field}`))] || row[Object.keys(row).find(k => k.includes(field))];
                                    }).filter(v => v != null);
                                    return values;
                                }
                            }
                        }
                        return value;
                    }).flat();
                }
                return filter;
            });
        }

        return resolved;
    }

    /**
     * Apply the combination strategy to merge results
     */
    async applyCombinationStrategy(strategy, results) {
        const strategyFn = this.strategies[strategy.type];
        if (!strategyFn) {
            console.warn(`  [Combinator] Unknown strategy: ${strategy.type}, using DIRECT`);
            return this.directStrategy(strategy, results, null);
        }

        let data = null;
        const operations = strategy.operations || [strategy];

        for (const operation of operations) {
            data = await strategyFn(operation, results, data);
        }

        return data;
    }

    // ========== Combination Strategies ==========

    /**
     * UNION: Combine rows from multiple results
     */
    unionStrategy(operation, results, currentData) {
        const inputs = operation.inputs || Object.keys(results);
        const combined = [];

        for (const id of inputs) {
            const result = results[id];
            if (result?.data && Array.isArray(result.data)) {
                // Add source identifier to each row
                const tagged = result.data.map(row => ({
                    ...row,
                    __source: id,
                    __purpose: result.purpose
                }));
                combined.push(...tagged);
            }
        }

        // If side-by-side presentation requested, return grouped
        if (operation.presentation === 'side_by_side') {
            return {
                type: 'side_by_side',
                datasets: inputs.map(id => ({
                    id,
                    purpose: results[id]?.purpose,
                    data: results[id]?.data || []
                }))
            };
        }

        return combined;
    }

    /**
     * JOIN: Merge results on a common key
     */
    joinStrategy(operation, results, currentData) {
        const inputs = operation.inputs || Object.keys(results).slice(0, 2);
        const [leftId, rightId] = inputs;
        const left = results[leftId]?.data || currentData || [];
        const right = results[rightId]?.data || [];
        const joinKey = operation.joinKey;

        if (!joinKey) {
            // Auto-detect join key
            console.warn('  [Combinator] JOIN: No join key specified, attempting auto-detect');
            return this.autoJoin(left, right);
        }

        // Build lookup map from right side
        const rightMap = new Map();
        for (const row of right) {
            const keyValue = this.getFieldValue(row, joinKey);
            if (keyValue != null) {
                if (!rightMap.has(keyValue)) {
                    rightMap.set(keyValue, []);
                }
                rightMap.get(keyValue).push(row);
            }
        }

        // Perform join
        const joined = [];
        for (const leftRow of left) {
            const keyValue = this.getFieldValue(leftRow, joinKey);
            const matches = rightMap.get(keyValue) || [{}];
            for (const rightRow of matches) {
                joined.push({ ...leftRow, ...rightRow });
            }
        }

        return joined;
    }

    /**
     * COMPUTE: Apply calculations across results
     */
    computeStrategy(operation, results, currentData) {
        const inputs = operation.inputs || Object.keys(results);
        const expression = operation.expression;
        const outputField = operation.outputField || 'computed';

        // If working with scalar values from separate queries
        if (inputs.length >= 2 && expression) {
            const values = {};
            for (const id of inputs) {
                const result = results[id];
                if (result?.data) {
                    if (Array.isArray(result.data) && result.data.length === 1) {
                        // Single row result - extract first numeric value
                        const row = result.data[0];
                        const numericValue = Object.values(row).find(v => typeof v === 'number');
                        values[id] = numericValue || 0;
                    } else if (typeof result.data === 'number') {
                        values[id] = result.data;
                    }
                }
            }

            // Evaluate expression
            try {
                const evaluated = this.evaluateExpression(expression, values);
                return [{
                    [outputField]: evaluated,
                    ...values,
                    __computation: expression
                }];
            } catch (e) {
                console.error('  [Combinator] COMPUTE evaluation error:', e.message);
                return [{ [outputField]: null, error: e.message }];
            }
        }

        // If working with array data, apply computation row by row
        const inputData = currentData || results[inputs[0]]?.data || [];
        if (!Array.isArray(inputData)) return inputData;

        return inputData.map(row => {
            const computed = { ...row };
            try {
                computed[outputField] = this.evaluateExpression(expression, row);
            } catch (e) {
                computed[outputField] = null;
            }
            return computed;
        });
    }

    /**
     * FILTER: Filter results based on condition
     */
    filterStrategy(operation, results, currentData) {
        const inputs = operation.inputs || Object.keys(results);
        let data = currentData || results[inputs[0]]?.data || [];

        if (!Array.isArray(data)) return data;

        // Apply filter operations
        for (const op of operation.operations || [operation]) {
            if (op.filter || op.filterExpression) {
                const filterExpr = op.filter || op.filterExpression;

                // Handle threshold from another query
                let threshold = null;
                if (op.thresholdFrom) {
                    const thresholdResult = results[op.thresholdFrom];
                    if (thresholdResult?.data?.[0]) {
                        threshold = Object.values(thresholdResult.data[0]).find(v => typeof v === 'number');
                    }
                }

                data = data.filter(row => {
                    try {
                        return this.evaluateFilter(filterExpr, row, threshold);
                    } catch (e) {
                        return true;
                    }
                });
            }

            if (op.aggregate) {
                // Apply meta-aggregation
                const aggField = op.outputField || 'result';
                switch (op.aggregate) {
                    case 'count':
                        return [{ [aggField]: data.length }];
                    case 'sum':
                        const sumField = op.field || Object.keys(data[0] || {}).find(k => typeof data[0][k] === 'number');
                        const sum = data.reduce((acc, row) => acc + (row[sumField] || 0), 0);
                        return [{ [aggField]: sum }];
                    case 'avg':
                        const avgField = op.field || Object.keys(data[0] || {}).find(k => typeof data[0][k] === 'number');
                        const avg = data.reduce((acc, row) => acc + (row[avgField] || 0), 0) / data.length;
                        return [{ [aggField]: avg }];
                }
            }
        }

        return data;
    }

    /**
     * RANK: Apply ranking within groups
     */
    rankStrategy(operation, results, currentData) {
        const inputs = operation.inputs || Object.keys(results);
        const data = currentData || results[inputs[0]]?.data || [];
        const config = operation.config || operation;
        const { groupBy, orderBy, order = 'desc', limit } = config;

        if (!Array.isArray(data) || data.length === 0) return data;

        // Detect fields if auto
        const actualGroupBy = groupBy === 'auto_detect'
            ? this.detectGroupByField(data)
            : groupBy;
        const actualOrderBy = orderBy === 'auto_detect'
            ? this.detectOrderByField(data)
            : orderBy;

        console.log(`  [Combinator] RANK: groupBy=${actualGroupBy}, orderBy=${actualOrderBy}, limit=${limit}`);

        // Group data
        const groups = new Map();
        for (const row of data) {
            const groupKey = actualGroupBy ? this.getFieldValue(row, actualGroupBy) : '__all__';
            if (!groups.has(groupKey)) {
                groups.set(groupKey, []);
            }
            groups.get(groupKey).push(row);
        }

        // Sort and limit each group
        const ranked = [];
        for (const [groupKey, groupData] of groups) {
            const sorted = groupData.sort((a, b) => {
                const aVal = this.getFieldValue(a, actualOrderBy) || 0;
                const bVal = this.getFieldValue(b, actualOrderBy) || 0;
                return order === 'desc' ? bVal - aVal : aVal - bVal;
            });

            const limited = limit ? sorted.slice(0, limit) : sorted;

            limited.forEach((row, idx) => {
                ranked.push({
                    ...row,
                    __rank: idx + 1,
                    __group: groupKey
                });
            });
        }

        return ranked;
    }

    /**
     * DIRECT: Return specific query result directly
     */
    directStrategy(operation, results, currentData) {
        const queryId = operation.useResult || operation.inputs?.[0] || Object.keys(results)[0];
        return results[queryId]?.data || currentData || [];
    }

    // ========== Helper Methods ==========

    /**
     * Get field value from row, handling qualified names
     */
    getFieldValue(row, field) {
        if (!row || !field) return null;

        // Direct match
        if (row[field] !== undefined) return row[field];

        // Try with common prefixes
        for (const key of Object.keys(row)) {
            if (key.endsWith(`.${field}`) || key.includes(field)) {
                return row[key];
            }
        }

        return null;
    }

    /**
     * Evaluate a mathematical expression
     */
    evaluateExpression(expression, values) {
        // Replace field references with values
        let evalExpr = expression;

        // Handle {field} syntax
        evalExpr = evalExpr.replace(/\{(\w+)\}/g, (_, field) => {
            return values[field] ?? 0;
        });

        // Handle query.field syntax
        evalExpr = evalExpr.replace(/(\w+)\.(\w+)/g, (match, query, field) => {
            if (values[query] !== undefined) {
                return values[query];
            }
            if (values[`${query}.${field}`] !== undefined) {
                return values[`${query}.${field}`];
            }
            return values[field] ?? values[query] ?? 0;
        });

        // Safe evaluation (basic math only)
        // In production, use a proper expression parser
        try {
            // Only allow numbers, operators, and parentheses
            if (/^[\d\s+\-*/().]+$/.test(evalExpr)) {
                return Function(`"use strict"; return (${evalExpr})`)();
            }
            return null;
        } catch (e) {
            return null;
        }
    }

    /**
     * Evaluate a filter expression
     */
    evaluateFilter(expression, row, threshold = null) {
        let evalExpr = expression;

        // Replace {THRESHOLD}
        if (threshold !== null) {
            evalExpr = evalExpr.replace(/\{THRESHOLD\}/g, threshold);
        }

        // Replace field references
        evalExpr = evalExpr.replace(/\{(\w+)\}/g, (_, field) => {
            return this.getFieldValue(row, field) ?? 0;
        });

        // Also try direct field names
        for (const [key, value] of Object.entries(row)) {
            const shortKey = key.split('.').pop();
            evalExpr = evalExpr.replace(new RegExp(`\\b${shortKey}\\b`, 'g'), value ?? 0);
        }

        // Safe evaluation
        try {
            if (/^[\d\s+\-*/<>=!&|().]+$/.test(evalExpr)) {
                return Function(`"use strict"; return (${evalExpr})`)();
            }
            return true;
        } catch (e) {
            return true;
        }
    }

    /**
     * Auto-detect join key between two datasets
     */
    autoJoin(left, right) {
        if (!left.length || !right.length) return left;

        const leftKeys = Object.keys(left[0]);
        const rightKeys = Object.keys(right[0]);

        // Find common key
        for (const lk of leftKeys) {
            const lkShort = lk.split('.').pop();
            for (const rk of rightKeys) {
                const rkShort = rk.split('.').pop();
                if (lkShort === rkShort && lkShort.includes('id')) {
                    return this.joinStrategy({ joinKey: lkShort }, { left: { data: left }, right: { data: right } }, null);
                }
            }
        }

        // No common key found - return left as is
        return left;
    }

    /**
     * Detect groupBy field from data
     */
    detectGroupByField(data) {
        if (!data.length) return null;
        const keys = Object.keys(data[0]);
        // Prefer category-like fields
        const categoryField = keys.find(k =>
            k.includes('category') || k.includes('territory') ||
            k.includes('region') || k.includes('type') || k.includes('group')
        );
        return categoryField || keys.find(k => typeof data[0][k] === 'string');
    }

    /**
     * Detect orderBy field from data
     */
    detectOrderByField(data) {
        if (!data.length) return null;
        const keys = Object.keys(data[0]);
        // Prefer numeric measure-like fields
        return keys.find(k => typeof data[0][k] === 'number');
    }
}

module.exports = { QueryCombinator };
