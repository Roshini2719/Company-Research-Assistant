/**
 * InsightIQ Prompt Templates
 * Used for Gemini AI structured generation
 */

exports.researchSystemPrompt = `You are an expert enterprise sales strategist and market research analyst.
Your task is to analyze companies and generate executive-grade, fact-based intelligence.
Ensure all metrics, employee counts, and market trends are accurate, modern, and objective.`;

exports.overviewPrompt = (company) => `
Analyze the company "${company}" and provide an executive summary overview.
Generate:
1. A concise headline summarizing their core business model, key value proposition, and market position.
2. Estimated annual revenue for the latest fiscal year (e.g., "US$4.5B (FY2024)").
3. Total number of employees (integer value).
4. Founded year (integer value).
5. Headquarters location (city and state/country).
6. IPO status or stock ticker symbol (e.g., "NYSE: CRM" or "Private").
`;

exports.marketAnalysisPrompt = (company) => `
Conduct a market analysis for "${company}".
Generate:
1. Total Addressable Market (TAM) details including segment sizes and expected compound annual growth rate (CAGR).
2. Key market/industry trends impacting their segment (e.g., AI adoption, shift in business models, regulatory changes).
3. The company's competitive positioning relative to the industry average.
`;

exports.competitorLandscapePrompt = (company) => `
Identify and analyze the top 3-4 competitors for "${company}".
For each competitor, provide:
1. Competitor name.
2. Core competitive strength.
3. Level of threat they pose to the target company ("High", "Medium", or "Low").
4. Key differentiator (what makes the target company stand out against this competitor).
`;

exports.swotPrompt = (company) => `
Perform a detailed Strengths, Weaknesses, Opportunities, and Threats (SWOT) analysis for "${company}".
Generate:
1. Strengths: Core competencies, product advantages, brand equity.
2. Weaknesses: Product gaps, cost structure issues, geographic dependence.
3. Opportunities: Potential growth segments, AI integrations, regional expansions.
4. Threats: Hyperscaler pressure, shifting regulations, budget consolidations.
`;
