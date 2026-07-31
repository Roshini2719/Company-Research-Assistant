const fs = require("fs");
const path = require("path");
const { pool } = require("../db");

async function seedDatabase() {
    const seedPath = path.join(__dirname, "..", "..", "database", "seed.sql");
    console.log("Seeding database using file:", seedPath);

    try {
        const seedSql = fs.readFileSync(seedPath, "utf8");
        await pool.query(seedSql);
        console.log("✅ Database seeded successfully!");
    } catch (err) {
        console.error("❌ Seeding failed:", err.message);
    } finally {
        await pool.end();
    }
}

seedDatabase();
