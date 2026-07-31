const express = require("express");
const { query } = require("../db");
const { requireAuth } = require("../middleware/auth");
const { processMessage, resolveOptionInto, SECTION_LABELS } = require("../agent/engine");
const { COMPANIES } = require("../agent/sources");

const router = express.Router();
router.use(requireAuth);

// Resolved conflict entities for a plan, mapped entity -> true
async function loadResolved(planId) {
    const res = await query(
        "SELECT entity FROM clarifications WHERE plan_id = $1 AND status = 'resolved'",
        [planId]
    );
    const map = {};
    for (const r of res.rows) map[r.entity] = true;
    return map;
}

async function saveMessage(planId, userId, role, content, meta = {}) {
    return query(
        "INSERT INTO messages (plan_id, user_id, role, content, meta) VALUES ($1, $2, $3, $4, $5)",
        [planId, userId, role, content, meta]
    );
}

// ---------- Chat ----------
router.post("/", async (req, res) => {
    try {
        const { message, plan_id } = req.body || {};
        if (!message || !String(message).trim()) {
            return res.status(400).json({ error: "message is required" });
        }
        const text = String(message).trim();

        let plan = null;
        if (plan_id) {
            const p = await query(
                "SELECT * FROM plans WHERE id = $1 AND workspace_id = $2",
                [Number(plan_id), req.user.workspaceId]
            );
            if (p.rows.length) plan = p.rows[0];
        }

        // Conversational state: previously resolved conflicts feed the agent
        const resolvedByEntity = plan ? await loadResolved(plan.id) : {};

        await saveMessage(plan && plan.id, req.user.id, "user", text);

        const out = processMessage(text, { resolvedByEntity });
        let newPlanId = plan && plan.id;
        let clarificationId = null;

        if (out.action === "create_plan") {
            // Upsert plan for this company in the workspace
            if (!plan) {
                const created = await query(
                    `INSERT INTO plans (workspace_id, owner_id, company_name, industry)
                     VALUES ($1, $2, $3, $4) RETURNING *`,
                    [req.user.workspaceId, req.user.id, out.company.name, out.company.industry]
                );
                plan = created.rows[0];
                newPlanId = plan.id;
            } else {
                await query("UPDATE plans SET industry = $2, updated_at = now() WHERE id = $1", [
                    plan.id,
                    out.company.industry,
                ]);
            }

            for (const section of out.sections) {
                await query(
                    `INSERT INTO plan_sections (plan_id, section_key, title, content, sources)
                     VALUES ($1, $2, $3, $4, $5)
                     ON CONFLICT (plan_id, section_key)
                     DO UPDATE SET title = EXCLUDED.title, content = EXCLUDED.content,
                                   sources = EXCLUDED.sources, updated_at = now()`,
                    [plan.id, section.key, section.title, section.content, section.sources]
                );
            }

            // Create clarification prompt for the first pending conflict
            if (out.clarification && !resolvedByEntity[out.clarification.entity]) {
                const clar = await query(
                    `INSERT INTO clarifications (plan_id, user_id, question, entity, options)
                     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                    [
                        plan.id,
                        req.user.id,
                        out.clarification.question,
                        out.clarification.entity,
                        [out.clarification.optionA, out.clarification.optionB],
                    ]
                );
                clarificationId = clar.rows[0].id;
            }
        } else if (out.action === "edit_section") {
            if (!plan) {
                await saveMessage(null, req.user.id, "assistant",
                    "I need an active plan before I can edit sections. Generate one first, e.g. \"Generate an account plan for Salesforce\".");
                return res.json({ reply: "Please generate a plan first before editing.", planId: null, clarification: null });
            }
            await query(
                `INSERT INTO plan_sections (plan_id, section_key, title, content, sources)
                 VALUES ($1, $2, $3, $4, $5)
                 ON CONFLICT (plan_id, section_key)
                 DO UPDATE SET content = EXCLUDED.content, updated_at = now()`,
                [
                    plan.id,
                    out.edit.sectionKey,
                    SECTION_LABELS[out.edit.sectionKey],
                    { note: out.edit.content },
                    [],
                ]
            );
            await query("UPDATE plans SET updated_at = now() WHERE id = $1", [plan.id]);
        }

        await saveMessage(
            newPlanId,
            req.user.id,
            "assistant",
            out.reply,
            { intent: out.intent, clarification: out.clarification ? out.clarification.entity : null }
        );

        res.json({
            reply: out.reply,
            intent: out.intent,
            planId: newPlanId,
            clarification: out.clarification || null,
            clarificationId,
            pendingCount: out.pendingCount || 0,
        });
    } catch (err) {
        console.error("Chat error:", err);
        res.status(500).json({ error: "Agent request failed" });
    }
});

// ---------- Resolve clarification ----------
router.post("/resolve", async (req, res) => {
    try {
        const { clarification_id, choice_index } = req.body || {};
        if (!clarification_id) return res.status(400).json({ error: "clarification_id is required" });

        const clarRes = await query(
            `SELECT c.*, p.company_name, p.owner_id, p.workspace_id
             FROM clarifications c
             JOIN plans p ON p.id = c.plan_id
             WHERE c.id = $1`,
            [clarification_id]
        );
        if (!clarRes.rows.length) return res.status(404).json({ error: "Clarification not found" });

        const clar = clarRes.rows[0];
        if (clar.workspace_id !== req.user.workspaceId) {
            return res.status(403).json({ error: "Clarification is not in your workspace" });
        }

        const choice = Number(choice_index) === 1 ? 1 : 0;
        const company = COMPANIES[clar.company_name.toLowerCase().replace(/[^a-z]/g, "")];
        if (!company) return res.status(500).json({ error: "Knowledge base entry missing" });

        const conflict = (company.conflicts || []).find((c) => c.entity === clar.entity);
        if (!conflict) return res.status(500).json({ error: "Conflict definition missing" });

        const { sectionKey, section, choiceLabel } = resolveOptionInto(company, conflict, choice);

        await query(
            `UPDATE plan_sections SET content = $3, sources = $4, updated_at = now()
             WHERE plan_id = $1 AND section_key = $2`,
            [clar.plan_id, sectionKey, section.content, section.sources]
        );
        await query(
            `UPDATE clarifications SET status = 'resolved', resolved_option = $2, resolved_at = now()
             WHERE id = $1`,
            [clar.id, choiceLabel]
        );
        await query("UPDATE plans SET updated_at = now() WHERE id = $1", [clar.plan_id]);

        const pending = await query(
            "SELECT COUNT(*)::int AS n FROM clarifications WHERE plan_id = $1 AND status = 'pending'",
            [clar.plan_id]
        );

        await saveMessage(
            clar.plan_id,
            req.user.id,
            "assistant",
            `Resolved: ${clar.question} — using "${choiceLabel}". Plan updated.`
        );

        res.json({
            ok: true,
            planId: clar.plan_id,
            section: { section_key: sectionKey, ...section },
            pendingCount: pending.rows[0].n,
        });
    } catch (err) {
        console.error("Resolve error:", err);
        res.status(500).json({ error: "Could not resolve clarification" });
    }
});

module.exports = router;
