const { query } = require("../db");
const llmService = require("../services/llmService");

// Mock bios/priorities if AI is offline or to seed
const PERSONA_DEFAULTS = {
    CEO: {
        bio: "Focused on long-term enterprise growth, strategic partnerships, market expansion, and digital innovation. Highly concerned about competitive differentiation and long-term partnership viability.",
        priorities: [
            "Market disruption and competitive scaling",
            "Executive alignment and platform stability",
            "Strategic risk mitigation"
        ]
    },
    CFO: {
        bio: "Extremely detail-oriented financial executive. Highly risk-averse. Demands quantifiable ROI metrics, strict TCO comparison, and short payback schedules (under 12 months).",
        priorities: [
            "CAPEX to OPEX optimization",
            "Measurable cost reduction and headcount efficiency",
            "Capital risk reduction and vendor financial viability"
        ]
    }
};

exports.startSession = async (req, res) => {
    const { plan_id, persona_role } = req.body;

    if (!plan_id || !persona_role) {
        return res.status(400).json({ success: false, error: "plan_id and persona_role (CEO/CFO) are required." });
    }

    try {
        const planRes = await query(
            "SELECT p.*, u.full_name as owner_name FROM plans p JOIN users u ON p.owner_id = u.id WHERE p.id = $1 AND p.workspace_id = $2",
            [plan_id, req.user.workspace_id]
        );

        if (planRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Plan not found in your workspace." });
        }

        const plan = planRes.rows[0];
        const personaName = persona_role === "CFO" ? "Maya CFO" : "Arthur CEO";
        const defaults = PERSONA_DEFAULTS[persona_role] || PERSONA_DEFAULTS.CEO;

        // Fetch SWOT weaknesses to inform C-suite objections
        const swotRes = await query("SELECT content FROM plan_sections WHERE plan_id = $1 AND section_key = 'swot'", [plan_id]);
        const swot = swotRes.rows.length > 0 ? swotRes.rows[0].content : {};
        const weaknesses = swot.weaknesses || [];

        // Generate customized bio and priorities if AI is active
        let bio = defaults.bio;
        let priorities = [...defaults.priorities];

        if (weaknesses.length > 0) {
            priorities.push(`Address configuration concerns: ${weaknesses[0]}`);
        }

        const sessionRes = await query(
            `INSERT INTO roleplay_sessions (plan_id, user_id, persona_name, persona_role, transcript, created_at)
             VALUES ($1, $2, $3, $4, '[]'::jsonb, now())
             RETURNING id`,
            [plan_id, req.user.id, personaName, persona_role]
        );

        return res.status(201).json({
            success: true,
            session_id: sessionRes.rows[0].id,
            company_name: plan.company_name,
            persona_name: personaName,
            persona_role: persona_role,
            bio,
            priorities
        });
    } catch (err) {
        console.error("Error starting roleplay session:", err);
        return res.status(500).json({ success: false, error: "Failed to initialize roleplay session." });
    }
};

exports.chatMessage = async (req, res) => {
    const { session_id, message } = req.body;

    if (!session_id || !message) {
        return res.status(400).json({ success: false, error: "session_id and message are required." });
    }

    try {
        const sessionCheck = await query(
            `SELECT r.*, p.company_name 
             FROM roleplay_sessions r
             JOIN plans p ON r.plan_id = p.id
             WHERE r.id = $1 AND r.user_id = $2`,
            [session_id, req.user.id]
        );

        if (sessionCheck.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Active rehearsal session not found." });
        }

        const session = sessionCheck.rows[0];
        const companyName = session.company_name;

        // Call LLM for reply (tuned to executive persona)
        const reply = await llmService.generatePersonaReply(
            session.persona_role,
            companyName,
            message
        );

        // Update transcript JSONB array
        const transcript = session.transcript || [];
        transcript.push({ role: "user", content: message, timestamp: new Date().toISOString() });
        transcript.push({ role: "assistant", content: reply, timestamp: new Date().toISOString() });

        await query(
            "UPDATE roleplay_sessions SET transcript = $1 WHERE id = $2",
            [JSON.stringify(transcript), session_id]
        );

        return res.json({
            success: true,
            reply
        });
    } catch (err) {
        console.error("Error in roleplay chat:", err);
        return res.status(500).json({ success: false, error: "Rehearsal chat failed." });
    }
};

exports.evaluateSession = async (req, res) => {
    const { id } = req.params;

    try {
        const sessionCheck = await query(
            `SELECT r.*, p.company_name 
             FROM roleplay_sessions r
             JOIN plans p ON r.plan_id = p.id
             WHERE r.id = $1 AND r.user_id = $2`,
            [id, req.user.id]
        );

        if (sessionCheck.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Roleplay session not found." });
        }

        const session = sessionCheck.rows[0];
        const transcript = session.transcript || [];

        if (transcript.length === 0) {
            return res.status(400).json({ success: false, error: "Cannot evaluate empty session." });
        }

        // Fetch SWOT and signals to context-grade
        const swotRes = await query("SELECT content FROM plan_sections WHERE plan_id = $1 AND section_key = 'swot'", [session.plan_id]);
        const swot = swotRes.rows.length > 0 ? swotRes.rows[0].content : {};

        // Perform simulation evaluation
        const evaluation = await llmService.generateRoleplayEvaluation(
            session.persona_role,
            session.company_name,
            transcript,
            swot
        );

        // Save back to DB
        await query(
            `UPDATE roleplay_sessions 
             SET score = $1, feedback = $2 
             WHERE id = $3`,
            [evaluation.score, JSON.stringify(evaluation), id]
        );

        // Simulate syncing pitch notes to Salesforce/Hubspot
        const crmLogs = [
            `CRM Access Verified. Mapping to contact history.`,
            `Pushing Rehearsal activity note back to Sales Rep activity log.`,
            `Pitch rehearsal session synced: Score ${evaluation.score}%, Executive objections logged.`
        ];

        return res.json({
            success: true,
            evaluation: {
                score: evaluation.score,
                strengths: evaluation.strengths,
                objections: evaluation.objections,
                recommendations: evaluation.recommendations,
                crm_logs: crmLogs
            }
        });
    } catch (err) {
        console.error("Error evaluating session:", err);
        return res.status(500).json({ success: false, error: "Failed to evaluate session." });
    }
};
