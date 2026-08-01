require("dotenv").config();
const llmService = require("../services/llmService");

(async () => {
    const testCompany = "Stripe";
    console.log(`=== Testing Dynamic AI Integration for company: ${testCompany} ===`);

    if (!llmService.isAiEnabled()) {
        console.error("❌ AI is not enabled! Make sure GEMINI_API_KEY is set in .env");
        process.exit(1);
    }

    try {
        // 1. Test generateNewsSources
        console.log("\n1. Testing generateNewsSources...");
        const news = await llmService.generateNewsSources(testCompany);
        console.log("Output news sources:", JSON.stringify(news, null, 2));

        // 2. Test generateSignals
        console.log("\n2. Testing generateSignals...");
        const signals = await llmService.generateSignals(testCompany);
        console.log("Output signals:", JSON.stringify(signals, null, 2));

        // 3. Test generateBuyingCommittee
        console.log("\n3. Testing generateBuyingCommittee...");
        const committee = await llmService.generateBuyingCommittee(testCompany);
        console.log("Output buying committee:", JSON.stringify(committee, null, 2));

        // 4. Test generateClarificationQuestion
        console.log("\n4. Testing generateClarificationQuestion...");
        const mockOverview = {
            headline: "Stripe is a financial infrastructure platform for the internet.",
            revenue: "US$14.3B (FY2023)",
            employees: 8000,
            founded: 2010,
            headquarters: "South San Francisco, CA",
            ipo: "Private"
        };
        const clarification = await llmService.generateClarificationQuestion(testCompany, mockOverview);
        console.log("Output clarification question:", JSON.stringify(clarification, null, 2));

        // 5. Test generateAnalysis with new inline confidence metadata
        console.log("\n5. Testing generateAnalysis (overview with confidence)...");
        const analysis = await llmService.generateAnalysis(testCompany, "overview");
        console.log("Output overview analysis:", JSON.stringify(analysis, null, 2));

        console.log("\n✅ ALL AI INTEGRATION TESTS COMPLETED SUCCESSFULLY!");
    } catch (err) {
        console.error("\n❌ Dynamic AI Integration Test FAILED:", err);
    }
})();
