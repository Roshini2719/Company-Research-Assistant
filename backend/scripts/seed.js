const fs = require("fs");
const path = require("path");
const { pool, initSchema } = require("../db");

async function seedDatabase() {
    try {
        console.log("Initializing database schema...");
        await initSchema();
        
        const seedPath = path.join(__dirname, "..", "..", "database", "seed.sql");
        console.log("Seeding database using file:", seedPath);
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

