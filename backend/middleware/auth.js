const jwt = require("jsonwebtoken");
const { query } = require("../db");

module.exports = async function (req, res, next) {
    const authHeader = req.headers["authorization"] || req.headers["Authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({ success: false, error: "Access denied. No token provided." });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "InsightIQSecret123");
        
        // Fetch user and workspace details to ensure the user exists and data is fresh
        const userResult = await query(
            `SELECT u.id, u.full_name, u.email, u.role, u.workspace_id, w.name as workspace_name 
             FROM users u 
             JOIN workspaces w ON u.workspace_id = w.id 
             WHERE u.id = $1`,
            [decoded.id]
        );

        if (userResult.rows.length === 0) {
            return res.status(401).json({ success: false, error: "Access denied. User not found." });
        }

        req.user = userResult.rows[0];
        next();
    } catch (err) {
        return res.status(401).json({ success: false, error: "Invalid token." });
    }
};
