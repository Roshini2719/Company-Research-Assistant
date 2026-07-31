const { query } = require("../db");

exports.getCompanyDetails = async (req, res) => {
    const { name } = req.query;

    if (!name) {
        return res.status(400).json({ success: false, error: "Company name parameter is required." });
    }

    try {
        const plans = await query(
            "SELECT * FROM plans WHERE company_name ILIKE $1 AND workspace_id = $2 LIMIT 1",
            [`%${name}%`, req.user.workspace_id]
        );

        if (plans.rows.length === 0) {
            return res.json({
                success: true,
                message: `No existing account plan for ${name} found.`,
                exists: false
            });
        }

        return res.json({
            success: true,
            exists: true,
            plan: plans.rows[0]
        });
    } catch (err) {
        console.error("Error in getCompanyDetails:", err);
        return res.status(500).json({ success: false, error: "Internal Server Error" });
    }
};
