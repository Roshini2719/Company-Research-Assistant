const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const pool = new Pool({
    connectionString:
        process.env.DATABASE_URL ||
        "postgres://localhost:5432/insightiq",
});

pool.on("error", (err) => {
    console.error("Unexpected PostgreSQL pool error:", err.message);
});

function serialize(v) {
    if (v !== null && typeof v === "object") return JSON.stringify(v);
    return v;
}

async function query(text, params) {
    const start = Date.now();
    const res = await pool.query(text, params ? params.map(serialize) : params);
    return res;
}

async function initSchema() {
    const schema = fs.readFileSync(
        path.join(__dirname, "..", "database", "schema.sql"),
        "utf8"
    );
    await pool.query(schema);
    console.log("Database schema is ready.");
}

module.exports = { pool, query, initSchema };
