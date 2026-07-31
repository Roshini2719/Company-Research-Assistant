const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { initSchema } = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

// ---- API routes ----
app.use("/api/auth", require("./routes/auth"));
app.use("/api/plans", require("./routes/plans"));
app.use("/api/chat", require("./routes/chat"));

app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "InsightIQ Backend" });
});

// ---- Frontend static ----
app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use((err, req, res, next) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3000;

(async () => {
    try {
        await initSchema();
        app.listen(PORT, () => {
            console.log(`InsightIQ backend running on http://localhost:${PORT}`);
            console.log(`Frontend: http://localhost:${PORT}/pages/login.html`);
        });
    } catch (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
    }
})();
