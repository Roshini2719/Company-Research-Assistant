const { query } = require("../db");
const llmService = require("./llmService");
const newsService = require("./newsService");

exports.generatePlanSections = async (planId, companyName, userId) => {
    const sectionKeys = ["overview", "market_analysis", "competitor_landscape", "swot"];
    const titles = {
        overview: "Company Overview",
        market_analysis: "Market Analysis",
        competitor_landscape: "Competitor Landscape",
        swot: "SWOT Analysis"
    };

    // 1. Fetch news articles/sources for this company
    const newsSources = await newsService.fetchNews(companyName);

    // 2. Generate and insert each section
    for (const key of sectionKeys) {
        const content = await llmService.generateAnalysis(companyName, key);
        
        // Associate relevant mock sources for each section
        let sectionSources = [];
        if (key === "overview" || key === "market_analysis") {
            sectionSources = [newsSources[0], newsSources[1]];
        } else {
            sectionSources = [newsSources[2], newsSources[3]];
        }

        await query(
            `INSERT INTO plan_sections (plan_id, section_key, title, content, sources, updated_at)
             VALUES ($1, $2, $3, $4, $5, now())
             ON CONFLICT (plan_id, section_key)
             DO UPDATE SET title = EXCLUDED.title, content = EXCLUDED.content, sources = EXCLUDED.sources, updated_at = now()`,
            [planId, key, titles[key], JSON.stringify(content), JSON.stringify(sectionSources)]
        );
    }

    // 3. Create a mock source conflict clarification to demonstrate verification workflow
    const question = `We found conflicting annual revenue reports for ${companyName} for FY2024. Please select the correct source.`;
    const options = [
        {
            label: "Option A (Recommended)",
            value: "US$4.5B (Calculated from core product lines)",
            source: "SEC Form 10-K Filing"
        },
        {
            label: "Option B",
            value: "US$5.2B (Includes one-time cloud partner credits)",
            source: "Press Release Announcement"
        }
    ];

    const clarRes = await query(
        `INSERT INTO clarifications (plan_id, user_id, question, entity, options, status, created_at)
         VALUES ($1, $2, $3, 'overview', $4, 'pending', now())
         RETURNING id, question, entity, options, status`,
        [planId, userId, question, JSON.stringify(options)]
    );

    return clarRes.rows[0];
};
