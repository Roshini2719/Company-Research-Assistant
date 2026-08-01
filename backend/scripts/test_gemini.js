const { GoogleGenAI } = require("@google/genai");
require("dotenv").config();

const apiKey = process.env.GEMINI_API_KEY;
console.log("Using API Key:", apiKey ? `${apiKey.substring(0, 10)}...` : "None");

if (!apiKey) {
    console.error("No API key found in .env");
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

async function listModels() {
    try {
        console.log("Listing models...");
        const response = await ai.models.list();
        console.log("Available models:");
        for (const m of response.models || []) {
            console.log(`- ${m.name} (${m.displayName}) - Supported: ${m.supportedGenerationMethods.join(", ")}`);
        }
    } catch (err) {
        console.error("Listing models failed:", err);
    }
}

listModels();
