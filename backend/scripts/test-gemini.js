const { GoogleGenAI } = require("@google/genai");
require("dotenv").config();

const apiKey = process.env.GEMINI_API_KEY;
console.log("Checking API key:", apiKey ? apiKey.substring(0, 10) + "..." : "none");

if (!apiKey) {
    console.error("No API key set!");
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

(async () => {
    try {
        console.log("Sending a test prompt to Gemini...");
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: "Say hello!",
        });
        console.log("Response text:", response.text ? response.text.trim() : JSON.stringify(response));
        console.log("✅ Gemini API integration is working perfectly!");
    } catch (err) {
        console.error("❌ Gemini API call failed:", err);
    }
})();
