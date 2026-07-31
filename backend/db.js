const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || undefined,
});

pool.on("error", (err) => {
    console.error("Unexpected PostgreSQL pool error:", err.message);
});

pool.connect()
    .then((client) => {
        console.log("✅ PostgreSQL Connected");
        client.release();
    })
    .catch((err) => {
        console.error("❌ Database Error:", err.message);
    });

function serialize(value) {
    if (value !== null && typeof value === "object") {
        return JSON.stringify(value);
    }
    return value;
}

async function query(text, params) {
    return pool.query(
        text,
        params ? params.map(serialize) : params
    );
}

async function initSchema() {
    const schemaPath = path.join(
        __dirname,
        "..",
        "database",
        "schema.sql"
    );

    console.log("Schema file:", schemaPath);

    const schema = fs.readFileSync(schemaPath, "utf8");

   console.log("First 500 characters of schema:");
console.log(schema.substring(0, 500));

console.log("RUNNING NEW DB.JS");
await pool.query(schema);

    console.log("✅ Database schema is ready.");
}

module.exports = {
    pool,
    query,
    initSchema
};