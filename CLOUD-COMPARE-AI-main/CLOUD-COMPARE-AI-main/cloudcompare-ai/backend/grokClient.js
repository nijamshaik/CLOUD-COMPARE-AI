// backend/grokClient.js
// Calls the Groq API for live cloud service comparisons across ALL categories.

require('dotenv').config();

const GROK_API_KEY  = process.env.GROK_API_KEY;
const GROK_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROK_MODEL    = 'llama-3.3-70b-versatile';

/**
 * Fetch a live comparison for ANY cloud service category + sub-type.
 * Works for compute, storage, database, and AI services.
 * Always returns exactly 5 providers.
 */
async function fetchComparisonFromGrok(category, serviceType) {
    const prompt = `You are an expert cloud infrastructure analyst. Compare the "${serviceType}" services offered by AWS, Google Cloud (GCP), Microsoft Azure, Oracle Cloud (OCI), and Alibaba Cloud under the "${category}" category.

Return a JSON array with EXACTLY 5 objects (one per provider). Each object must have:
{
  "provider": "<AWS|GCP|Azure|OCI|Alibaba>",
  "service_name": "<official product name for this service type>",
  "performance_score": <number from 1 to 10, be realistic>,
  "popularity_score": <number from 1 to 10, be realistic>,
  "price_per_hour": <number in USD, realistic current pricing. Use 0 for serverless/pay-per-use>,
  "price_per_gb": <number in USD, only relevant for storage, else 0>,
  "cpu": <number of vCPUs if applicable, else 0>,
  "ram": <GB of RAM if applicable, else 0>,
  "storage": <GB of storage if applicable, else 0>,
  "region": "<default region code e.g. us-east-1, us-central1, eastus, us-ashburn-1, ap-southeast-1>",
  "description": "<one-line description of the service>"
}

Rules:
- Always include ALL 5 providers even if a provider has a weaker offering.
- Use realistic, current pricing and scores based on your knowledge.
- For storage services, price_per_gb is the key cost metric; price_per_hour should be 0.
- For compute/database services, price_per_hour is the key cost metric.
- Output ONLY the raw JSON array. No markdown fences, no explanation, no extra text.`;

    const response = await fetch(GROK_ENDPOINT, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${GROK_API_KEY}`,
            'Content-Type':  'application/json'
        },
        body: JSON.stringify({
            model: GROK_MODEL,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.1,
            max_tokens: 2000
        })
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Groq API ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const raw  = data.choices?.[0]?.message?.content?.trim();
    if (!raw) throw new Error('Empty Groq response');

    // Strip markdown fences if present
    const cleaned = raw.replace(/^```json?\n?/i, '').replace(/\n?```$/i, '').trim();
    return JSON.parse(cleaned);
}

module.exports = { fetchComparisonFromGrok };
