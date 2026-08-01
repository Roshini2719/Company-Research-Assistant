const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { query, pool } = require("../db");

// Helper to validate email format
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

exports.register = async (req, res) => {
    const { full_name, email, password, workspace_name, role } = req.body;

    if (!full_name || !email || !password || !workspace_name) {
        return res.status(400).json({ success: false, error: "All fields (full_name, email, password, workspace_name) are required." });
    }

    if (!isValidEmail(email)) {
        return res.status(400).json({ success: false, error: "Invalid email format." });
    }

    if (password.length < 6) {
        return res.status(400).json({ success: false, error: "Password must be at least 6 characters long." });
    }

    // Check if email already exists
    try {
        const userExists = await query("SELECT id FROM users WHERE email = $1", [email]);
        if (userExists.rows.length > 0) {
            return res.status(400).json({ success: false, error: "Email is already in use." });
        }
    } catch (err) {
        console.error("Error checking user existence:", err);
        return res.status(500).json({ success: false, error: "Internal Server Error" });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        // 1. Create Workspace
        const workspaceRes = await client.query(
            "INSERT INTO workspaces (name) VALUES ($1) RETURNING id",
            [workspace_name]
        );
        const workspaceId = workspaceRes.rows[0].id;

        // 2. Hash Password
        const passwordHash = await bcrypt.hash(password, 10);

        // 3. Create User
        const resolvedRole = ["admin", "manager", "rep"].includes(role) ? role : "rep";
        const userRes = await client.query(
            `INSERT INTO users (workspace_id, full_name, email, password_hash, role) 
             VALUES ($1, $2, $3, $4, $5) RETURNING id, full_name, email, role, workspace_id`,
            [workspaceId, full_name, email, passwordHash, resolvedRole]
        );

        const user = userRes.rows[0];
        await client.query("COMMIT");

        // 4. Generate Token
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || "InsightIQSecret123", { expiresIn: "24h" });

        return res.status(201).json({
            success: true,
            token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role,
                workspace_id: user.workspace_id,
                workspace_name: workspace_name
            }
        });
    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Registration error:", err);
        return res.status(500).json({ success: false, error: "Registration failed." });
    } finally {
        client.release();
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, error: "Email and password are required." });
    }

    try {
        // Fetch user and workspace details
        const userRes = await query(
            `SELECT u.id, u.full_name, u.email, u.password_hash, u.role, u.workspace_id, w.name as workspace_name 
             FROM users u 
             JOIN workspaces w ON u.workspace_id = w.id 
             WHERE u.email = $1`,
            [email]
        );

        if (userRes.rows.length === 0) {
            return res.status(401).json({ success: false, error: "Invalid email or password." });
        }

        const user = userRes.rows[0];

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ success: false, error: "Invalid email or password." });
        }

        // Generate Token
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || "InsightIQSecret123", { expiresIn: "24h" });

        return res.json({
            success: true,
            token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role,
                workspace_id: user.workspace_id,
                workspace_name: user.workspace_name
            }
        });
    } catch (err) {
        console.error("Login error:", err);
        return res.status(500).json({ success: false, error: "Login failed." });
    }
};

// Google OAuth login
exports.googleLogin = async (req, res) => {
    const { email, full_name } = req.body;
    if (!email) {
        return res.status(400).json({ success: false, error: "Google email is required." });
    }

    try {
        const userRes = await query(
            `SELECT u.id, u.full_name, u.email, u.role, u.workspace_id, w.name as workspace_name 
             FROM users u JOIN workspaces w ON u.workspace_id = w.id 
             WHERE u.email = $1`,
            [email]
        );

        let user;
        let isNewUser = false;

        if (userRes.rows.length > 0) {
            user = userRes.rows[0];
        } else {
            isNewUser = true;
            const client = await pool.connect();
            try {
                await client.query("BEGIN");
                const displayName = full_name || email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
                const workspaceName = displayName + "'s Workspace";
                const wsRes = await client.query("INSERT INTO workspaces (name) VALUES ($1) RETURNING id", [workspaceName]);
                const workspaceId = wsRes.rows[0].id;
                const randomHash = await bcrypt.hash(Math.random().toString(36).slice(2) + Date.now(), 10);
                const newUserRes = await client.query(
                    `INSERT INTO users (workspace_id, full_name, email, password_hash, role) 
                     VALUES ($1, $2, $3, $4, 'rep') RETURNING id, full_name, email, role, workspace_id`,
                    [workspaceId, displayName, email, randomHash]
                );
                await client.query("COMMIT");
                user = { ...newUserRes.rows[0], workspace_name: workspaceName };
            } catch (err) {
                await client.query("ROLLBACK");
                throw err;
            } finally {
                client.release();
            }
        }

        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || "InsightIQSecret123", { expiresIn: "24h" });
        return res.json({
            success: true,
            token,
            isNewUser,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role,
                workspace_id: user.workspace_id,
                workspace_name: user.workspace_name
            }
        });
    } catch (err) {
        console.error("Google login error:", err);
        return res.status(500).json({ success: false, error: "Google login failed." });
    }
};