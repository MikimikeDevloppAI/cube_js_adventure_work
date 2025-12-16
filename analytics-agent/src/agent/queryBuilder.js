/**
 * Cube.js Query Builder Module
 * Constructs valid Cube.js queries from resolved intents
 */

/**
 * Map time filter strings to date ranges
 */
function resolveTimeRange(timeFilter) {
    if (!timeFilter) return null;

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    if (timeFilter.type === 'relative') {
        const from = timeFilter.from?.toLowerCase();

        switch (from) {
            case 'today':
                return [
                    now.toISOString().split('T')[0],
                    now.toISOString().split('T')[0]
                ];

            case 'yesterday':
                const yesterday = new Date(now);
                yesterday.setDate(yesterday.getDate() - 1);
                return [
                    yesterday.toISOString().split('T')[0],
                    yesterday.toISOString().split('T')[0]
                ];

            case 'this_week':
                const weekStart = new Date(now);
                weekStart.setDate(weekStart.getDate() - weekStart.getDay());
                return [
                    weekStart.toISOString().split('T')[0],
                    now.toISOString().split('T')[0]
                ];

            case 'last_week':
                const lastWeekEnd = new Date(now);
                lastWeekEnd.setDate(lastWeekEnd.getDate() - lastWeekEnd.getDay() - 1);
                const lastWeekStart = new Date(lastWeekEnd);
                lastWeekStart.setDate(lastWeekStart.getDate() - 6);
                return [
                    lastWeekStart.toISOString().split('T')[0],
                    lastWeekEnd.toISOString().split('T')[0]
                ];

            case 'this_month':
                return [
                    `${year}-${String(month + 1).padStart(2, '0')}-01`,
                    now.toISOString().split('T')[0]
                ];

            case 'last_month':
                const lastMonth = month === 0 ? 11 : month - 1;
                const lastMonthYear = month === 0 ? year - 1 : year;
                const lastDay = new Date(lastMonthYear, lastMonth + 1, 0).getDate();
                return [
                    `${lastMonthYear}-${String(lastMonth + 1).padStart(2, '0')}-01`,
                    `${lastMonthYear}-${String(lastMonth + 1).padStart(2, '0')}-${lastDay}`
                ];

            case 'this_quarter':
                const qStart = Math.floor(month / 3) * 3;
                return [
                    `${year}-${String(qStart + 1).padStart(2, '0')}-01`,
                    now.toISOString().split('T')[0]
                ];

            case 'last_quarter':
                const currentQ = Math.floor(month / 3);
                const lastQ = currentQ === 0 ? 3 : currentQ - 1;
                const lastQYear = currentQ === 0 ? year - 1 : year;
                const lastQStart = lastQ * 3;
                const lastQEnd = new Date(lastQYear, lastQStart + 3, 0);
                return [
                    `${lastQYear}-${String(lastQStart + 1).padStart(2, '0')}-01`,
                    lastQEnd.toISOString().split('T')[0]
                ];

            case 'this_year':
                return [
                    `${year}-01-01`,
                    now.toISOString().split('T')[0]
                ];

            case 'last_year':
                return [
                    `${year - 1}-01-01`,
                    `${year - 1}-12-31`
                ];

            case 'last_30_days':
                const thirtyDaysAgo = new Date(now);
                thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                return [
                    thirtyDaysAgo.toISOString().split('T')[0],
                    now.toISOString().split('T')[0]
                ];

            case 'last_90_days':
                const ninetyDaysAgo = new Date(now);
                ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
                return [
                    ninetyDaysAgo.toISOString().split('T')[0],
                    now.toISOString().split('T')[0]
                ];

            default:
                return null;
        }
    } else if (timeFilter.type === 'absolute') {
        return [timeFilter.from, timeFilter.to || timeFilter.from];
    }

    return null;
}

/**
 * Get the appropriate time dimension for a cube
 */
function getTimeDimension(cubeName) {
    const timeDimensions = {
        sales_orders: 'sales_orders.order_date',
        sales_order_details: 'sales_order_details.order_id', // Uses join
        sales_analytics: 'sales_analytics.sales_orders_order_date',
        purchase_orders: 'purchase_orders.order_date',
        purchasing_analytics: 'purchasing_analytics.purchase_orders_order_date',
        work_orders: 'work_orders.start_date',
        production_analytics: 'production_analytics.work_orders_start_date',
        employees: 'employees.hire_date',
        hr_analytics: 'hr_analytics.employees_hire_date'
    };

    return timeDimensions[cubeName] || 'sales_analytics.sales_orders_order_date';
}

/**
 * Build a Cube.js query from resolved intent
 * @param {Object} resolved - Resolved intent from resolver module
 * @returns {Object} Valid Cube.js query object
 */
function buildCubeQuery(resolved) {
    const query = {
        measures: [],
        dimensions: [],
        filters: [],
        segments: []
    };

    // 1. Add measures
    if (resolved.measures && resolved.measures.length > 0) {
        query.measures = resolved.measures.map(m => m.fullName);
    }

    // 2. Add dimensions
    if (resolved.dimensions && resolved.dimensions.length > 0) {
        query.dimensions = resolved.dimensions.map(d => d.fullName);
    }

    // 3. Add segments
    if (resolved.segments && resolved.segments.length > 0) {
        query.segments = resolved.segments.map(s => s.fullName);
    }

    // 4. Add time dimension if time filter exists
    if (resolved.timeFilter) {
        const dateRange = resolveTimeRange(resolved.timeFilter);

        if (dateRange) {
            // Determine which cube's time dimension to use
            const primaryCube = resolved.measures[0]?.cubeName || 'sales_orders';
            const timeDimension = getTimeDimension(primaryCube);

            query.timeDimensions = [{
                dimension: timeDimension,
                dateRange: dateRange,
                granularity: resolved.timeFilter.granularity || null
            }];
        }
    }

    // 5. Add entity filters
    if (resolved.entities && resolved.entities.length > 0) {
        for (const entity of resolved.entities) {
            // Determine the filter dimension based on entity category
            const filterDimension = getEntityFilterDimension(entity);

            if (filterDimension) {
                query.filters.push({
                    member: filterDimension,
                    operator: 'contains',
                    values: [entity.name]
                });
            }
        }
    }

    // 6. Add explicit filters (both dimension and measure filters)
    // Cube.js will translate dimension filters to WHERE and measure filters to HAVING
    if (resolved.filters && resolved.filters.length > 0) {
        for (const filter of resolved.filters) {
            const operator = mapOperator(filter.operator);
            // Use 'member' if already resolved, otherwise use 'field' for backward compatibility
            const member = filter.member || filter.field;
            // Use 'values' array if already resolved, otherwise wrap 'value' in array
            const values = filter.values || [String(filter.value)];

            query.filters.push({
                member: member,
                operator: operator,
                values: values
            });

            // Log measure filters for debugging
            if (filter.isMeasureFilter) {
                console.log(`  Adding HAVING filter: ${member} ${operator} ${values.join(', ')}`);
            }
        }
    }

    // 7. Add default limit
    query.limit = 1000;

    // 8. Order by first measure descending (for better results)
    if (query.measures.length > 0 && query.dimensions.length > 0) {
        query.order = {
            [query.measures[0]]: 'desc'
        };
    }

    return query;
}

/**
 * Get the filter dimension for an entity category
 */
function getEntityFilterDimension(entity) {
    const categoryDimensions = {
        products: 'products.name',
        categories: 'product_categories.category_name',
        subcategories: 'product_categories.subcategory_name',
        vendors: 'vendors.name',
        territories: 'territories.name',
        departments: 'departments.name',
        locations: 'locations.name'
    };

    return categoryDimensions[entity.category] || null;
}

/**
 * Map filter operators to Cube.js operators
 */
function mapOperator(operator) {
    const operatorMap = {
        equals: 'equals',
        eq: 'equals',
        contains: 'contains',
        like: 'contains',
        gt: 'gt',
        greater: 'gt',
        gte: 'gte',
        lt: 'lt',
        less: 'lt',
        lte: 'lte',
        notEquals: 'notEquals',
        ne: 'notEquals'
    };

    return operatorMap[operator] || 'equals';
}

/**
 * Validate and fix common query issues
 */
function validateQuery(query) {
    const validated = { ...query };

    // Ensure at least one measure
    if (!validated.measures || validated.measures.length === 0) {
        validated.measures = ['sales_orders.total_revenue'];
    }

    // Clean up filters - remove invalid ones
    if (validated.filters && validated.filters.length > 0) {
        validated.filters = validated.filters.filter(f => {
            // Filter must have a member with a cube prefix (contains '.')
            if (!f.member || !f.member.includes('.')) {
                // Check for limit filters (e.g., "top 5")
                if (f.member === 'limit' && f.values && f.values.length > 0) {
                    const limitValue = parseInt(f.values[0], 10);
                    if (!isNaN(limitValue) && limitValue > 0) {
                        validated.limit = limitValue;
                    }
                }
                return false; // Remove invalid filter
            }
            return true;
        });
    }

    // Handle mutually exclusive segments and dimension/segment conflicts
    // Map segments to dimensions that can be used for comparison
    const exclusiveSegmentGroups = [
        {
            segments: ['online_channel', 'offline_channel'],
            dimension: 'is_online_order',
            fullDimension: 'sales_analytics.sales_orders_is_online_order'
        },
        { segments: ['high_value', 'small_orders'], dimension: null, fullDimension: null }
    ];

    if (validated.segments && validated.segments.length > 0) {
        for (const group of exclusiveSegmentGroups) {
            const matchingSegments = validated.segments.filter(s =>
                group.segments.some(g => s.toLowerCase().includes(g))
            );

            // Check if dimension is already present
            const hasDimension = group.dimension && validated.dimensions?.some(d =>
                d.toLowerCase().includes(group.dimension)
            );

            // If we have multiple exclusive segments (compare intent), use dimension instead
            if (matchingSegments.length > 1 && group.fullDimension) {
                // Remove ALL matching segments
                validated.segments = validated.segments.filter(s => !matchingSegments.includes(s));

                // Add the comparison dimension if not present
                if (!hasDimension) {
                    validated.dimensions = validated.dimensions || [];
                    validated.dimensions.push(group.fullDimension);
                    console.log(`  Info: Converted compare segments [${matchingSegments.join(', ')}] to dimension ${group.fullDimension}`);
                }
            }
            // If dimension is present, remove related segments
            else if (hasDimension && matchingSegments.length > 0) {
                validated.segments = validated.segments.filter(s => !matchingSegments.includes(s));
                console.log(`  Info: Removed segments [${matchingSegments.join(', ')}] - dimension ${group.dimension} handles comparison`);
            }
            // Otherwise if multiple exclusive segments without dimension support, keep only the first
            else if (matchingSegments.length > 1) {
                const toRemove = matchingSegments.slice(1);
                validated.segments = validated.segments.filter(s => !toRemove.includes(s));
                console.log(`  Warning: Removed mutually exclusive segments: ${toRemove.join(', ')}`);
            }
        }
    }

    // Remove empty arrays
    if (validated.dimensions?.length === 0) delete validated.dimensions;
    if (validated.filters?.length === 0) delete validated.filters;
    if (validated.segments?.length === 0) delete validated.segments;
    if (validated.timeDimensions?.length === 0) delete validated.timeDimensions;

    return validated;
}

module.exports = {
    buildCubeQuery,
    validateQuery,
    resolveTimeRange
};
