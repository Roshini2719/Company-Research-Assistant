const express = require("express");
const bcrypt = require("bcrypt");
const { query } = require("../db");
const { signToken, requireAuth } = require("../middleware/auth");

const router = express.Router();
const SALT_ROUNDS = 10;

router.post("/register", async (req, res) => {
    try {
        const { full_name, email, password, workspace_name, role = "rep" } = req.body || {};
        if (!full_name || !email || !password || !workspace_name) {
            return res.status(400).json({ error: "full_name, email, password, and workspace_name are required" });
        }
        if (String(password).length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters" });
        }

        const existing = await query("SELECT id FROM users WHERE email = $1", [email.toLowerCase()]);
        if (existing.rows.length) {
            return res.status(409).json({ error: "An account with this email already exists" });
        }

        const hash = await bcrypt.hash(password, SALT_ROUNDS);

        const ws = await query(
            "INSERT INTO workspaces (name) VALUES ($1) RETURNING id, name",
            [workspace_name]
        );
        const wsId = ws.rows[0].id;

        const user = await query(
            `INSERT INTO users (workspace_id, full_name, email, password_hash, role)
             VALUES ($1, $2, $3, $4, $5) RETURNING id, workspace_id, full_name, email, role`,
            [wsId, full_name, email.toLowerCase(), hash, role]
        );

        const u = user.rows[0];
        const token = signToken(u);
        res.status(201).json({ token, user: u });
    } catch (err) {
        console.error("Register error:", err);
        res.status(500).json({ error: "Registration failed" });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body || {};
        if (!email || !password) {
            return res.status(400).json({ error: "Email and password are required" });
        }

        const result = await query(
            `SELECT u.id, u.workspace_id, u.full_name, u.email, u.role, u.password_hash, w.name AS workspace_name
             FROM users u JOIN workspaces w ON w.id = u.workspace_id
             WHERE u.email = $1`,
            [email.toLowerCase()]
        );

        if (!result.rows.length) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const u = result.rows[0];
        const ok = await bcrypt.compare(password, u.password_hash);
        if (!ok) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const user = {
            id: u.id,
            workspace_id: u.workspace_id,
            full_name: u.full_name,
            email: u.email,
            role: u.role,
            workspace_name: u.workspace_name,
        };
        const token = signToken(user);
        res.json({ token, user });
    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ error: "Login failed" });
    }
});

router.get("/me", requireAuth, async (req, res) => {
    try {
        const result = await query(
            `SELECT u.id, u.workspace_id, u.full_name, u.email, u.role, w.name AS workspace_name
             FROM users u JOIN workspaces w ON w.id = u.workspace_id
             WHERE u.id = $1`,
            [req.user.id]
        );
        if (!result.rows.length) return res.status(404).json({ error: "User not found" });
        res.json({ user: result.rows[0] });
    } catch (err) {
        console.error("Me error:", err);
        res.status(500).json({ error: "Could not load profile" });
    }
});

module.exports = router;
