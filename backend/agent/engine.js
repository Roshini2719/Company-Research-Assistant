// ============================================================
// Rule-based agent engine.
// - Detects intent + company from natural language.
// - Synthesizes account plan sections from mock sources.
// - Flags conflicting data as clarification prompts.
// - Supports conversational editing of plan sections.
// ============================================================

const { COMPANIES, lookupCompany, listCompanyNames } = require("./sources");

const SECTION_LABELS = {
    overview: "Company Overview",
    market_analysis: "Market Analysis",
    competitor_landscape: "Competitor Landscape",
    swot: "SWOT Analysis",
};

// ---------- Intent detection ----------

function detectIntent(text) {
    const t = text.toLowerCase();
    // Conversational edits take priority (e.g. "update market analysis: ...")
    if (/^(?:update|change|edit|set|revise|modify)/.test(t)) return "edit";
    if (/generate|create|build|make|draft|account plan|research|analyze/.test(t)) {
        return "generate_plan";
    }
    if (/market/.test(t)) return "market_analysis";
    if (/competitor|competition|landscape|rival/.test(t)) return "competitor_landscape";
    if (/\bswot\b/.test(t)) return "swot";
    if (/summar|overview|tell me about|what do you know/.test(t)) return "summary";
    if (/who are|who is|help|hi|hello|hey/.test(t)) return "help";
    return "research";
}

// ---------- Conversational editing ----------

function parseEdit(text) {
    const t = text.replace(/\s+/g, " ").trim();
    const patterns = [
        { re: /^(?:update|edit|revise|modify)\s+(?:the\s+)?(\w+[\w ]*)\s*:\s*([\s\S]+)$/i, grp: 2 },
        { re: /^(?:update|edit|revise|modify)\s+(?:the\s+)?(\w+[\w ]*)\s+to\s+([\s\S]+)$/i, grp: 2 },
    ];
    for (const p of patterns) {
        const m = t.match(p.re);
        if (m) {
            const key = normalizeSectionKey(m[1]);
            if (key) return { sectionKey: key, content: m[2].trim() };
        }
    }
    // "change X to Y" where X is a known section
    const m = t.match(/^(?:change|set)\s+(?:the\s+)?(\w+[\w ]*)\s+to\s+([\s\S]+)$/i);
    if (m) {
        const key = normalizeSectionKey(m[1]);
        if (key) return { sectionKey: key, content: m[2].trim() };
    }
    return null;
}

function normalizeSectionKey(label) {
    const l = label.toLowerCase();
    if (/overview|about/.test(l)) return "overview";
    if (/market/.test(l)) return "market_analysis";
    if (/competitor/.test(l)) return "competitor_landscape";
    if (/swot/.test(l)) return "swot";
    return null;
}

// ---------- Section payload generation ----------

function buildSection(company, key, resolvedOptions = {}) {
    const d = company.data;
    const sourceLabels = {
        overview: ["Company website", "SEC 10-K filing"],
        market_analysis: ["Gartner / IDC market reports", "Industry press"],
        competitor_landscape: ["Mercury Research Competitive Index", "Gartner CRM Magic Quadrant"],
        swot: ["Enterprise DB — Competitive Intel", "Mercury Research SWOT database"],
    };

    switch (key) {
        case "overview":
            return {
                title: SECTION_LABELS.overview,
                content: { ...d.overview, ...resolvedOptions.overview },
                sources: sourceLabels.overview.map((name) => ({ name, type: "web" })),
            };
        case "market_analysis":
            return {
                title: SECTION_LABELS.market_analysis,
                content: d.marketAnalysis,
                sources: sourceLabels.market_analysis.map((name) => ({ name, type: "web" })),
            };
        case "competitor_landscape":
            return {
                title: SECTION_LABELS.competitor_landscape,
                content: d.competitorLandscape,
                sources: sourceLabels.competitor_landscape.map((name) => ({ name, type: "web" })),
            };
        case "swot":
            return {
                title: SECTION_LABELS.swot,
                content: { ...d.swot, ...resolvedOptions.swot },
                sources: sourceLabels.swot.map((name) => ({ name, type: "enterprise" })),
            };
        default:
            return null;
    }
}

// ---------- Conflict handling ----------

// Returns { pending: [conflict...], resolvedOptions: {overview:{}, swot:{}...} }
function collectConflicts(company, resolvedByEntity) {
    const resolvedOptions = { overview: {}, market_analysis: {}, competitor_landscape: {}, swot: {} };
    const pending = [];

    for (const conflict of company.conflicts || []) {
        if (resolvedByEntity[conflict.entity]) {
            const opt = conflict.optionB; // dig-deeper option value
            const sectionKey = conflict.section || inferSection(conflict);
            if (!sectionKey) continue;
            applyPath(resolvedOptions[sectionKey], conflict.applyPath, opt.value);
        } else {
            pending.push(conflict);
        }
    }
    return { pending, resolvedOptions };
}

function inferSection(conflict) {
    if (conflict.field === "revenue") return "overview";
    if (conflict.field === "swot") return "swot";
    return "overview";
}

function applyPath(obj, path, value) {
    if (!path) return;
    const parts = String(path).split(".");
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
        if (cur[parts[i]] === undefined) cur[parts[i]] = {};
        cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
}

// ---------- Reply composition ----------

function buildGenerateReply(company, pendingCount) {
    let reply = `Research complete. I've synthesized an account plan for **${company.name}** (${company.industry}).`;
    if (pendingCount > 0) {
        reply += ` I detected ${pendingCount} source${pendingCount > 1 ? "s" : ""} with conflicting information that I'd like you to verify before finalizing.`;
    }
    reply += " The dashboard has been updated — open the plan to review the overview, market analysis, competitor landscape, and SWOT.";
    return reply;
}

// ---------- Main entry ----------

function processMessage(text, ctx = {}) {
    const { resolvedByEntity = {} } = ctx;
    const intent = detectIntent(text);
    const company = lookupCompany(text);
    const edit = intent === "edit" ? parseEdit(text) : null;

    if (intent === "help" || (intent === "research" && !company)) {
        return {
            intent,
            reply:
                "I can research companies and build account plans for you. Try asking:\n" +
                "- \"Generate an account plan for Salesforce\"\n" +
                "- \"SWOT analysis for Snowflake\"\n" +
                "- \"Who are HubSpot's competitors?\"\n" +
                "- \"Update market analysis: <your text>\"\n" +
                `Companies I have data on: ${listCompanyNames().join(", ")}.`,
        };
    }

    if (edit) {
        return {
            intent: "edit",
            action: "edit_section",
            edit,
            reply: `Got it — updating the **${SECTION_LABELS[edit.sectionKey]}** section with your input.`,
        };
    }

    if (!company) {
        return {
            intent,
            reply:
                `I couldn't match that to a company in my knowledge base. I currently have deep data on: ${listCompanyNames().join(", ")}. ` +
                "Try one of those, or tell me a company name and I'll attempt a fresh web pass.",
        };
    }

    // Plan synthesis for known company
    const { pending, resolvedOptions } = collectConflicts(company, resolvedByEntity);
    const sections = ["overview", "market_analysis", "competitor_landscape", "swot"]
        .map((key) => ({ key, ...buildSection(company, key, resolvedOptions) }))
        .filter(Boolean);

    return {
        intent: "generate_plan",
        company: { name: company.name, industry: company.industry },
        action: "create_plan",
        sections,
        clarification: pending.length ? pending[0] : null,
        pendingCount: pending.length,
        reply: buildGenerateReply(company, pending.length),
    };
}

function resolveOptionInto(company, conflict, choiceIndex) {
    const choice = choiceIndex === 1 ? conflict.optionB : conflict.optionA;
    const sectionKey = conflict.section || inferSection(conflict);
    const resolvedOptions = { overview: {}, market_analysis: {}, competitor_landscape: {}, swot: {} };
    applyPath(resolvedOptions[sectionKey], conflict.applyPath, choice.value);
    const section = buildSection(company, sectionKey, resolvedOptions);
    return {
        sectionKey,
        section,
        choiceLabel: choice.label,
        source: choice.source,
        value: choice.value,
    };
}

module.exports = {
    SECTION_LABELS,
    processMessage,
    resolveOptionInto,
    buildSection,
    detectIntent,
    normalizeSectionKey,
};
