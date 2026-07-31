const { query } = require("../db");

exports.getDashboardStats = async (req, res) => {
    try {
        const workspaceId = req.user.workspace_id;

        // Count total plans
        const totalPlansRes = await query("SELECT COUNT(*)::integer FROM plans WHERE workspace_id = $1", [workspaceId]);
        
        // Count finalized plans
        const finalizedPlansRes = await query("SELECT COUNT(*)::integer FROM plans WHERE workspace_id = $1 AND status = 'finalized'", [workspaceId]);

        // Count pending clarifications across workspace plans
        const pendingClarificationsRes = await query(
            `SELECT COUNT(*)::integer 
             FROM clarifications c
             JOIN plans p ON c.plan_id = p.id
             WHERE p.workspace_id = $1 AND c.status = 'pending'`,
            [workspaceId]
        );

        return res.json({
            success: true,
            stats: {
                total_plans: totalPlansRes.rows[0].count,
                finalized_plans: finalizedPlansRes.rows[0].count,
                draft_plans: totalPlansRes.rows[0].count - finalizedPlansRes.rows[0].count,
                pending_clarifications: pendingClarificationsRes.rows[0].count
            }
        });
    } catch (err) {
        console.error("Error in getDashboardStats:", err);
        return res.status(500).json({ success: false, error: "Internal Server Error" });
    }
};
