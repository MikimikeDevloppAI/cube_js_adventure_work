/**
 * Natural Language Parser Module
 * Uses Anthropic Claude to parse user questions into structured intents
 */

const Anthropic = require('@anthropic-ai/sdk');
require('dotenv').config();

const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY
});

// Schema summary for context (will be loaded from embeddings)
const SCHEMA_CONTEXT = `
Available Analytics Cubes:
- sales_orders: Sales order transactions (measures: total_revenue, order_count, avg_order_value, late_orders, on_time_orders, high_value_orders)
- sales_order_details: Line item details (measures: units_sold, line_total, discount_amount)
- customers: Customer master data (measures: customer_count)
- products: Product catalog (measures: product_count, avg_list_price)
- product_categories: Product category hierarchy
- territories: Sales territories (measures: territory_count)
- vendors: Supplier master data (measures: vendor_count, avg_credit_rating, high_risk_vendor_count)
- purchase_orders: Procurement transactions (measures: total_spend, po_count, avg_po_value, total_received_qty, total_rejected_qty)
- work_orders: Manufacturing work orders (measures: production_volume, stocked_qty, scrapped_qty, work_order_count, avg_cycle_time_days)
- inventory: Stock levels (measures: total_quantity, distinct_products, locations_used)
- employees: HR data (measures: headcount, avg_vacation_hours, avg_sick_leave_hours)
- departments: Organization structure (measures: department_count)

Key Segments (filters):
- sales_orders: shipped_orders, active_orders, problem_orders, online_channel, offline_channel, high_value, small_orders, delayed_shipping
- work_orders: on_time_production, late_production, perfect_quality, quality_issues, high_scrap_rate, large_batches
- purchase_orders: completed_orders, pending_orders, approved_orders, high_value_purchases, with_rejections, perfect_delivery
- vendors: active_vendors, inactive_vendors, premium_vendors, reliable_vendors, risky_vendors, preferred_vendors

Common Dimensions:
- Time: order_date, ship_date, due_date, start_date, end_date, hire_date
- Product: name, product_number, color, size, category_name, subcategory_name
- Geographic: territory_name, country_region_code, territory_group
- Status: status_label, is_online_order, is_active
`;

/**
 * Parse a natural language question into structured intent
 * @param {string} question - User's question in any language
 * @param {Object} options - Optional parsing options
 * @param {Array} options.entityHints - Pre-resolved entities from vector search
 * @returns {Object} Parsed intent with metrics, entities, dimensions, etc.
 */
async function parseQuestion(question, options = {}) {
    const { entityHints = [] } = options;

    // Build entity hints context if provided
    let entityContext = '';
    if (entityHints.length > 0) {
        entityContext = `\n\nPRE-RESOLVED ENTITIES (use these exact names):
${entityHints.map(e => `- "${e.originalText || e.original}" → "${e.resolved}" (${e.category}, confidence: ${(e.confidence * 100).toFixed(0)}%)`).join('\n')}

When you see these terms in the question, use the resolved names in your output.`;
    }
    const systemPrompt = `You are a semantic parser for an analytics system based on AdventureWorks database.
Your job is to analyze user questions (in any language) and extract structured information.

${SCHEMA_CONTEXT}${entityContext}

Rules:
1. Extract the user's intent: query (get data), compare (compare metrics/entities), trend (time series), explain (describe what something is)
2. Identify metrics/measures the user wants (use exact measure names from schema)
3. Identify specific entities mentioned (product names, vendor names, territory names, etc.)
4. Identify grouping dimensions (how to break down the data)
5. Identify time filters if mentioned
6. Identify applicable segments based on context
7. Detect the language of the question
8. IMPORTANT: Identify filters on aggregated values (HAVING-style filters):
   - "customers who ordered more than X times" → filter on order_count measure with isMeasureFilter=true
   - "products with revenue greater than $Y" → filter on revenue measure with isMeasureFilter=true
   - "territories with more than Z orders" → filter on order_count measure with isMeasureFilter=true
   - These are different from dimension filters like "products where name contains 'bike'"

CRITICAL - Use these EXACT dimension names in the dimensions array:
- For products: "product" or "product_name"
- For categories: "category" or "product_category"
- For subcategories: "subcategory"
- For territories: "territory" or "territory_name"
- For vendors: "vendor" or "vendor_name"
- For order status: "status" or "order_status"
- For dates: "order_date" or "date"
- For individual customers (when counting per customer, filtering by order count, etc.): "customer_id"
- For customer types/segments: "customer_type"
- For departments: "department"

Important:
- Use snake_case for all field names (e.g., total_revenue not totalRevenue)
- For time filters, use ISO date format or relative terms like "last_month", "this_year"
- If the user asks about "risky vendors" or similar, include the appropriate segment
- Translate business terms to technical: "chiffre d'affaires" = total_revenue, "commandes" = order_count
- When user says "by product" or "per product", add "product" to dimensions array
- When user says "by category", add "category" to dimensions array`;

    const userPrompt = `Parse this analytics question and return a JSON object:

Question: "${question}"

Return ONLY valid JSON with this structure (no markdown, no explanation):
{
    "intent": "query|compare|trend|explain",
    "metrics": ["measure_name1", "measure_name2"],
    "entities": ["specific entity names mentioned"],
    "dimensions": ["dimension_name1"],
    "timeFilter": {
        "type": "absolute|relative",
        "from": "2024-01-01 or last_month",
        "to": "2024-12-31 or null",
        "granularity": "day|week|month|quarter|year"
    },
    "segments": ["segment_name1"],
    "filters": [
        {
            "field": "field_name",
            "operator": "equals|contains|gt|lt|gte|lte",
            "value": "value",
            "isMeasureFilter": false
        }
    ],
    "language": "en|fr|es|de|etc",
    "originalQuestion": "the original question"
}`;

    try {
        const response = await anthropic.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            messages: [
                { role: 'user', content: userPrompt }
            ],
            system: systemPrompt
        });

        // Extract JSON from response
        const content = response.content[0].text;

        // Try to parse JSON, handling potential markdown code blocks
        let jsonStr = content;
        if (content.includes('```')) {
            const match = content.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (match) {
                jsonStr = match[1].trim();
            }
        }

        const parsed = JSON.parse(jsonStr);
        parsed.originalQuestion = question;

        return parsed;
    } catch (error) {
        console.error('Error parsing question:', error.message);

        // Return a basic fallback structure
        return {
            intent: 'query',
            metrics: [],
            entities: [],
            dimensions: [],
            timeFilter: null,
            segments: [],
            filters: [],
            language: 'en',
            originalQuestion: question,
            error: error.message
        };
    }
}

/**
 * Detect language of text (simple implementation)
 */
function detectLanguage(text) {
    // Common French words
    if (/\b(quel|quels|quelle|quelles|combien|est-ce|sont|pour|dans|avec|les|des|une|aux)\b/i.test(text)) {
        return 'fr';
    }
    // Common Spanish words
    if (/\b(qué|cuál|cuáles|cuánto|cuántos|dónde|cómo|por qué|los|las|una|unos)\b/i.test(text)) {
        return 'es';
    }
    // Common German words
    if (/\b(was|wie|wer|welche|welcher|warum|wieviel|die|der|das|einen|eine)\b/i.test(text)) {
        return 'de';
    }
    return 'en';
}

module.exports = {
    parseQuestion,
    detectLanguage
};
