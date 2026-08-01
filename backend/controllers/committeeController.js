const { query } = require("../db");

exports.getCommittee = async (req, res) => {
    const { plan_id } = req.query;

    if (!plan_id) {
        return res.status(400).json({ success: false, error: "plan_id query parameter is required." });
    }

    try {
        const committeeRes = await query(
            `SELECT c.* FROM buying_committee c
             JOIN plans p ON c.plan_id = p.id
             WHERE c.plan_id = $1 AND p.workspace_id = $2
             ORDER BY c.id ASC`,
            [plan_id, req.user.workspace_id]
        );

        return res.json({
            success: true,
            committee: committeeRes.rows
        });
    } catch (err) {
        console.error("Error fetching buying committee:", err);
        return res.status(500).json({ success: false, error: "Failed to fetch buying committee." });
    }
};

exports.addCommitteeMember = async (req, res) => {
    const { plan_id, name, role, category, influence_level, sentiment, parent_id, warm_path } = req.body;

    if (!plan_id || !name || !role || !category) {
        return res.status(400).json({ success: false, error: "plan_id, name, role, and category are required fields." });
    }

    try {
        // Verify plan permissions
        const planRes = await query(
            "SELECT id FROM plans WHERE id = $1 AND workspace_id = $2",
            [plan_id, req.user.workspace_id]
        );

        if (planRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Plan not found in your workspace." });
        }

        const influence = influence_level || "Medium";
        const sent = sentiment || "Neutral";
        const wp = warm_path || `${req.user.full_name} -> Internal Reference`;

        const newMember = await query(
            `INSERT INTO buying_committee (plan_id, name, role, category, influence_level, sentiment, warm_path, parent_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [plan_id, name, role, category, influence, sent, wp, parent_id || null]
        );

        return res.status(201).json({
            success: true,
            member: newMember.rows[0]
        });
    } catch (err) {
        console.error("Error adding committee member:", err);
        return res.status(500).json({ success: false, error: "Failed to add committee member." });
    }
};

exports.updateCommitteeMember = async (req, res) => {
    const { id } = req.params;
    const { name, role, category, influence_level, sentiment, parent_id, warm_path } = req.body;

    try {
        // Verify permission
        const checkRes = await query(
            `SELECT c.id, p.workspace_id FROM buying_committee c
             JOIN plans p ON c.plan_id = p.id
             WHERE c.id = $1`,
            [id]
        );

        if (checkRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Committee member not found." });
        }

        if (checkRes.rows[0].workspace_id !== req.user.workspace_id) {
            return res.status(403).json({ success: false, error: "Access denied." });
        }

        const updateRes = await query(
            `UPDATE buying_committee
             SET name = COALESCE($1, name),
                 role = COALESCE($2, role),
                 category = COALESCE($3, category),
                 influence_level = COALESCE($4, influence_level),
                 sentiment = COALESCE($5, sentiment),
                 parent_id = $6,
                 warm_path = COALESCE($7, warm_path)
             WHERE id = $8
             RETURNING *`,
            [name, role, category, influence_level, sentiment, parent_id, warm_path, id]
        );

        return res.json({
            success: true,
            member: updateRes.rows[0]
        });
    } catch (err) {
        console.error("Error updating committee member:", err);
        return res.status(500).json({ success: false, error: "Failed to update committee member." });
    }
};

exports.deleteCommitteeMember = async (req, res) => {
    const { id } = req.params;

    try {
        const checkRes = await query(
            `SELECT c.id, p.workspace_id FROM buying_committee c
             JOIN plans p ON c.plan_id = p.id
             WHERE c.id = $1`,
            [id]
        );

        if (checkRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Committee member not found." });
        }

        if (checkRes.rows[0].workspace_id !== req.user.workspace_id) {
            return res.status(403).json({ success: false, error: "Access denied." });
        }

        // Set parent_id of children to NULL first (handled by postgres REFERENCES ON DELETE SET NULL, but let's be safe)
        await query("UPDATE buying_committee SET parent_id = NULL WHERE parent_id = $1", [id]);
        await query("DELETE FROM buying_committee WHERE id = $1", [id]);

        return res.json({ success: true });
    } catch (err) {
        console.error("Error deleting committee member:", err);
        return res.status(500).json({ success: false, error: "Failed to delete committee member." });
    }
};
