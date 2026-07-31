// Demo seed: reset schema + insert workspace, users, sample plans.
// Run: npm run seed
require("dotenv").config();
const bcrypt = require("bcrypt");
const { pool, query } = require("../db");

async function run() {
    const schema = require("fs").readFileSync(
        require("path").join(__dirname, "..", "..", "database", "schema.sql"),
        "utf8"
    );
    await query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    await query(schema);

    const hash = await bcrypt.hash("Password123!", 10);

    const ws = await query(
        "INSERT INTO workspaces (name) VALUES ($1) RETURNING id",
        ["Acme Corp Sales Team"]
    );
    const wsId = ws.rows[0].id;

    const users = await query(
        `INSERT INTO users (workspace_id, full_name, email, password_hash, role) VALUES
         ($1, 'Ava Admin',    'admin@insightiq.dev',    $2, 'admin'),
         ($1, 'Maya Manager', 'manager@insightiq.dev', $2, 'manager'),
         ($1, 'Ray Rep',      'rep@insightiq.dev',     $2, 'rep')
         RETURNING id, full_name, role`,
        [wsId, hash]
    );

    const rep = users.rows.find((u) => u.role === "rep");

    // Sample plans
    const plans = await query(
        `INSERT INTO plans (workspace_id, owner_id, company_name, industry, status) VALUES
         ($1, $2, 'Salesforce', 'Enterprise SaaS / CRM', 'finalized'),
         ($1, $2, 'Snowflake',  'Data Cloud / Analytics', 'draft')
         RETURNING id, company_name`,
        [wsId, rep.id]
    );

    const { buildSection } = require("../agent/engine");
    const { COMPANIES } = require("../agent/sources");

    for (const p of plans.rows) {
        const company = COMPANIES[p.company_name.toLowerCase().replace(/[^a-z]/g, "")];
        if (!company) continue;
        for (const key of ["overview", "market_analysis", "competitor_landscape", "swot"]) {
            const s = buildSection(company, key);
            await query(
                `INSERT INTO plan_sections (plan_id, section_key, title, content, sources)
                 VALUES ($1, $2, $3, $4, $5)`,
                [p.id, key, s.title, s.content, s.sources]
            );
        }
        const userMsg = `Generate an account plan for ${p.company_name}`;
        const aiMsg = `Research complete. Account plan for ${p.company_name} generated.`;
        await query(
            `INSERT INTO messages (plan_id, user_id, role, content, meta) VALUES
             ($1, $2, 'user', $3, '{"intent":"generate_plan"}'),
             ($1, $2, 'assistant', $4, '{"intent":"generate_plan"}')`,
            [p.id, rep.id, userMsg, aiMsg]
        );
    }

    console.log("Seed complete.");
    console.log("Demo users (password: Password123!):");
    for (const u of users.rows) {
        console.log(`  ${u.role.padEnd(7)} ${u.full_name} <${u.role}@insightiq.dev>`);
    }
    console.log("Demo plans:", plans.rows.map((p) => `${p.company_name} (#${p.id})`).join(", "));
    await pool.end();
}

run().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
});
