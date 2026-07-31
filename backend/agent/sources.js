// ============================================================
// Mock multi-source research data (simulates web + enterprise DB
// ingestion). `conflicts` simulate the agent detecting conflicting
// information across sources, which triggers the clarification UX.
// ============================================================

const COMPANIES = {
    salesforce: {
        name: "Salesforce",
        aliases: ["salesforce", "crm", "sales force", "sfdc"],
        industry: "Enterprise SaaS / CRM",
        data: {
            overview: {
                headline: "Salesforce is the global leader in cloud-based CRM, delivering a Customer 360 platform across sales, service, marketing, and commerce.",
                revenue: "US$38.8B (FY2025)",
                employees: 76000,
                founded: 1999,
                headquarters: "San Francisco, CA",
                ipo: "NYSE: CRM",
            },
            marketAnalysis: {
                tam: "The CRM software market is projected to reach US$100B+ by 2027 (~11% CAGR).",
                trends: [
                    "AI copilots embedded in CRM workflows (Agentforce)",
                    "Shift toward industry-specific clouds",
                    "Channel and ecosystem-led growth",
                    "Focus on margin expansion over top-line growth",
                ],
                position: "Clear market leader with roughly 23% CRM market share, though growth has decelerated to low-double-digit rates.",
            },
            competitorLandscape: {
                competitors: [
                    {
                        name: "Microsoft Dynamics 365",
                        strength: "Tight Office/Azure bundling and strong enterprise relationships",
                        threat: "High — aggressively bundles CRM with Microsoft 365 and Azure credits",
                        differentiator: "Deep M365/Teams integration",
                    },
                    {
                        name: "HubSpot",
                        strength: "Easy-to-use inbound platform with strong SMB adoption",
                        threat: "Medium — moving upmarket with its Breeze AI layer",
                        differentiator: "Free tier and frictionless onboarding",
                    },
                    {
                        name: "Oracle Fusion CX",
                        strength: "Strong ERP integration and large enterprise installed base",
                        threat: "Medium — but weaker marketing/commerce play",
                        differentiator: "Tight ERP data integration",
                    },
                    {
                        name: "SAP Customer Experience",
                        strength: "Deep manufacturing/retail vertical expertise",
                        threat: "Medium — ERP-centric bundling",
                        differentiator: "Vertical depth in discrete manufacturing",
                    },
                ],
            },
            swot: {
                strengths: [
                    "Category-defining brand and #1 CRM market share",
                    "Large ecosystem of AppExchange, partners, and Trailblazer community",
                    "Agentforce AI positioned ahead of most peers",
                ],
                weaknesses: [
                    "Perceived price premium versus HubSpot and SMB tools",
                    "Platform complexity creates onboarding friction",
                    "Heavy reliance on the Americas for the majority of revenue",
                ],
                opportunities: [
                    "Untapped SMB / mid-market segment with leaner SKUs",
                    "Expanding Agentforce into service and commerce workflows",
                    "Cross-sell into data cloud and analytics",
                ],
                threats: [
                    "Microsoft bundling Dynamics into M365/Azure contracts",
                    "AI-native challengers and new market entrants",
                    "Macro-driven elongation of enterprise sales cycles",
                ],
            },
        },
        conflicts: [
            {
                field: "revenue",
                section: "overview",
                applyPath: "revenue",
                entity: "Salesforce FY2025 revenue figure",
                question: "I'm finding conflicting information about Salesforce's FY2025 revenue. Should I dig deeper?",
                optionA: {
                    label: "Use most recent (10-K)",
                    value: "US$38.8B (FY2025, from 10-K)",
                    source: "Web — SEC 10-K filing",
                },
                optionB: {
                    label: "Dig deeper",
                    value: "US$37.9B reported + US$0.9B in acquired revenue adjustments (pro-forma ~US$38.8B)",
                    source: "Enterprise DB — internal analyst notes",
                },
            },
        ],
    },
    snowflake: {
        name: "Snowflake",
        aliases: ["snowflake", "snow", "snowflake data cloud"],
        industry: "Data Cloud / Analytics",
        data: {
            overview: {
                headline: "Snowflake operates a cloud-native data platform that separates storage from compute and powers warehousing, engineering, and AI workloads.",
                revenue: "US$3.8B (FY2025)",
                employees: 7600,
                founded: 2012,
                headquarters: "Bozeman, MT",
                ipo: "NYSE: SNOW",
            },
            marketAnalysis: {
                tam: "The data cloud / analytics market is expected to exceed US$140B by 2028.",
                trends: [
                    "AI and unstructured data processing (Cortex)",
                    "Consumption-based pricing acceptance",
                    "Governance and interoperability becoming core buying criteria",
                ],
                position: "Leader in cloud data warehousing, facing intense competition from Databricks on the AI/Lakehouse side.",
            },
            competitorLandscape: {
                competitors: [
                    {
                        name: "Databricks",
                        strength: "AI/ML-first platform with strong open-source goodwill (Spark/Delta)",
                        threat: "High — direct head-to-head for Lakehouse workloads",
                        differentiator: "Unified analytics + AI on open formats",
                    },
                    {
                        name: "BigQuery (Google Cloud)",
                        strength: "Serverless scale and tight Gemini AI integration",
                        threat: "Medium-High — aggressive bundling inside GCP",
                        differentiator: "Deep GCP integration",
                    },
                    {
                        name: "Redshift (AWS)",
                        strength: "Incumbent position inside AWS accounts",
                        threat: "Medium — bundled with AWS enterprise contracts",
                        differentiator: "AWS ecosystem lock-in",
                    },
                ],
            },
            swot: {
                strengths: [
                    "Best-in-class elastic scaling and multi-cloud support (AWS/Azure/GCP)",
                    "Strong balance sheet and industry-leading net revenue retention",
                    "Expanding Cortex AI feature set",
                ],
                weaknesses: [
                    "Premium pricing versus BigQuery and Redshift",
                    "Consumption-based uncertainty creates forecasting noise",
                ],
                opportunities: [
                    "Bring-your-own-LLM and AI/ML workloads",
                    "Unstructured data and document AI",
                    "Deepening FinOps and governance story",
                ],
                threats: [
                    "Databricks momentum in AI workloads",
                    "Open table formats (Iceberg/Delta) commoditizing storage",
                    "Cloud hyperscaler bundling",
                ],
            },
        },
        conflicts: [
            {
                field: "swot",
                section: "swot",
                applyPath: "threats.0",
                entity: "Snowflake competitive threat assessment",
                question: "I'm finding conflicting information about how big a threat Databricks poses to Snowflake. Should I dig deeper?",
                optionA: {
                    label: "Use enterprise intel (Recommended)",
                    value: "Databricks = High threat: leading on AI workloads and open formats",
                    source: "Enterprise DB — Competitive Intel",
                },
                optionB: {
                    label: "Use public web sources",
                    value: "Databricks = Moderate threat: partnership optionality remains for customers",
                    source: "Web — industry press",
                },
            },
        ],
    },
    hubspot: {
        name: "HubSpot",
        aliases: ["hubspot", "hub spot"],
        industry: "Marketing / Sales / Service CRM",
        data: {
            overview: {
                headline: "HubSpot provides an easy-to-adopt CRM platform for marketing, sales, content management, and customer service, focused on the SMB and mid-market.",
                revenue: "US$2.6B (FY2024)",
                employees: 8400,
                founded: 2006,
                headquarters: "Cambridge, MA",
                ipo: "NYSE: HUBS",
            },
            marketAnalysis: {
                tam: "SMB software spend is expanding ~9% CAGR, with CRM as the fastest-adopted category.",
                trends: [
                    "AI assistants (Breeze) embedded across the platform",
                    "Moving upmarket with enterprise pricing tiers",
                    "Composable marketing automation",
                ],
                position: "Strong #2 in SMB/mid-market CRM with high retention but slower enterprise traction.",
            },
            competitorLandscape: {
                competitors: [
                    {
                        name: "Salesforce",
                        strength: "Enterprise breadth and ecosystem",
                        threat: "High — launching SMB-targeted SKUs",
                        differentiator: "Full Customer 360 suite",
                    },
                    {
                        name: "ClickUp / Monday.com",
                        strength: "Project-first work platforms",
                        threat: "Low-Medium — overlap on pipeline views",
                        differentiator: "Work management UX",
                    },
                    {
                        name: "Zoho",
                        strength: "Low price and broad app portfolio",
                        threat: "Medium — value positioning",
                        differentiator: "Price-performance",
                    },
                ],
            },
            swot: {
                strengths: [
                    "Best-in-class onboarding and time-to-value",
                    "Strong brand among SMB/mid-market buyers",
                    "Breeze AI bundled free into the suite",
                ],
                weaknesses: [
                    "Limited depth in enterprise-scale workflows",
                    "Perceived as less 'serious' than Salesforce by large buyers",
                ],
                opportunities: [
                    "Upmarket expansion with Service and Commerce products",
                    "AI-powered revenue operations bundles",
                ],
                threats: [
                    "Salesforce moving downmarket",
                    "Macro pressure on SMB budgets",
                ],
            },
        },
        conflicts: [],
    },
    databricks: {
        name: "Databricks",
        aliases: ["databricks", "data bricks", "lakehouse"],
        industry: "Data & AI Platform",
        data: {
            overview: {
                headline: "Databricks provides a unified data lakehouse platform for analytics, machine learning, and AI engineering, built on open formats.",
                revenue: "US$2.9B (FY2024)",
                employees: 7000,
                founded: 2013,
                headquarters: "San Francisco, CA",
                ipo: "Private (IPO anticipated)",
            },
            marketAnalysis: {
                tam: "Data & AI platform market exceeding US$200B by 2028.",
                trends: [
                    "Open table formats and interoperability (Delta/Iceberg)",
                    "Mosaic AI and open-source model strategy",
                    "Governed data + AI as a single workload",
                ],
                position: "Fastest-growing data platform vendor, gaining share in AI-heavy workloads.",
            },
            competitorLandscape: {
                competitors: [
                    {
                        name: "Snowflake",
                        strength: "Best-in-class warehousing and multi-cloud coverage",
                        threat: "High — direct competition for Lakehouse workloads",
                        differentiator: "Mature data sharing and governance",
                    },
                    {
                        name: "Cloudera",
                        strength: "On-premise / hybrid legacy installs",
                        threat: "Low-Medium",
                        differentiator: "Hybrid and regulatory verticals",
                    },
                ],
            },
            swot: {
                strengths: [
                    "Strong open-source community (Spark, Delta, MLflow)",
                    "AI-first positioning with Mosaic",
                    "Elite talent and research",
                ],
                weaknesses: [
                    "Pricing complexity in consumption models",
                    "Dependence on a few flagship logos for growth",
                ],
                opportunities: [
                    "Agentic AI and governance services",
                    "Government / regulated industry expansion",
                ],
                threats: [
                    "Snowflake's Cortex and AI push",
                    "Hyperscaler first-party analytics",
                ],
            },
        },
        conflicts: [],
    },
};

function lookupCompany(text) {
    const t = text.toLowerCase();
    for (const key of Object.keys(COMPANIES)) {
        const c = COMPANIES[key];
        if (c.aliases.some((a) => t.includes(a))) return c;
    }
    return null;
}

function listCompanyNames() {
    return Object.values(COMPANIES).map((c) => c.name);
}

module.exports = { COMPANIES, lookupCompany, listCompanyNames };
