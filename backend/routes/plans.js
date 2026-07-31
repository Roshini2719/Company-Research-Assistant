const express = require("express");
const { query } = require("../db");
const { requireAuth, canEditPlan, canDeletePlan } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// ---------- List plans (workspace-scoped) ----------
router.get("/", async (req, res) => {
    try {
        const result = await query(
            `SELECT p.id, p.company_name, p.industry, p.status,
                    p.created_at, p.updated_at, p.owner_id,
                    u.full_name AS owner_name,
                    COALESCE(c.pending, 0)::int AS pending_clarifications
             FROM plans p
             JOIN users u ON u.id = p.owner_id
             LEFT JOIN (
                SELECT plan_id, COUNT(*) AS pending FROM clarifications
                WHERE status = 'pending' GROUP BY plan_id
             ) c ON c.plan_id = p.id
             WHERE p.workspace_id = $1
             ORDER BY p.updated_at DESC`,
            [req.user.workspaceId]
        );
        res.json({ plans: result.rows });
    } catch (err) {
        console.error("List plans error:", err);
        res.status(500).json({ error: "Could not load plans" });
    }
});

// ---------- Plan detail ----------
router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const planResult = await query(
            `SELECT p.*, u.full_name AS owner_name, u.role AS owner_role
             FROM plans p JOIN users u ON u.id = p.owner_id
             WHERE p.id = $1 AND p.workspace_id = $2`,
            [id, req.user.workspaceId]
        );
        if (!planResult.rows.length) return res.status(404).json({ error: "Plan not found" });
        const plan = planResult.rows[0];

        const sectionsResult = await query(
            "SELECT section_key, title, content, sources, updated_at FROM plan_sections WHERE plan_id = $1",
            [id]
        );

        const clarResult = await query(
            `SELECT id, question, entity, options, status, resolved_option
             FROM clarifications WHERE plan_id = $1 ORDER BY created_at DESC`,
            [id]
        );

        const canEdit = canEditPlan(plan, req.user);

        res.json({
            plan: { ...plan, can_edit: canEdit },
            sections: sectionsResult.rows,
            clarifications: clarResult.rows,
        });
    } catch (err) {
        console.error("Plan detail error:", err);
        res.status(500).json({ error: "Could not load plan" });
    }
});

// ---------- Messages / conversational state ----------
router.get("/:id/messages", async (req, res) => {
    try {
        const result = await query(
            `SELECT m.id, m.role, m.content, m.meta, m.created_at,
                    u.full_name AS user_name
             FROM messages m LEFT JOIN users u ON u.id = m.user_id
             WHERE m.plan_id = $1 ORDER BY m.created_at ASC`,
            [req.params.id]
        );
        res.json({ messages: result.rows });
    } catch (err) {
        console.error("Messages error:", err);
        res.status(500).json({ error: "Could not load messages" });
    }
});

// ---------- Create plan (agent / manual) ----------
router.post("/", async (req, res) => {
    try {
        const { company_name, industry } = req.body || {};
        if (!company_name) return res.status(400).json({ error: "company_name is required" });

        const result = await query(
            `INSERT INTO plans (workspace_id, owner_id, company_name, industry)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [req.user.workspaceId, req.user.id, company_name, industry || null]
        );
        res.status(201).json({ plan: result.rows[0] });
    } catch (err) {
        console.error("Create plan error:", err);
        res.status(500).json({ error: "Could not create plan" });
    }
});

// ---------- Upsert section (RBAC edit) ----------
router.put("/:id/sections/:key", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const key = req.params.key;
        const { title, content, sources } = req.body || {};

        const planResult = await query("SELECT * FROM plans WHERE id = $1", [id]);
        if (!planResult.rows.length) return res.status(404).json({ error: "Plan not found" });
        if (!canEditPlan(planResult.rows[0], req.user)) {
            return res.status(403).json({ error: "You can only edit your own plans" });
        }

        const upsert = await query(
            `INSERT INTO plan_sections (plan_id, section_key, title, content, sources)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (plan_id, section_key)
             DO UPDATE SET title = EXCLUDED.title, content = EXCLUDED.content,
                           sources = EXCLUDED.sources, updated_at = now()
             RETURNING section_key, title, content, sources, updated_at`,
            [id, key, title || "", content || {}, sources || []]
        );

        await query("UPDATE plans SET updated_at = now() WHERE id = $1", [id]);

        res.json({ section: upsert.rows[0] });
    } catch (err) {
        console.error("Section update error:", err);
        res.status(500).json({ error: "Could not update section" });
    }
});

// ---------- Finalize ----------
router.post("/:id/finalize", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const planResult = await query("SELECT * FROM plans WHERE id = $1", [id]);
        if (!planResult.rows.length) return res.status(404).json({ error: "Plan not found" });
        if (!canEditPlan(planResult.rows[0], req.user)) {
            return res.status(403).json({ error: "You can only finalize your own plans" });
        }

        await query("UPDATE plans SET status = 'finalized', updated_at = now() WHERE id = $1", [id]);
        res.json({ ok: true, status: "finalized" });
    } catch (err) {
        console.error("Finalize error:", err);
        res.status(500).json({ error: "Could not finalize plan" });
    }
});

// ---------- Delete ----------
router.delete("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const planResult = await query("SELECT * FROM plans WHERE id = $1", [id]);
        if (!planResult.rows.length) return res.status(404).json({ error: "Plan not found" });
        if (!canDeletePlan(planResult.rows[0], req.user)) {
            return res.status(403).json({ error: "You can only delete your own plans" });
        }
        await query("DELETE FROM plans WHERE id = $1", [id]);
        res.json({ ok: true });
    } catch (err) {
        console.error("Delete plan error:", err);
        res.status(500).json({ error: "Could not delete plan" });
    }
});

module.exports = router;
