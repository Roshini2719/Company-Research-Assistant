const jwt = require("jsonwebtoken");
require("dotenv").config();

const JWT_SECRET = process.env.JWT_SECRET || "insightiq-dev-secret-change-me";
const ROLE_LEVEL = { rep: 1, manager: 2, admin: 3 };

function signToken(user) {
    return jwt.sign(
        {
            sub: user.id,
            email: user.email,
            role: user.role,
            workspaceId: user.workspace_id,
        },
        JWT_SECRET,
        { expiresIn: "7d" }
    );
}

function verifyToken(req) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return null;
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch {
        return null;
    }
}

function requireAuth(req, res, next) {
    const payload = verifyToken(req);
    if (!payload) {
        return res.status(401).json({ error: "Authentication required" });
    }
    req.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        workspaceId: payload.workspaceId,
    };
    next();
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ error: "Authentication required" });
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: "Insufficient permissions for this action" });
        }
        next();
    };
}

// Roles: admin & manager can edit any plan in workspace; rep can only edit own.
function canEditPlan(plan, user) {
    if (user.role === "admin" || user.role === "manager") return true;
    return plan.owner_id === user.id;
}

// Roles: admin & manager can delete any plan; rep only own.
function canDeletePlan(plan, user) {
    if (user.role === "admin" || user.role === "manager") return true;
    return plan.owner_id === user.id;
}

module.exports = {
    JWT_SECRET,
    ROLE_LEVEL,
    signToken,
    requireAuth,
    requireRole,
    canEditPlan,
    canDeletePlan,
};
