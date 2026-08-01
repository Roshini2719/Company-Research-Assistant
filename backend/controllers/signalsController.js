const { query } = require("../db");

exports.getSignals = async (req, res) => {
    const { plan_id } = req.query;

    if (!plan_id) {
        return res.status(400).json({ success: false, error: "plan_id query parameter is required." });
    }

    try {
        const signalsRes = await query(
            `SELECT s.* FROM signals s
             JOIN plans p ON s.plan_id = p.id
             WHERE s.plan_id = $1 AND p.workspace_id = $2 AND s.status != 'dismissed'
             ORDER BY s.date_detected DESC`,
            [plan_id, req.user.workspace_id]
        );

        return res.json({
            success: true,
            signals: signalsRes.rows
        });
    } catch (err) {
        console.error("Error fetching signals:", err);
        return res.status(500).json({ success: false, error: "Failed to fetch signals." });
    }
};

exports.dismissSignal = async (req, res) => {
    const { id } = req.params;

    try {
        const checkRes = await query(
            `SELECT s.id, p.workspace_id FROM signals s
             JOIN plans p ON s.plan_id = p.id
             WHERE s.id = $1`,
            [id]
        );

        if (checkRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Signal not found." });
        }

        if (checkRes.rows[0].workspace_id !== req.user.workspace_id) {
            return res.status(403).json({ success: false, error: "Access denied." });
        }

        await query(
            `UPDATE signals SET status = 'dismissed' WHERE id = $1`,
            [id]
        );

        return res.json({ success: true });
    } catch (err) {
        console.error("Error dismissing signal:", err);
        return res.status(500).json({ success: false, error: "Failed to dismiss signal." });
    }
};

exports.promoteSignal = async (req, res) => {
    const { id } = req.params;

    try {
        const signalRes = await query(
            `SELECT s.*, p.workspace_id FROM signals s
             JOIN plans p ON s.plan_id = p.id
             WHERE s.id = $1`,
            [id]
        );

        if (signalRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Signal not found." });
        }

        const signal = signalRes.rows[0];

        if (signal.workspace_id !== req.user.workspace_id) {
            return res.status(403).json({ success: false, error: "Access denied." });
        }

        // Fetch SWOT section to append the signal as a new point
        const sectionRes = await query(
            `SELECT * FROM plan_sections WHERE plan_id = $1 AND section_key = 'swot'`,
            [signal.plan_id]
        );

        if (sectionRes.rows.length > 0) {
            const swotSection = sectionRes.rows[0];
            const content = swotSection.content;

            // Determine where to append based on signal type
            let category = "opportunities"; // default
            if (signal.type === "executive_turnover" || signal.type === "funding") {
                category = "opportunities";
            } else if (signal.type === "tech_change") {
                category = "strengths";
            } else if (signal.type === "sec_filing") {
                category = "threats";
            }

            if (!content[category]) content[category] = [];
            const textToFold = `${signal.title}: ${signal.description}`;

            // Prevent duplicate folding
            if (!content[category].includes(textToFold)) {
                content[category].push(textToFold);
            }

            // Append mock source citation
            const sources = swotSection.sources || [];
            if (!sources.some(s => s.name === signal.source)) {
                sources.push({ name: signal.source, type: "web" });
            }

            await query(
                `UPDATE plan_sections 
                 SET content = $1, sources = $2, updated_at = now()
                 WHERE id = $3`,
                [JSON.stringify(content), JSON.stringify(sources), swotSection.id]
            );
        }

        // Set status to read / archived so it does not clutter alerts
        await query(
            `UPDATE signals SET status = 'read' WHERE id = $1`,
            [id]
        );

        // Touch main plan
        await query("UPDATE plans SET updated_at = now() WHERE id = $1", [signal.plan_id]);

        return res.json({ success: true, message: "Signal folded into SWOT analysis." });
    } catch (err) {
        console.error("Error promoting signal:", err);
        return res.status(500).json({ success: false, error: "Failed to promote signal." });
    }
};
