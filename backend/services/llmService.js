const { GoogleGenAI } = require("@google/genai");
const prompts = require("../utils/prompts");

// Load key once; support common env names
const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    "";

// Validate that the key looks like a real Google AI Studio key (starts with AIza)
const VALID_KEY_PATTERN = /^AIza[0-9A-Za-z\-_]{20,}$/;
const isKeyValid = apiKey && VALID_KEY_PATTERN.test(apiKey);

const ai = isKeyValid ? new GoogleGenAI({ apiKey }) : null;

// Helper to extract text from Gemini response (works with different SDK response formats)
function extractText(response) {
    if (response && response.text) return response.text;
    if (response && response.candidates && response.candidates.length > 0) {
        const parts = response.candidates[0].content?.parts || [];
        const text = parts.map(p => p.text || "").join("");
        if (text) return text;
    }
    return "";
}

// Helper to parse JSON from Gemini response text (handles markdown code fences)
function parseJsonResponse(text) {
    try {
        return typeof text === "string" ? JSON.parse(text) : text;
    } catch (jsonErr) {
        const cleaned = String(text)
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();
        return JSON.parse(cleaned);
    }
}

// Prefer a stable, widely available Flash model; override via env if needed
const MODEL =
    process.env.GEMINI_MODEL ||
    "gemini-2.5-flash";

if (!apiKey) {
    console.warn(
        "⚠️  GEMINI_API_KEY is not set. AI calls will use mock/preset data. " +
            "Add GEMINI_API_KEY to backend/.env and restart the server."
    );
} else if (!isKeyValid) {
    console.warn(
        "⚠️  GEMINI_API_KEY is set but appears invalid (Google AI Studio keys start with 'AIza'). " +
            "AI calls will use mock/preset data. " +
            "Get a valid key from https://aistudio.google.com/app/apikey"
    );
} else {
    console.log(`✅ Gemini client ready (model: ${MODEL})`);
}

// Schemas for structured JSON output
const schemas = {
    overview: {
        type: "OBJECT",
        properties: {
            headline: {
                type: "STRING",
                description:
                    "Concise summary of the company's core business model",
            },
            revenue: {
                type: "STRING",
                description:
                    "Estimated latest annual revenue, e.g., 'US$34.9B (FY2024)'",
            },
            employees: { type: "INTEGER", description: "Total headcount" },
            founded: { type: "INTEGER", description: "Year of incorporation" },
            headquarters: {
                type: "STRING",
                description: "HQ location city and state/country",
            },
            ipo: {
                type: "STRING",
                description: "IPO status or stock exchange ticker symbol",
            },
        },
        required: [
            "headline",
            "revenue",
            "employees",
            "founded",
            "headquarters",
            "ipo",
        ],
    },
    market_analysis: {
        type: "OBJECT",
        properties: {
            tam: {
                type: "STRING",
                description: "Total Addressable Market size and growth details",
            },
            trends: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "List of top 3-4 key industry/segment trends",
            },
            position: {
                type: "STRING",
                description: "Competitive positioning summary",
            },
        },
        required: ["tam", "trends", "position"],
    },
    competitor_landscape: {
        type: "OBJECT",
        properties: {
            competitors: {
                type: "ARRAY",
                items: {
                    type: "OBJECT",
                    properties: {
                        name: { type: "STRING" },
                        strength: {
                            type: "STRING",
                            description: "Primary strength of this competitor",
                        },
                        threat: {
                            type: "STRING",
                            description:
                                "Level of threat, choose from: High, Medium, Low",
                        },
                        differentiator: {
                            type: "STRING",
                            description:
                                "How the target company differentiates from them",
                        },
                    },
                    required: [
                        "name",
                        "strength",
                        "threat",
                        "differentiator",
                    ],
                },
            },
        },
        required: ["competitors"],
    },
    swot: {
        type: "OBJECT",
        properties: {
            strengths: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "Core competencies and internal strengths",
            },
            weaknesses: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "Internal gaps and areas of weakness",
            },
            opportunities: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "External growth opportunities",
            },
            threats: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "External threats and market pressures",
            },
        },
        required: ["strengths", "weaknesses", "opportunities", "threats"],
    },
};

const PRESETS = {
    salesforce: {
        overview: {
            headline:
                "Salesforce is the global leader in customer relationship management (CRM) software, pioneering cloud applications for sales, customer service, and marketing.",
            revenue: "US$34.9B (FY2024)",
            employees: 72600,
            founded: 1999,
            headquarters: "San Francisco, CA",
            ipo: "NYSE: CRM",
        },
        market_analysis: {
            tam: "The global CRM software market is estimated at US$88B in 2024, projected to grow to US$150B+ by 2029 (12% CAGR).",
            trends: [
                "Integration of generative AI agents (Agentforce) across service and sales flows",
                "Consolidation of siloed data streams via Salesforce Data Cloud",
                "Increasing demand for industry-specific vertical clouds",
            ],
            position:
                "Undisputed leader with ~23% global CRM market share, but experiencing slower growth in core mature cloud suites.",
        },
        competitor_landscape: {
            competitors: [
                {
                    name: "Microsoft Dynamics 365",
                    strength:
                        "Seamless integration with Office 365, Teams, and Azure ecosystem.",
                    threat: "High",
                    differentiator: "Unified enterprise agreement bundling.",
                },
                {
                    name: "HubSpot",
                    strength:
                        "High customer satisfaction in SMB and Mid-Market sectors; user-friendly interface.",
                    threat: "Medium-High",
                    differentiator:
                        "Frictionless inbound sales and marketing alignment.",
                },
                {
                    name: "Oracle CX",
                    strength:
                        "Deep integration with backend ERP and supply chain databases.",
                    threat: "Medium",
                    differentiator:
                        "End-to-end back-office to front-office operations.",
                },
            ],
        },
        swot: {
            strengths: [
                "Category-defining brand with dominant global CRM market share",
                "Vibrant partner ecosystem (AppExchange) and developer community (Trailblazers)",
                "Robust enterprise data strategy built on Data Cloud + MuleSoft",
            ],
            weaknesses: [
                "High pricing and total cost of ownership compared to SMB alternatives",
                "Complex configuration and implementation requirements causing onboarding friction",
                "Integration challenges across multiple acquired platforms (MuleSoft, Tableau, Slack)",
            ],
            opportunities: [
                "Adoption of autonomous AI agents driving margin expansion and seat growth",
                "Underpenetrated mid-market segments with lightweight SKUs",
                "Expansion of service cloud workflows into automated customer operations",
            ],
            threats: [
                "Hyperscaler competition (Microsoft bundling CRM into cloud contracts)",
                "AI-native point solutions cannibalizing legacy software seats",
                "Elongated enterprise sales cycles due to global macro-economic tightening",
            ],
        },
    },
    snowflake: {
        overview: {
            headline:
                "Snowflake offers a unified cloud data platform that enables data storage, processing, and analytic solutions with elastic scalability.",
            revenue: "US$2.8B (FY2024)",
            employees: 7000,
            founded: 2012,
            headquarters: "Bozeman, MT",
            ipo: "NYSE: SNOW",
        },
        market_analysis: {
            tam: "The global cloud data platform and data warehousing market is expected to reach US$120B by 2028.",
            trends: [
                "Shift towards unified open data formats (Apache Iceberg)",
                "Migration of machine learning and LLM execution directly to cloud data platforms",
                "Consumption-based pricing models replacing traditional SaaS licenses",
            ],
            position:
                "Leading independent cloud data platform, but facing fierce competition from Databricks.",
        },
        competitor_landscape: {
            competitors: [
                {
                    name: "Databricks",
                    strength:
                        "Pioneer in Lakehouse architecture; deep tools for data science and AI workloads.",
                    threat: "High",
                    differentiator:
                        "Unified Spark-based engine for raw data processing and ML.",
                },
                {
                    name: "Google BigQuery",
                    strength:
                        "Serverless scaling, tight Google Cloud integration, built-in ML.",
                    threat: "Medium-High",
                    differentiator:
                        "Zero-infrastructure management with immediate query capability.",
                },
                {
                    name: "AWS Redshift",
                    strength:
                        "Massive installed base within AWS accounts; pricing bundles.",
                    threat: "Medium",
                    differentiator:
                        "Native AWS security and infrastructure integration.",
                },
            ],
        },
        swot: {
            strengths: [
                "Separation of compute and storage allowing independent resource scaling",
                "Near-zero management requirements with secure cross-cloud data sharing",
                "Strong net revenue retention and high customer satisfaction scores",
            ],
            weaknesses: [
                "Consumption-based billing creates quarterly revenue predictability challenges",
                "Historically weaker support for unstructured data and machine learning workloads compared to Databricks",
                "Potential vendor lock-in concerns despite multi-cloud messaging",
            ],
            opportunities: [
                "Monetization of cleanrooms and data marketplaces",
                "Adoption of Snowflake Cortex AI for LLM application building",
                "Support for external tables like Apache Iceberg expanding storage options",
            ],
            threats: [
                "Commoditization of compute layer with rise of open table formats",
                "Hyperscalers promoting native offerings at lower cost",
                "Aggressive market expansion by Databricks into core data warehousing",
            ],
        },
    },
    google: {
        overview: {
            headline:
                "Google (Alphabet Inc.) is a global technology leader, specializing in search engine technology, online advertising, cloud computing, and AI development.",
            revenue: "US$307.4B (FY2023)",
            employees: 182000,
            founded: 1998,
            headquarters: "Mountain View, CA",
            ipo: "NASDAQ: GOOGL",
        },
        market_analysis: {
            tam: "The global digital advertising and cloud infrastructure market exceeds US$800B collectively in 2024.",
            trends: [
                "AI-driven search queries replacing traditional keyword search",
                "Sustained enterprise demand for multi-cloud AI computing options",
                "Adoption of privacy-first advertising frameworks (Privacy Sandbox)",
            ],
            position:
                "Monopoly in global web search (>90% share) and high-growth third player in cloud infrastructure via Google Cloud.",
        },
        competitor_landscape: {
            competitors: [
                {
                    name: "Microsoft",
                    strength:
                        "Enterprise relationship dominance; major AI partnership with OpenAI.",
                    threat: "High",
                    differentiator:
                        "Deep enterprise integration and productivity suites.",
                },
                {
                    name: "Amazon Web Services (AWS)",
                    strength:
                        "Largest market share in cloud infrastructure and hosting.",
                    threat: "High",
                    differentiator:
                        "Vast cloud portfolio and ecosystem dominance.",
                },
                {
                    name: "Meta Platforms",
                    strength:
                        "High-engagement social media networks for targeted digital advertising.",
                    threat: "Medium-High",
                    differentiator:
                        "Unrivaled social graphs and user attention capture.",
                },
            ],
        },
        swot: {
            strengths: [
                "Unmatched data assets and search user base worldwide",
                "World-class AI research infrastructure and custom hardware (TPUs)",
                "Diverse product ecosystem with nine products exceeding 1 billion users each",
            ],
            weaknesses: [
                "High dependency on advertising revenue (~75% of total revenue)",
                "Perceived slower commercialization of enterprise AI models compared to peers",
                "Ongoing antitrust litigation in multiple jurisdictions regarding search and ads",
            ],
            opportunities: [
                "Growth of Google Cloud Platform powered by Gemini AI and enterprise integrations",
                "Subscription revenue scaling (Google One, YouTube Premium, Workspace AI)",
                "Autonomous vehicle expansion via Waymo commercial deployments",
            ],
            threats: [
                "AI-native search engines bypass advertising monetization entirely",
                "Regulatory break-up remedies impacting search distribution agreements",
                "Increased CPU and GPU capital expenditure requirements impacting operating margins",
            ],
        },
    },
};

async function generateMockAnalysis(companyName, key) {
    const cleanName = String(companyName).toLowerCase().trim();
    let matchedKey = null;

    for (const presetName of Object.keys(PRESETS)) {
        if (cleanName.includes(presetName)) {
            matchedKey = presetName;
            break;
        }
    }

    if (matchedKey && PRESETS[matchedKey][key]) {
        return PRESETS[matchedKey][key];
    }

    const capName =
        companyName.charAt(0).toUpperCase() + companyName.slice(1);

    switch (key) {
        case "overview":
            return {
                headline: `${capName} is a prominent player in the modern market, driving digital initiatives and operational efficiency in its industry segment.`,
                revenue: "US$4.5B (Estimated)",
                employees: 12500,
                founded: 2008,
                headquarters: "Chicago, IL",
                ipo: "NYSE / NASDAQ Listed",
            };
        case "market_analysis":
            return {
                tam: `The addressable market for ${capName} is valued at approximately US$45B, with an expected compound annual growth rate of 9.5%.`,
                trends: [
                    "Growing emphasis on data security and regulatory compliance frameworks",
                    "Rapid adoption of automation tools to streamline operational workflows",
                    "Customer demand shifting toward personalized digital platforms",
                ],
                position: `Competitive player within the industry, positioned to capture growing market opportunities.`,
            };
        case "competitor_landscape":
            return {
                competitors: [
                    {
                        name: `${capName} Competitor Alpha`,
                        strength:
                            "Large global presence and deep-pocketed enterprise relationships.",
                        threat: "High",
                        differentiator: "End-to-end full service catalog bundle.",
                    },
                    {
                        name: `${capName} Competitor Beta`,
                        strength:
                            "Niche point solution with highly rated user experience.",
                        threat: "Medium",
                        differentiator: "Frictionless setup and low entry cost.",
                    },
                ],
            };
        case "swot":
            return {
                strengths: [
                    "Robust product portfolio addressing core customer needs",
                    "Experienced management team with proven execution track record",
                    "Positive customer retention rates in primary markets",
                ],
                weaknesses: [
                    "Slightly higher cost structure compared to legacy competitors",
                    "Dependence on third-party channels for international distribution",
                    "Need for modernization in older customer-facing applications",
                ],
                opportunities: [
                    "Integration of AI workflows to lower customer support overhead",
                    "Underserved international regions representing growth targets",
                    "Partner integrations to expand capabilities without built-out cost",
                ],
                threats: [
                    "Intensifying pricing competition from low-cost providers",
                    "Changing regulatory requirements in data privacy across key regions",
                    "Macroeconomic headwinds leading to budget delays",
                ],
            };
        default:
            return {};
    }
}

/**
 * Structured section generation (overview, market_analysis, competitor_landscape, swot)
 */
exports.generateAnalysis = async (companyName, key) => {
    if (!ai) {
        console.warn(
            `⚠️  No Gemini client — mock analysis for "${companyName}" / ${key}`
        );
        return generateMockAnalysis(companyName, key);
    }

    try {
        const promptFunc = {
            overview: prompts.overviewPrompt,
            market_analysis: prompts.marketAnalysisPrompt,
            competitor_landscape: prompts.competitorLandscapePrompt,
            swot: prompts.swotPrompt,
        }[key];

        if (!promptFunc) {
            throw new Error(`Unknown analysis key: ${key}`);
        }

        const prompt = promptFunc(companyName);
        const schema = schemas[key];

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: prompt,
            config: {
                systemInstruction: prompts.researchSystemPrompt,
                responseMimeType: "application/json",
                responseSchema: schema,
            },
        });

        const text = extractText(response);
        if (!text) {
            throw new Error("Empty response received from Gemini API");
        }

        return parseJsonResponse(text);
    } catch (err) {
        console.error(
            `❌ Gemini API call failed for section '${key}' (${companyName}):`,
            err.message || err
        );
        if (process.env.AI_STRICT === "1") {
            // When debugging: fail hard instead of silent mock
            throw err;
        }
        console.warn("Falling back to preset/mock generator due to API error.");
        return generateMockAnalysis(companyName, key);
    }
};

/**
 * Free-form chat reply while working on an existing plan
 */
exports.generateChatReply = async (companyName, userMessage) => {
    if (!ai) {
        return (
            `I've noted your message about **${companyName}**: *"${userMessage}"*. ` +
            `(AI is offline — set GEMINI_API_KEY in backend/.env to enable live replies.)`
        );
    }

    try {
        const response = await ai.models.generateContent({
            model: MODEL,
            contents: prompts.chatReplyPrompt(companyName, userMessage),
            config: {
                systemInstruction: prompts.chatSystemPrompt,
            },
        });
        const text = extractText(response).trim();
        if (!text) {
            throw new Error("Empty chat response from Gemini");
        }
        return text;
    } catch (err) {
        console.error("❌ Gemini chat reply failed:", err.message || err);
        return (
            `I received your note on **${companyName}**, but the AI service had an error. ` +
            `Please try again. (Detail: ${err.message || "unknown"})`
        );
    }
};

/**
 * C-suite persona reaction to a sales pitch
 */
exports.generatePersonaReply = async (persona, companyName, pitch) => {
    if (!ai) {
        return (
            `As the ${persona} of **${companyName}**, I've reviewed the pitch: *"${pitch}"*. ` +
            `(AI offline — add GEMINI_API_KEY to enable live persona simulation.)`
        );
    }

    try {
        const response = await ai.models.generateContent({
            model: MODEL,
            contents: prompts.personaReplyPrompt(persona, companyName, pitch),
            config: {
                systemInstruction: prompts.personaSystemPrompt(
                    persona,
                    companyName
                ),
            },
        });
        const text = extractText(response).trim();
        if (!text) {
            throw new Error("Empty persona response from Gemini");
        }
        return text;
    } catch (err) {
        console.error("❌ Gemini persona reply failed:", err.message || err);
        return (
            `As the ${persona} of **${companyName}**, I need more time to evaluate this pitch. ` +
            `(AI error: ${err.message || "unknown"})`
        );
    }
};

/**
 * Grader for Pitch Rehearsal Sandbox Session
 */
exports.generateRoleplayEvaluation = async (persona, companyName, transcript, swot) => {
    if (!ai) {
        return {
            score: 78,
            strengths: [
                "Clear value statement highlighting immediate efficiency gains",
                "Strong mapping of product capabilities to key enterprise initiatives",
                "Professional tone maintained throughout the dialogue"
            ],
            objections: [
                "Concerned about integration timeline and platform configuration friction",
                "Requested clear cost justification relative to competitors"
            ],
            recommendations: [
                "Provide a detailed 12-month ROI projection framework",
                "Address system integration security standards early in the pitch",
                "Offer a migration case study from a similar peer organization"
            ]
        };
    }

    try {
        const transcriptText = transcript.map(t => `${t.role.toUpperCase()}: ${t.content}`).join("\n");
        const prompt = `
        Evaluate the following sales pitch transcript where a rep is roleplaying against the ${persona} of ${companyName}.
        SWOT Context for ${companyName}: ${JSON.stringify(swot)}
        
        Transcript:
        ${transcriptText}
        
        Analyze the performance. Provide:
        1. An overall score (0 to 100) indicating buying probability or alignment quality.
        2. Top 3 strengths of the pitch.
        3. Core objections or gaps that the executive raised or that remain unaddressed (relate these to the company's SWOT weaknesses/threats if possible).
        4. Top 3 actionable recommendations for the rep to improve.
        `;

        const schema = {
            type: "OBJECT",
            properties: {
                score: { type: "INTEGER" },
                strengths: { type: "ARRAY", items: { type: "STRING" } },
                objections: { type: "ARRAY", items: { type: "STRING" } },
                recommendations: { type: "ARRAY", items: { type: "STRING" } }
            },
            required: ["score", "strengths", "objections", "recommendations"]
        };

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: prompt,
            config: {
                systemInstruction: "You are an expert sales performance coach grading an executive rehearsal sandbox.",
                responseMimeType: "application/json",
                responseSchema: schema
            }
        });

        const text = extractText(response);
        return parseJsonResponse(text);
    } catch (err) {
        console.error("❌ Gemini roleplay evaluation failed:", err);
        return {
            score: 72,
            strengths: ["Professional tone", "Explained product capabilities well"],
            objections: ["C-suite executive asked about integration complexity and total cost of ownership"],
            recommendations: ["Map benefits clearer to direct cost savings", "Cite concrete validation reference cases"]
        };
    }
};

exports.isAiEnabled = () => Boolean(ai);
exports.getModelName = () => MODEL;