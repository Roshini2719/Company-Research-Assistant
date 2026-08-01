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

    // 2. Generate and insert each section with confidence metadata
    for (const key of sectionKeys) {
        const content = await llmService.generateAnalysis(companyName, key);
        
        // Associate relevant mock sources for each section
        let sectionSources = [];
        if (key === "overview" || key === "market_analysis") {
            sectionSources = [newsSources[0], newsSources[1]];
        } else {
            sectionSources = [newsSources[2], newsSources[3]];
        }

        // Add visual confidence & provenance tags
        if (key === "overview") {
            content.confidence = {
                headline: { level: "High", source: sectionSources[0]?.name || "SEC Filings" },
                revenue: { level: "High", source: "SEC Form 10-K" },
                employees: { level: "High", source: "SEC Form 10-K" },
                founded: { level: "High", source: "Company registration records" },
                headquarters: { level: "High", source: "Company website" },
                ipo: { level: "High", source: "SEC Form 10-K" }
            };
        } else if (key === "market_analysis") {
            content.confidence = {
                tam: { level: "Medium", source: sectionSources[0]?.name || "Gartner Market Report" },
                trends: (content.trends || []).map((t, idx) => ({
                    level: idx % 2 === 0 ? "High" : "Medium",
                    source: idx % 2 === 0 ? "Industry Consensus" : "Analyst Estimates"
                })),
                position: { level: "Medium", source: "Mercury Competitive Index" }
            };
        } else if (key === "competitor_landscape") {
            content.confidence = {
                competitors: (content.competitors || []).map((c, idx) => ({
                    level: c.threat === "High" ? "High" : "Medium",
                    source: idx % 2 === 0 ? "Gartner Magic Quadrant" : "Competitive Intelligence DB"
                }))
            };
        } else if (key === "swot") {
            content.confidence = {
                strengths: (content.strengths || []).map(() => ({ level: "High", source: "Enterprise DB - SWOT" })),
                weaknesses: (content.weaknesses || []).map(() => ({ level: "Medium", source: "User reviews & surveys" })),
                opportunities: (content.opportunities || []).map(() => ({ level: "High", source: "Market research forecasts" })),
                threats: (content.threats || []).map(() => ({ level: "High", source: "Industry threat matrix" }))
            };
        }

        await query(
            `INSERT INTO plan_sections (plan_id, section_key, title, content, sources, updated_at)
             VALUES ($1, $2, $3, $4, $5, now())
             ON CONFLICT (plan_id, section_key)
             DO UPDATE SET title = EXCLUDED.title, content = EXCLUDED.content, sources = EXCLUDED.sources, updated_at = now()`,
            [planId, key, titles[key], JSON.stringify(content), JSON.stringify(sectionSources)]
        );
    }

    // 3. Seed 2-3 realistic predictive Signals for the company
    const capName = companyName.charAt(0).toUpperCase() + companyName.slice(1);
    const signals = [
        {
            source: "SEC Form 8-K",
            type: "executive_turnover",
            title: `${capName} CFO Departure`,
            description: `${capName}'s Chief Financial Officer departed 6 days ago. The board initiated a transition program, potentially altering capital deployment budgets.`
        },
        {
            source: "Technographic Change Feed",
            type: "tech_change",
            title: `${capName} Cloud Data Shift`,
            description: `${capName} is migrating core analytics data warehouses to a scalable multi-cloud framework, indicating budget shifting toward cloud infrastructure services.`
        },
        {
            source: "Crunchbase Wire",
            type: "funding",
            title: `${capName} US$150M Series D Funding`,
            description: `Secured US$150M in funding to accelerate AI agent research, highlighting new opportunities to pitch automation software.`
        }
    ];

    for (const sig of signals) {
        await query(
            `INSERT INTO signals (plan_id, source, type, title, description, status)
             VALUES ($1, $2, $3, $4, $5, 'unread')`,
            [planId, sig.source, sig.type, sig.title, sig.description]
        );
    }

    // 4. Seed default Buying Committee Org Chart structure
    const committee = [
        {
            name: "Sarah Jenkins",
            role: "Chief Financial Officer",
            category: "economic_buyer",
            influence_level: "High",
            sentiment: "Neutral",
            crm_contact_id: "con_82736",
            warm_path: "Maya Manager -> Former Colleague at Oracle",
            parent_id: null
        },
        {
            name: "John Doe",
            role: "VP of Engineering",
            category: "champion",
            influence_level: "High",
            sentiment: "Positive",
            crm_contact_id: "con_12739",
            warm_path: "Ray Rep -> Former Colleague at Snowflake",
            parent_id: null // Will link child relations manually below
        },
        {
            name: "David Blocker",
            role: "Security Director",
            category: "blocker",
            influence_level: "Medium",
            sentiment: "Negative",
            crm_contact_id: "con_28374",
            warm_path: "Maya Manager -> Shared security network connection",
            parent_id: null
        },
        {
            name: "Emily Smith",
            role: "Lead Platform Architect",
            category: "end_user",
            influence_level: "Low",
            sentiment: "Positive",
            crm_contact_id: "con_39281",
            warm_path: "Ray Rep -> LinkedIn warm intro",
            parent_id: null
        }
    ];

    const insertedMembers = [];
    for (const mem of committee) {
        const memRes = await query(
            `INSERT INTO buying_committee (plan_id, name, role, category, influence_level, sentiment, crm_contact_id, warm_path, parent_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING id, name`,
            [planId, mem.name, mem.role, mem.category, mem.influence_level, mem.sentiment, mem.crm_contact_id, mem.warm_path, mem.parent_id]
        );
        insertedMembers.push(memRes.rows[0]);
    }

    // Connect CFO as parent of VP of Engineering and Security Director for the org hierarchy
    const cfo = insertedMembers.find(m => m.name === "Sarah Jenkins");
    const vp = insertedMembers.find(m => m.name === "John Doe");
    const sec = insertedMembers.find(m => m.name === "David Blocker");
    const arch = insertedMembers.find(m => m.name === "Emily Smith");

    if (cfo && vp && sec) {
        await query("UPDATE buying_committee SET parent_id = $1 WHERE id = $2 OR id = $3", [cfo.id, vp.id, sec.id]);
    }
    if (vp && arch) {
        await query("UPDATE buying_committee SET parent_id = $1 WHERE id = $2", [vp.id, arch.id]);
    }

    // 5. Create a mock source conflict clarification to demonstrate verification workflow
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
