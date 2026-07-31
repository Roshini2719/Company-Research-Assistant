const { query } = require("../db");

exports.getHistory = async (req, res) => {
    const { q, status } = req.query;
    const workspaceId = req.user.workspace_id;

    try {
        let sql = `
            SELECT p.id, p.company_name, p.industry, p.status, p.updated_at, u.full_name as owner_name
            FROM plans p
            JOIN users u ON p.owner_id = u.id
            WHERE p.workspace_id = $1
        `;
        const params = [workspaceId];
        let paramIndex = 2;

        if (status) {
            sql += ` AND p.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        if (q) {
            sql += ` AND (p.company_name ILIKE $${paramIndex} OR p.industry ILIKE $${paramIndex} OR u.full_name ILIKE $${paramIndex})`;
            params.push(`%${q}%`);
            paramIndex++;
        }

        sql += " ORDER BY p.updated_at DESC";

        const results = await query(sql, params);

        return res.json({
            success: true,
            plans: results.rows
        });
    } catch (err) {
        console.error("Error in getHistory:", err);
        return res.status(500).json({ success: false, error: "Internal Server Error" });
    }
};
