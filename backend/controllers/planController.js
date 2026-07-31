const { query } = require("../db");

// Check if user has permission to edit a specific plan
async function hasEditPermission(user, planId) {
    if (user.role === "admin" || user.role === "manager") {
        const checkRes = await query("SELECT id FROM plans WHERE id = $1 AND workspace_id = $2", [planId, user.workspace_id]);
        return checkRes.rows.length > 0;
    }
    
    // Reps can only edit plans they own
    const checkRes = await query("SELECT id FROM plans WHERE id = $1 AND owner_id = $2 AND workspace_id = $3", [planId, user.id, user.workspace_id]);
    return checkRes.rows.length > 0;
}

exports.getPlans = async (req, res) => {
    try {
        const plansRes = await query(
            `SELECT 
                p.id, 
                p.company_name, 
                p.industry, 
                p.status, 
                p.updated_at, 
                u.full_name as owner_name,
                COALESCE(c.pending_count, 0)::integer as pending_clarifications
             FROM plans p
             JOIN users u ON p.owner_id = u.id
             LEFT JOIN (
                 SELECT plan_id, COUNT(*) as pending_count 
                 FROM clarifications 
                 WHERE status = 'pending' 
                 GROUP BY plan_id
             ) c ON p.id = c.plan_id
             WHERE p.workspace_id = $1
             ORDER BY p.updated_at DESC`,
            [req.user.workspace_id]
        );

        return res.json({
            success: true,
            plans: plansRes.rows
        });
    } catch (err) {
        console.error("Error fetching plans:", err);
        return res.status(500).json({ success: false, error: "Internal Server Error" });
    }
};

exports.getPlanById = async (req, res) => {
    const { id } = req.params;

    try {
        const planRes = await query(
            `SELECT p.*, u.full_name as owner_name
             FROM plans p
             JOIN users u ON p.owner_id = u.id
             WHERE p.id = $1 AND p.workspace_id = $2`,
            [id, req.user.workspace_id]
        );

        if (planRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Plan not found." });
        }

        const plan = planRes.rows[0];

        // Determine if the logged-in user can edit this plan
        const canEdit = req.user.role === "admin" || req.user.role === "manager" || plan.owner_id === req.user.id;

        // Fetch plan sections
        const sectionsRes = await query(
            `SELECT id, section_key, title, content, sources, updated_at 
             FROM plan_sections 
             WHERE plan_id = $1 
             ORDER BY id ASC`,
            [id]
        );

        // Fetch clarifications
        const clarificationsRes = await query(
            `SELECT id, question, entity, options, resolved_option, status, created_at, resolved_at 
             FROM clarifications 
             WHERE plan_id = $1 
             ORDER BY created_at DESC`,
            [id]
        );

        // Structure the response exactly as expected by company.js and chat.js
        return res.json({
            success: true,
            plan: {
                id: plan.id,
                company_name: plan.company_name,
                industry: plan.industry,
                status: plan.status,
                owner_name: plan.owner_name,
                created_at: plan.created_at,
                updated_at: plan.updated_at,
                can_edit: canEdit
            },
            sections: sectionsRes.rows,
            clarifications: clarificationsRes.rows
        });
    } catch (err) {
        console.error("Error fetching plan by ID:", err);
        return res.status(500).json({ success: false, error: "Internal Server Error" });
    }
};

exports.updateSection = async (req, res) => {
    const { id, key } = req.params;
    const { title, content } = req.body;

    if (!content) {
        return res.status(400).json({ success: false, error: "Section content is required." });
    }

    try {
        const canModify = await hasEditPermission(req.user, id);
        if (!canModify) {
            return res.status(403).json({ success: false, error: "Access denied. You do not have permission to edit this plan." });
        }

        const resolvedTitle = title || key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

        await query(
            `INSERT INTO plan_sections (plan_id, section_key, title, content, updated_at)
             VALUES ($1, $2, $3, $4, now())
             ON CONFLICT (plan_id, section_key)
             DO UPDATE SET title = EXCLUDED.title, content = EXCLUDED.content, updated_at = now()`,
            [id, key, resolvedTitle, content]
        );

        // Trigger timestamp update on main plan
        await query("UPDATE plans SET updated_at = now() WHERE id = $1", [id]);

        return res.json({ success: true });
    } catch (err) {
        console.error("Error updating section:", err);
        return res.status(500).json({ success: false, error: "Failed to update section." });
    }
};

exports.finalizePlan = async (req, res) => {
    const { id } = req.params;

    try {
        const canModify = await hasEditPermission(req.user, id);
        if (!canModify) {
            return res.status(403).json({ success: false, error: "Access denied. You do not have permission to edit this plan." });
        }

        const finalizeRes = await query(
            "UPDATE plans SET status = 'finalized', updated_at = now() WHERE id = $1 RETURNING id",
            [id]
        );

        if (finalizeRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Plan not found." });
        }

        return res.json({ success: true });
    } catch (err) {
        console.error("Error finalizing plan:", err);
        return res.status(500).json({ success: false, error: "Failed to finalize plan." });
    }
};

exports.deletePlan = async (req, res) => {
    const { id } = req.params;

    try {
        const canModify = await hasEditPermission(req.user, id);
        if (!canModify) {
            return res.status(403).json({ success: false, error: "Access denied. You do not have permission to edit this plan." });
        }

        const deleteRes = await query("DELETE FROM plans WHERE id = $1 RETURNING id", [id]);
        if (deleteRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Plan not found." });
        }

        return res.json({ success: true });
    } catch (err) {
        console.error("Error deleting plan:", err);
        return res.status(500).json({ success: false, error: "Failed to delete plan." });
    }
};
