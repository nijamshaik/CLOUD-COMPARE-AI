const express = require("express");
const router = express.Router();
const { fetchComparisonFromGrok } = require('./grokClient');

// ============================================================
// HARDCODED SERVICE TYPES (no static DB needed)
// ============================================================
const SERVICE_TYPES = {
    compute: [
        { value: 'Virtual Machines', label: 'Virtual Machines' },
        { value: 'Serverless Compute', label: 'Serverless Compute' },
        { value: 'Container Services', label: 'Container Services' },
        { value: 'Kubernetes', label: 'Kubernetes' }
    ],
    storage: [
        { value: 'Object Storage', label: 'Object Storage' },
        { value: 'Block Storage', label: 'Block Storage' },
        { value: 'File Storage', label: 'File Storage' },
        { value: 'Archive Storage', label: 'Archive Storage' }
    ],
    database: [
        { value: 'Relational Database', label: 'Relational Database' },
        { value: 'NoSQL Database', label: 'NoSQL Database' },
        { value: 'In-Memory Cache', label: 'In-Memory Cache' },
        { value: 'Data Warehouse', label: 'Data Warehouse' }
    ],
    ai: [
        { value: 'Large Language Models (LLMs)', label: 'Large Language Models (LLMs)' },
        { value: 'Vision & Image AI', label: 'Vision & Image AI' },
        { value: 'Speech & Audio', label: 'Speech & Audio' },
        { value: 'NLP & Text Analytics', label: 'NLP & Text Analytics' },
        { value: 'Translation AI', label: 'Translation AI' },
        { value: 'Document & OCR AI', label: 'Document & OCR AI' },
        { value: 'Machine Learning Platforms', label: 'Machine Learning Platforms' },
        { value: 'Recommendation AI', label: 'Recommendation AI' },
        { value: 'Conversational AI', label: 'Conversational AI' },
        { value: 'Video AI & Analysis', label: 'Video AI & Analysis' },
        { value: 'Forecasting', label: 'Forecasting' },
        { value: 'Anomaly Detection', label: 'Anomaly Detection' },
        { value: 'AI Search', label: 'AI Search' }
    ]
};

const ALL_PROVIDERS = ['AWS', 'GCP', 'Azure', 'OCI', 'Alibaba'];
const REGION_DEFAULTS = {
    AWS: 'us-east-1',
    GCP: 'us-central1',
    Azure: 'eastus',
    OCI: 'us-ashburn-1',
    Alibaba: 'ap-southeast-1'
};

// ============================================================
// COMPARE ENDPOINT — 100% Groq-powered for ALL categories
// ============================================================
router.post("/compare", async (req, res) => {
    const { category, hours, region, cpu, ram, storage, priority, serviceType } = req.body;
    const svcType = (serviceType && serviceType !== 'all') ? serviceType : (SERVICE_TYPES[category]?.[0]?.value || category);

    console.log("Compare request (Groq):", { category, serviceType: svcType, priority });

    try {
        const grokResults = await fetchComparisonFromGrok(category, svcType);
        console.log('Groq returned', grokResults.length, 'services for', svcType);

        // Normalise Groq output into the UI schema
        const merged = new Map();

        for (const g of grokResults) {
            merged.set(g.provider, {
                id: 0,
                platform: g.provider,
                service_name: g.service_name || `${g.provider} ${svcType}`,
                category: category,
                cpu: g.cpu || 0,
                ram: g.ram || 0,
                storage: g.storage || 0,
                price_per_hour: g.price_per_hour || 0,
                price_per_gb: g.price_per_gb || 0,
                performance_score: g.performance_score || 7,
                popularity_score: g.popularity_score || 7,
                region: g.region || REGION_DEFAULTS[g.provider] || 'global',
                description: g.description || svcType,
                service_type: svcType
            });
        }

        // Guarantee all 5 providers exist
        for (const prov of ALL_PROVIDERS) {
            if (!merged.has(prov)) {
                merged.set(prov, {
                    id: 0, platform: prov,
                    service_name: `${prov} ${svcType}`,
                    category, cpu: 0, ram: 0, storage: 0,
                    price_per_hour: 0, price_per_gb: 0,
                    performance_score: 5, popularity_score: 5,
                    region: REGION_DEFAULTS[prov] || 'global',
                    description: `${svcType} (data pending)`,
                    service_type: svcType
                });
            }
        }

        const results = Array.from(merged.values());
        rankAndRespond(results, category, hours, region, cpu, ram, storage, priority, res);

    } catch (err) {
        console.error('Groq API error:', err.message);
        // Return a meaningful error instead of empty data
        res.status(502).json({
            error: 'Failed to fetch live data from AI',
            message: err.message,
            services: [],
            recommendation: null
        });
    }
});

// ============================================================
// RANKING & RESPONSE (shared helper)
// ============================================================
function rankAndRespond(results, category, hours, region, cpu, ram, storage, priority, res) {
    let performanceWeight = 0.40;
    let popularityWeight = 0.25;
    let costWeight = 0.35;
    if (priority === 'cost') { performanceWeight = 0.20; popularityWeight = 0.15; costWeight = 0.65; }
    else if (priority === 'performance') { performanceWeight = 0.55; popularityWeight = 0.20; costWeight = 0.25; }

    const processed = results.map(s => {
        let cost = 0, cost_per_hour = 0;
        if (category === 'storage') {
            const msc = (s.price_per_gb || 0) * (storage || 1000);
            cost_per_hour = msc / 730;
            cost = cost_per_hour * (hours || 730);
        } else {
            cost_per_hour = s.price_per_hour || 0;
            cost = cost_per_hour * (hours || 730);
        }
        const cost_per_day = cost_per_hour * 24;
        const cost_per_week = cost_per_day * 7;
        const cost_per_month = cost_per_hour * 730;

        const costMin = Math.min(...results.map(r => category === 'storage' ? (r.price_per_gb||0)*(storage||1000) : (r.price_per_hour||0)*(hours||1)));
        const costMax = Math.max(...results.map(r => category === 'storage' ? (r.price_per_gb||0)*(storage||1000) : (r.price_per_hour||0)*(hours||1)));

        const performanceNorm = s.performance_score || 5;
        const popularityNorm  = s.popularity_score  || 5;
        let costScore = 5;
        if (costMax > costMin && cost > 0) costScore = 10 * (1 - (cost - costMin) / (costMax - costMin));
        else if (cost === costMin && cost > 0) costScore = 10;

        const score = (performanceNorm * performanceWeight) + (popularityNorm * popularityWeight) + (costScore * costWeight);

        return {
            id: s.id, platform: s.platform, service_name: s.service_name,
            category: s.category, cpu: s.cpu, ram: s.ram, storage: s.storage,
            price_per_hour: s.price_per_hour, price_per_gb: s.price_per_gb,
            performance_score: s.performance_score, popularity_score: s.popularity_score,
            region: s.region, description: s.description,
            cost: parseFloat(cost.toFixed(2)),
            cost_per_hour: parseFloat(cost_per_hour.toFixed(4)),
            cost_per_day:   parseFloat(cost_per_day.toFixed(2)),
            cost_per_week:  parseFloat(cost_per_week.toFixed(2)),
            cost_per_month: parseFloat(cost_per_month.toFixed(2)),
            score: parseFloat(score.toFixed(2)),
            performanceLevel: getPerformanceLevel(s.performance_score),
            costScore: parseFloat(costScore.toFixed(2))
        };
    });

    processed.sort((a, b) => b.score - a.score);
    processed.forEach((s, i) => { s.rank = i + 1; });

    const providerMap = {};
    processed.forEach(s => {
        if (!providerMap[s.platform]) providerMap[s.platform] = { platform: s.platform, totalCost: 0, totalPerf: 0, count: 0 };
        providerMap[s.platform].totalCost += s.cost;
        providerMap[s.platform].totalPerf += s.performance_score;
        providerMap[s.platform].count += 1;
    });
    const providerStats = Object.values(providerMap).map(p => ({
        platform: p.platform,
        avgCost: parseFloat((p.totalCost / p.count).toFixed(2)),
        avgPerformance: parseFloat((p.totalPerf / p.count).toFixed(1)),
        count: p.count
    }));

    const recommendation = processed.length > 0 ? { ...processed[0], reason: getRecommendationReason(processed[0], category) } : null;

    res.json({
        category,
        filters: { hours, region, cpu: 0, ram: 0, storage: storage || 0 },
        totalResults: processed.length,
        services: processed,
        providerStats,
        recommendation
    });
}

// ============================================================
// SERVICE TYPES — hardcoded, no DB
// ============================================================
router.get("/service-types/:category", (req, res) => {
    const types = SERVICE_TYPES[req.params.category] || [];
    res.json(types);
});

// ============================================================
// REGIONS — hardcoded
// ============================================================
router.get("/regions", (req, res) => {
    res.json([
        { value: 'all', label: 'All Regions' },
        { value: 'us-east-1', label: 'US East (N. Virginia)' },
        { value: 'us-central1', label: 'US Central' },
        { value: 'eastus', label: 'US East (Azure)' },
        { value: 'us-ashburn-1', label: 'US Ashburn (OCI)' },
        { value: 'ap-southeast-1', label: 'Asia Pacific (Singapore)' },
        { value: 'eu-central-1', label: 'Europe (Frankfurt)' }
    ]);
});

// ============================================================
// SERVICES — return empty (no static DB)
// ============================================================
router.get("/services", (req, res) => { res.json([]); });
router.get("/services/:category", (req, res) => { res.json([]); });

// ============================================================
// SEARCH — not applicable without static DB
// ============================================================
router.get("/search", (req, res) => {
    res.json({ message: "Search is powered by live AI comparison. Use the Compare feature." });
});

// ============================================================
// HELPERS
// ============================================================
function getPerformanceLevel(score) {
    if (score >= 9) return "High";
    if (score >= 7.5) return "Medium";
    return "Low";
}

function getRecommendationReason(service, category) {
    const reasons = {
        compute: `Best performance-to-cost ratio with ${service.performanceLevel.toLowerCase()} performance and excellent scalability`,
        storage: `Optimal storage solution with ${service.performanceLevel.toLowerCase()} durability and competitive pricing`,
        database: `Recommended for production workloads with excellent reliability and managed features`,
        ai: `Top-rated AI service with ${service.performanceLevel.toLowerCase()} accuracy and strong ecosystem`
    };
    return reasons[category] || "Best overall value for your requirements";
}

module.exports = router;
