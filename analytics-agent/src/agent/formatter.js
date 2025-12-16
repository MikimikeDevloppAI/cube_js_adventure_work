/**
 * Response Formatter Module
 * Formats Cube.js query results into natural language responses
 */

const Anthropic = require('@anthropic-ai/sdk');
require('dotenv').config();

const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY
});

/**
 * Format numbers for display
 */
function formatNumber(value, type = 'number') {
    if (value === null || value === undefined) return 'N/A';

    const num = parseFloat(value);
    if (isNaN(num)) return value;

    // Currency formatting
    if (type === 'currency' || (typeof value === 'string' && value.includes('$'))) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(num);
    }

    // Percentage
    if (type === 'percentage') {
        return `${(num * 100).toFixed(1)}%`;
    }

    // Large numbers
    if (num >= 1000000) {
        return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
        return `${(num / 1000).toFixed(1)}K`;
    }

    // Decimals
    if (num % 1 !== 0) {
        return num.toFixed(2);
    }

    return num.toLocaleString();
}

/**
 * Get the language name for response
 */
function getLanguageName(code) {
    const languages = {
        en: 'English',
        fr: 'French',
        es: 'Spanish',
        de: 'German',
        it: 'Italian',
        pt: 'Portuguese'
    };
    return languages[code] || 'English';
}

/**
 * Simple formatter for when Claude is not available
 */
function simpleFormat(data, resolved, language = 'en') {
    if (!data || data.length === 0) {
        const noDataMessages = {
            en: 'No data found for your query.',
            fr: 'Aucune donnée trouvée pour votre requête.',
            es: 'No se encontraron datos para su consulta.',
            de: 'Keine Daten für Ihre Anfrage gefunden.'
        };
        return noDataMessages[language] || noDataMessages.en;
    }

    // Single value result
    if (data.length === 1 && (!resolved.dimensions || resolved.dimensions.length === 0)) {
        const row = data[0];
        const measures = resolved.measures || [];
        const parts = [];

        for (const measure of measures) {
            const key = measure.fullName;
            const value = row[key];
            const formatted = formatNumber(value, getMeasureType(measure.name));
            parts.push(`${measure.displayName || measure.name}: ${formatted}`);
        }

        return parts.join('\n');
    }

    // Multiple rows - create a summary
    const lines = [];
    const dimensions = resolved.dimensions || [];
    const measures = resolved.measures || [];

    // Header
    if (dimensions.length > 0) {
        lines.push(`Results by ${dimensions.map(d => d.displayName || d.name).join(', ')}:\n`);
    }

    // Limit to top 10 for readability
    const displayData = data.slice(0, 10);

    for (const row of displayData) {
        const dimValues = dimensions.map(d => row[d.fullName] || 'Unknown').join(' - ');
        const measureValues = measures.map(m => {
            const value = row[m.fullName];
            return formatNumber(value, getMeasureType(m.name));
        }).join(', ');

        if (dimValues) {
            lines.push(`• ${dimValues}: ${measureValues}`);
        } else {
            lines.push(`• ${measureValues}`);
        }
    }

    if (data.length > 10) {
        lines.push(`\n... and ${data.length - 10} more results`);
    }

    return lines.join('\n');
}

/**
 * Determine measure type for formatting
 */
function getMeasureType(measureName) {
    if (measureName.includes('revenue') || measureName.includes('total') ||
        measureName.includes('spend') || measureName.includes('price') ||
        measureName.includes('cost') || measureName.includes('amount') ||
        measureName.includes('value')) {
        return 'currency';
    }
    if (measureName.includes('rate') || measureName.includes('percentage') ||
        measureName.includes('pct')) {
        return 'percentage';
    }
    return 'number';
}

/**
 * Format query results into natural language using Claude
 * @param {Array} data - Query results from Cube.js
 * @param {Object} resolved - Resolved intent with context
 * @param {string} language - Target language code
 * @returns {string} Natural language response
 */
async function formatResponse(data, resolved, language = 'en') {
    // If no API key or simple query, use simple formatter
    if (!process.env.ANTHROPIC_API_KEY || !data || data.length === 0) {
        return simpleFormat(data, resolved, language);
    }

    // For simple single-value results, don't need Claude
    if (data.length === 1 && (!resolved.dimensions || resolved.dimensions.length === 0)) {
        return simpleFormat(data, resolved, language);
    }

    try {
        const prompt = `You are a helpful analytics assistant. Format this data as a clear, natural response.

Original Question: "${resolved.originalQuestion}"
Target Language: ${getLanguageName(language)}

Query Results (JSON):
${JSON.stringify(data.slice(0, 20), null, 2)}

Measures requested: ${resolved.measures?.map(m => m.displayName || m.name).join(', ')}
Dimensions: ${resolved.dimensions?.map(d => d.displayName || d.name).join(', ') || 'None'}

Instructions:
1. Respond in ${getLanguageName(language)}
2. Summarize the key findings clearly
3. Use bullet points for multiple items
4. Format numbers appropriately (use K for thousands, M for millions)
5. For currency values, use the $ symbol
6. Keep the response concise but informative
7. If there are patterns or insights, mention them briefly
8. DO NOT include JSON or technical details
9. DO NOT mention "the data shows" - just state the facts directly`;

        const response = await anthropic.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            messages: [
                { role: 'user', content: prompt }
            ]
        });

        return response.content[0].text;

    } catch (error) {
        console.error('Error formatting with Claude:', error.message);
        // Fallback to simple formatting
        return simpleFormat(data, resolved, language);
    }
}

/**
 * Format an error message in the user's language
 */
function formatError(error, language = 'en') {
    const errorMessages = {
        en: {
            noData: "I couldn't find any data matching your query. Please try rephrasing your question.",
            queryError: "There was an error executing your query. Please try again.",
            parseError: "I had trouble understanding your question. Could you please rephrase it?",
            generic: "An unexpected error occurred. Please try again."
        },
        fr: {
            noData: "Je n'ai trouvé aucune donnée correspondant à votre requête. Veuillez reformuler votre question.",
            queryError: "Une erreur s'est produite lors de l'exécution de votre requête. Veuillez réessayer.",
            parseError: "J'ai eu du mal à comprendre votre question. Pourriez-vous la reformuler ?",
            generic: "Une erreur inattendue s'est produite. Veuillez réessayer."
        },
        es: {
            noData: "No pude encontrar datos que coincidan con su consulta. Por favor, reformule su pregunta.",
            queryError: "Hubo un error al ejecutar su consulta. Por favor, inténtelo de nuevo.",
            parseError: "Tuve problemas para entender su pregunta. ¿Podría reformularla?",
            generic: "Ocurrió un error inesperado. Por favor, inténtelo de nuevo."
        }
    };

    const messages = errorMessages[language] || errorMessages.en;

    if (error.includes('no data') || error.includes('empty')) {
        return messages.noData;
    }
    if (error.includes('query') || error.includes('cube')) {
        return messages.queryError;
    }
    if (error.includes('parse') || error.includes('understand')) {
        return messages.parseError;
    }

    return messages.generic;
}

module.exports = {
    formatResponse,
    formatError,
    simpleFormat,
    formatNumber
};
