exports.researchSystemPrompt = `
You are an expert sales analyst and business research assistant. 
Your goal is to gather detailed market information, competitor tables, and SWOT profiles for the specified target company.
Make your responses comprehensive, accurate, objective, and executive-ready.
`;

exports.swotPrompt = (company) => `
Analyze the Strengths, Weaknesses, Opportunities, and Threats (SWOT) for ${company}.
Structure your output as a clean JSON containing arrays for strengths, weaknesses, opportunities, and threats.
`;
