/**
 * Cube.js Knowledge Base - All rules and limitations the LLM must know
 *
 * This file contains comprehensive rules about Cube.js query capabilities
 * and limitations that the LLM uses for intelligent query decomposition.
 */

const CUBEJS_RULES = {
    // Rule 1: Cross-Cube Join Limitations
    crossCubeJoins: {
        id: 'CROSS_CUBE',
        rule: "Cannot query measures/dimensions from cubes without defined join paths",
        detect: [
            "Question requires data from multiple business domains",
            "Measures from Sales + Production in same query",
            "Measures from Purchasing + HR in same query",
            "Any combination of unrelated cubes"
        ],
        solution: "Execute separate queries per domain, combine with UNION or present side-by-side",
        validJoinPaths: {
            // Sales domain - all joinable via sales_analytics view
            sales_analytics: {
                cubes: ["sales_orders", "sales_order_details", "customers", "territories", "products", "product_categories"],
                description: "Sales transactions with customer, territory, and product details"
            },
            // Purchasing domain
            purchasing_analytics: {
                cubes: ["purchase_orders", "vendors"],
                description: "Purchase orders with vendor information"
            },
            // Production domain
            production_analytics: {
                cubes: ["work_orders", "products", "product_categories"],
                description: "Manufacturing work orders with product details"
            },
            // HR domain
            hr_analytics: {
                cubes: ["employees", "departments"],
                description: "Employee data with department information"
            },
            // Inventory domain
            inventory_analytics: {
                cubes: ["inventory", "products", "product_categories", "locations"],
                description: "Stock levels with product and location details"
            }
        },
        examples: [
            {
                question: "Compare sales revenue by territory with vendor count by credit rating",
                limitation: "sales_analytics and purchasing_analytics have no join path",
                decomposition: {
                    type: "PARALLEL",
                    queries: [
                        { id: "sales", view: "sales_analytics", measures: ["total_revenue"], dimensions: ["territory_name"] },
                        { id: "vendors", view: "purchasing_analytics", measures: ["vendor_count"], dimensions: ["credit_rating_label"] }
                    ],
                    combination: { type: "UNION", presentation: "side_by_side" }
                }
            }
        ]
    },

    // Rule 2: HAVING Clause on Measures
    havingLimitations: {
        id: 'HAVING',
        rule: "Simple HAVING filters on measures work, but dynamic thresholds (comparing to averages, other measures) require multiple queries",
        detect: [
            "Filter value is 'average', 'median', 'above average'",
            "Comparing to another measure's result",
            "Dynamic threshold based on calculation",
            "Percentile-based filtering"
        ],
        solution: "Query 1: Calculate threshold. Query 2: Get data with static filter. Combine: Apply filter in JS",
        simpleHavingWorks: [
            "Customers with more than 5 orders",
            "Products with revenue > $10000",
            "Territories with order count >= 100"
        ],
        complexHavingNeedsDecomposition: [
            "Customers with above average orders",
            "Products with revenue above category average",
            "Top performers (above median)"
        ],
        examples: [
            {
                question: "Show products with revenue above the average product revenue",
                limitation: "Need to calculate average first, then filter",
                decomposition: {
                    type: "SEQUENTIAL",
                    queries: [
                        { id: "avg", purpose: "Calculate average revenue", measures: ["avg_product_revenue"] },
                        { id: "products", purpose: "Get all products with revenue", measures: ["revenue"], dimensions: ["product_name"] }
                    ],
                    combination: {
                        type: "FILTER",
                        expression: "{revenue} > {THRESHOLD_FROM_avg}"
                    }
                }
            }
        ]
    },

    // Rule 3: Nested Aggregations
    nestedAggregations: {
        id: 'NESTED_AGG',
        rule: "Cannot compute aggregate of aggregates (COUNT of COUNTs, AVG of SUMs) in single query",
        detect: [
            "How many X have more than Y",
            "Count of groups where aggregate > value",
            "Number of categories with total > threshold",
            "Average of averages across groups"
        ],
        solution: "Query 1: Get base aggregation by dimension. Post-process: Apply meta-aggregation in JavaScript",
        patterns: [
            { pattern: /how many .* have (more than|greater than|over|at least)/i, type: "count_of_filtered" },
            { pattern: /number of .* (with|where) .* (>|more|greater|less|fewer)/i, type: "count_of_filtered" },
            { pattern: /count.* (territories|customers|products|categories).* (with|having)/i, type: "count_of_filtered" },
            { pattern: /average of .* per/i, type: "avg_of_aggs" }
        ],
        examples: [
            {
                question: "How many customers ordered more than 5 times?",
                limitation: "Need COUNT of customers WHERE order_count > 5",
                decomposition: {
                    type: "SEQUENTIAL",
                    queries: [
                        { id: "q1", purpose: "Get order count per customer", measures: ["order_count"], dimensions: ["customer_id"] }
                    ],
                    combination: {
                        type: "FILTER",
                        operations: [
                            { filter: "order_count > 5" },
                            { aggregate: "count", outputField: "customer_count" }
                        ]
                    }
                }
            },
            {
                question: "How many territories have more than 100 orders?",
                limitation: "Need COUNT of territories WHERE order_count > 100",
                decomposition: {
                    type: "SEQUENTIAL",
                    queries: [
                        { id: "q1", measures: ["order_count"], dimensions: ["territory_name"] }
                    ],
                    combination: {
                        type: "FILTER",
                        operations: [
                            { filter: "order_count > 100" },
                            { aggregate: "count", outputField: "territory_count" }
                        ]
                    }
                }
            }
        ]
    },

    // Rule 4: Time Period Comparisons
    timeComparisons: {
        id: 'TIME_COMPARE',
        rule: "Year-over-year, month-over-month, and period comparisons require separate queries per time period",
        detect: [
            "year over year", "yoy", "y/y",
            "month over month", "mom", "m/m",
            "quarter over quarter", "qoq",
            "compared to last year/month/quarter",
            "vs previous period",
            "growth from X to Y",
            "change between periods"
        ],
        solution: "Execute parallel queries for each time period, then compute growth/change in combinator",
        timeRanges: {
            "this year": "Current calendar year",
            "last year": "Previous calendar year",
            "this month": "Current month",
            "last month": "Previous month",
            "this quarter": "Current quarter",
            "last quarter": "Previous quarter",
            "last 30 days": "Rolling 30 days",
            "last 90 days": "Rolling 90 days"
        },
        examples: [
            {
                question: "What is the revenue growth this year compared to last year?",
                decomposition: {
                    type: "PARALLEL",
                    queries: [
                        { id: "this_year", measures: ["total_revenue"], timeDimensions: [{ dimension: "order_date", dateRange: "this year" }] },
                        { id: "last_year", measures: ["total_revenue"], timeDimensions: [{ dimension: "order_date", dateRange: "last year" }] }
                    ],
                    combination: {
                        type: "COMPUTE",
                        expression: "((this_year.total_revenue - last_year.total_revenue) / last_year.total_revenue) * 100",
                        outputField: "growth_percentage"
                    }
                }
            },
            {
                question: "Compare monthly revenue this year vs last year",
                decomposition: {
                    type: "PARALLEL",
                    queries: [
                        { id: "this_year", measures: ["total_revenue"], timeDimensions: [{ dimension: "order_date", dateRange: "this year", granularity: "month" }] },
                        { id: "last_year", measures: ["total_revenue"], timeDimensions: [{ dimension: "order_date", dateRange: "last year", granularity: "month" }] }
                    ],
                    combination: {
                        type: "JOIN",
                        joinKey: "month_number",
                        computeFields: [
                            { name: "growth", expression: "((this_year - last_year) / last_year) * 100" }
                        ]
                    }
                }
            }
        ]
    },

    // Rule 5: Top-N Per Group (Ranking)
    topNPerGroup: {
        id: 'RANK',
        rule: "Getting Top N items within each group (e.g., top 3 products per category) requires post-processing",
        detect: [
            "top X per category/territory/group",
            "best X in each",
            "bottom X per group",
            "worst performers per region",
            "rank within groups"
        ],
        solution: "Query all data ordered by metric, then partition and limit in JavaScript",
        examples: [
            {
                question: "Show me the top 3 products by revenue in each category",
                decomposition: {
                    type: "SINGLE",
                    queries: [
                        {
                            id: "q1",
                            measures: ["line_total"],
                            dimensions: ["products_name", "categories_name"],
                            order: { "line_total": "desc" }
                        }
                    ],
                    combination: {
                        type: "RANK",
                        config: {
                            groupBy: "categories_name",
                            orderBy: "line_total",
                            order: "desc",
                            limit: 3
                        }
                    }
                }
            }
        ]
    },

    // Rule 6: Existence-Based Filtering Across Cubes
    existenceFiltering: {
        id: 'EXISTENCE',
        rule: "Filtering by existence in another table (e.g., 'customers who bought product X') requires two-step query",
        detect: [
            "customers who (bought|ordered|purchased)",
            "products that were (ordered|sold) by",
            "vendors who supplied",
            "employees who worked on"
        ],
        solution: "Query 1: Get qualifying IDs. Query 2: Main query with ID filter",
        examples: [
            {
                question: "Revenue from customers who ordered Road Bikes",
                decomposition: {
                    type: "SEQUENTIAL",
                    queries: [
                        {
                            id: "q1",
                            purpose: "Get customer IDs who ordered Road Bikes",
                            dimensions: ["customer_id"],
                            filters: [{ member: "category_name", operator: "equals", values: ["Road Bikes"] }]
                        },
                        {
                            id: "q2",
                            purpose: "Get revenue for those customers",
                            measures: ["total_revenue"],
                            filters: [{ member: "customer_id", operator: "in", values: "$q1.customer_id" }]
                        }
                    ],
                    combination: { type: "DIRECT", useResult: "q2" }
                }
            }
        ]
    },

    // Rule 7: Multiple Aggregation Functions on Same Field
    multipleAggregations: {
        id: 'MULTI_AGG',
        rule: "Multiple different aggregations (SUM and AVG) on same field are separate measures in Cube.js",
        detect: [
            "total and average",
            "sum and count",
            "min and max"
        ],
        solution: "Include all required measures in single query - Cube.js handles this natively",
        note: "This is NOT a limitation - Cube.js supports multiple measures. Just include all needed measures."
    }
};

/**
 * Available views in the AdventureWorks Cube.js model
 * Views are pre-joined cubes that prevent join path errors
 */
const AVAILABLE_VIEWS = {
    sales_analytics: {
        description: "Sales transactions with full customer, territory, product, and category context",
        rootCube: "sales_order_details",
        includes: ["sales_orders", "customers", "territories", "products", "product_categories"],
        measures: [
            "order_count", "total_revenue", "avg_order_value", "units_sold", "line_total",
            "on_time_orders", "late_orders", "high_value_orders", "online_orders"
        ],
        dimensions: [
            "customer_id", "customer_type", "territory_name", "region_group",
            "product_name", "category_name", "subcategory_name",
            "order_date", "ship_date", "status_label"
        ]
    },
    purchasing_analytics: {
        description: "Purchase orders with vendor information",
        rootCube: "purchase_orders",
        includes: ["vendors"],
        measures: ["total_spend", "po_count", "avg_po_value", "vendor_count"],
        dimensions: ["vendor_name", "credit_rating_label", "order_date"]
    },
    production_analytics: {
        description: "Manufacturing work orders with product details",
        rootCube: "work_orders",
        includes: ["products", "product_categories"],
        measures: ["production_volume", "work_order_count", "scrap_rate", "yield_rate"],
        dimensions: ["product_name", "category_name", "start_date", "end_date"]
    },
    hr_analytics: {
        description: "Employee information with department structure",
        rootCube: "employees",
        includes: ["departments"],
        measures: ["headcount", "avg_vacation_hours", "avg_sick_leave_hours"],
        dimensions: ["job_title", "department_name", "hire_date", "gender"]
    },
    inventory_analytics: {
        description: "Stock levels with product and location details",
        rootCube: "inventory",
        includes: ["products", "product_categories"],
        measures: ["total_quantity", "inventory_value", "stockout_count", "low_stock_count"],
        dimensions: ["product_name", "category_name", "location_name", "shelf", "bin"]
    }
};

/**
 * Generate the LLM prompt for query decomposition
 */
function generateDecomposerPrompt() {
    return `You are a Cube.js query decomposition expert. Your job is to analyze user questions and determine if they can be executed as a single query or need to be decomposed into multiple queries.

## CRITICAL CUBE.JS LIMITATIONS

${JSON.stringify(CUBEJS_RULES, null, 2)}

## AVAILABLE VIEWS (Use these instead of base cubes!)

${JSON.stringify(AVAILABLE_VIEWS, null, 2)}

## ANALYSIS STEPS

1. **Identify Required Data**: What measures, dimensions, and filters does the question need?

2. **Check Domain Compatibility**: Are all required elements in the same view/domain?
   - If YES → Single query possible
   - If NO → Must decompose by domain

3. **Check for Complex Patterns**:
   - Nested aggregation (count of counts)? → SEQUENTIAL with post-processing
   - Time comparison (YoY, MoM)? → PARALLEL queries per period
   - Top-N per group? → Single query + RANK post-processing
   - Dynamic threshold (above average)? → SEQUENTIAL: threshold first, then filter

4. **Determine Execution Strategy**:
   - SINGLE: Query can execute as-is
   - SEQUENTIAL: Queries depend on each other (q2 needs q1's results)
   - PARALLEL: Independent queries that run simultaneously
   - HYBRID: Mix of parallel and sequential

## OUTPUT FORMAT

Return ONLY valid JSON:
{
    "analysis": {
        "limitations_detected": ["CROSS_CUBE", "NESTED_AGG", etc.],
        "can_execute_directly": true/false,
        "reasoning": "Brief explanation"
    },
    "plan": {
        "type": "SINGLE|SEQUENTIAL|PARALLEL|HYBRID",
        "queries": [
            {
                "id": "q1",
                "purpose": "What this query retrieves",
                "dependsOn": [],
                "query": {
                    "measures": ["view.measure_name"],
                    "dimensions": ["view.dimension_name"],
                    "filters": [],
                    "timeDimensions": [],
                    "segments": [],
                    "order": {},
                    "limit": 1000
                }
            }
        ],
        "combinationStrategy": {
            "type": "UNION|JOIN|COMPUTE|FILTER|RANK|DIRECT",
            "operations": []
        }
    }
}`;
}

/**
 * Detect which limitations apply to a parsed intent
 */
function detectLimitations(parsedIntent, schemaInfo) {
    const limitations = [];
    const originalQuestion = parsedIntent.originalQuestion?.toLowerCase() || '';

    // Check for cross-cube issues
    const requiredCubes = new Set();
    // This would be populated from schema resolution
    if (requiredCubes.size > 1) {
        limitations.push('CROSS_CUBE');
    }

    // Check for nested aggregations
    const nestedPatterns = CUBEJS_RULES.nestedAggregations.patterns;
    for (const { pattern } of nestedPatterns) {
        if (pattern.test(originalQuestion)) {
            limitations.push('NESTED_AGG');
            break;
        }
    }

    // Check for time comparisons
    const timeKeywords = CUBEJS_RULES.timeComparisons.detect;
    for (const keyword of timeKeywords) {
        if (originalQuestion.includes(keyword.toLowerCase())) {
            limitations.push('TIME_COMPARE');
            break;
        }
    }

    // Check for top-N per group
    const rankKeywords = CUBEJS_RULES.topNPerGroup.detect;
    for (const keyword of rankKeywords) {
        if (originalQuestion.includes(keyword.toLowerCase())) {
            limitations.push('RANK');
            break;
        }
    }

    // Check for dynamic HAVING
    const havingKeywords = ['above average', 'below average', 'median', 'percentile'];
    for (const keyword of havingKeywords) {
        if (originalQuestion.includes(keyword)) {
            limitations.push('HAVING');
            break;
        }
    }

    // Check for existence filtering
    const existencePatterns = CUBEJS_RULES.existenceFiltering.detect;
    for (const pattern of existencePatterns) {
        if (originalQuestion.includes(pattern.toLowerCase())) {
            limitations.push('EXISTENCE');
            break;
        }
    }

    return limitations;
}

module.exports = {
    CUBEJS_RULES,
    AVAILABLE_VIEWS,
    generateDecomposerPrompt,
    detectLimitations
};
