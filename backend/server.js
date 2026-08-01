const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { initSchema } = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

// Log every request
app.use((req, res, next) => {
    console.log(req.method, req.url);
    next();
});

// API Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/plans", require("./routes/plans"));
app.use("/api/chat", require("./routes/chat"));
app.use("/api/company", require("./routes/company"));
app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/api/history", require("./routes/history"));
app.use("/api/signals", require("./routes/signals"));
app.use("/api/committee", require("./routes/committee"));
app.use("/api/crm", require("./routes/crm"));
app.use("/api/roleplay", require("./routes/roleplay"));

app.get("/api/health", (req, res) => {
    res.json({
        status: "ok"
    });
});

// Frontend
app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({
        message: "Internal Server Error"
    });
});

const PORT = process.env.PORT || 3000;

(async () => {

    try {

        await initSchema();

        app.listen(PORT, () => {
            console.log("Server running");
            console.log(`http://localhost:${PORT}`);
            console.log(`Login Page -> http://localhost:${PORT}/pages/login.html`);
            if (process.env.GEMINI_API_KEY) {
                console.log("AI: GEMINI_API_KEY is set");
            } else {
                console.log("AI: GEMINI_API_KEY is NOT set — research will use mock data");
            }
        });

    } catch (err) {

        console.error(err);

    }

})();