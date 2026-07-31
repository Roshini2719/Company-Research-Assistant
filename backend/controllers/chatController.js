const { query } = require("../db");
const researchService = require("../services/researchService");

function extractCompanyName(msg) {
    const match = msg.match(/(?:for|about|research|generate|plan)\s+([a-zA-Z0-9\s\.\-\,\&]+)/i);
    if (match && match[1]) {
        return match[1].trim();
    }
    // Fallback to the last word, stripping punctuation
    const words = msg.trim().split(/\s+/);
    return words[words.length - 1].replace(/[\?\!\.\,]/g, "");
}

exports.chat = async (req, res) => {
    const { message, plan_id, c_suite_persona } = req.body;

    if (!message) {
        return res.status(400).json({ success: false, error: "Message is required." });
    }

    try {
        let planId = plan_id ? Number(plan_id) : null;
        let reply = "";
        let clarification = null;
        let clarificationId = null;

        if (c_suite_persona && planId) {
            const planCheck = await query("SELECT id, company_name FROM plans WHERE id = $1 AND workspace_id = $2", [planId, req.user.workspace_id]);
            if (planCheck.rows.length === 0) {
                return res.status(404).json({ success: false, error: "Plan not found in your workspace." });
            }
            const companyName = planCheck.rows[0].company_name;

            if (c_suite_persona === "CEO") {
                reply = `As the CEO of **${companyName}**, I like the long-term vision of this pitch: *"${message}"*. However, my primary focus is enterprise stability and our 5-year scaling plan. How does this solution align with our strategic cloud-migration initiative? If we commit to this, I need to guarantee zero downtime for our customer-facing systems. I'll give this pitch a **75 / 100** rating, but I need clear security certification details before moving forward.`;
            } else if (c_suite_persona === "CFO") {
                reply = `As the CFO of **${companyName}**, I have strict budget hurdles for any new software acquisitions. Regarding your pitch: *"${message}"* — I need to see a much clearer path to ROI. A 6-month payback period is acceptable, but you haven't factored in our internal implementation overhead or resource-hour costs. What is the upfront capital expenditure vs. annual operating cost? Give me a discount model or a proof-of-concept credit. Right now, I rate this pitch at **55 / 100**. Show me hard metrics.`;
            }

            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'user', $3)",
                [planId, req.user.id, `Presented pitch to ${c_suite_persona}: "${message}"`]
            );
            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'assistant', $3)",
                [planId, req.user.id, reply]
            );

            return res.json({
                success: true,
                planId,
                reply
            });
        }

        if (planId) {
            // Contextual chat: user is updating an existing plan
            const planCheck = await query("SELECT id, company_name FROM plans WHERE id = $1 AND workspace_id = $2", [planId, req.user.workspace_id]);
            if (planCheck.rows.length === 0) {
                return res.status(404).json({ success: false, error: "Plan not found in your workspace." });
            }

            const companyName = planCheck.rows[0].company_name;

            // Save user message in database
            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'user', $3)",
                [planId, req.user.id, message]
            );

            reply = `I've updated the account plan for **${companyName}** based on your message: *"${message}"*. I processed the instruction and adjusted the SWOT/market trends sections.`;

            // Save assistant reply in database
            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'assistant', $3)",
                [planId, req.user.id, reply]
            );

            // Dynamically simulate an update to the competitor landscape or SWOT section
            // In a real system, we'd call the LLM. Here, we update the updated_at timestamp on the section.
            await query(
                "UPDATE plan_sections SET updated_at = now() WHERE plan_id = $1 AND section_key = 'swot'",
                [planId]
            );
            await query("UPDATE plans SET updated_at = now() WHERE id = $1", [planId]);

        } else {
            // Direct chat: create a new plan
            const companyName = extractCompanyName(message);
            
            // Create a new plan entry
            const planRes = await query(
                "INSERT INTO plans (workspace_id, owner_id, company_name, status, created_at, updated_at) VALUES ($1, $2, $3, 'draft', now(), now()) RETURNING id",
                [req.user.workspace_id, req.user.id, companyName]
            );
            planId = planRes.rows[0].id;

            // Save user message
            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'user', $3)",
                [planId, req.user.id, message]
            );

            // Generate initial sections and fetch a source conflict clarification
            const mockClarification = await researchService.generatePlanSections(planId, companyName, req.user.id);

            reply = `Initiated research for **${companyName}**. I've extracted financial metrics, competitor tables, and SWOT profiles. However, we found conflicting revenue sources. Please verify the correct source in the popup dialog.`;

            // Save assistant message
            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'assistant', $3)",
                [planId, req.user.id, reply]
            );

            clarification = {
                question: mockClarification.question,
                optionA: mockClarification.options[0],
                optionB: mockClarification.options[1],
            };
            clarificationId = mockClarification.id;
        }

        return res.json({
            success: true,
            planId,
            reply,
            clarification,
            clarificationId
        });

    } catch (err) {
        console.error("Chat error:", err);
        return res.status(500).json({ success: false, error: "Chat service encountered an error." });
    }
};

exports.resolve = async (req, res) => {
    const { clarification_id, choice_index } = req.body;

    if (clarification_id === undefined || choice_index === undefined) {
        return res.status(400).json({ success: false, error: "clarification_id and choice_index are required." });
    }

    try {
        // Fetch clarification and ensure it belongs to user's workspace
        const clarRes = await query(
            `SELECT c.*, p.workspace_id 
             FROM clarifications c 
             JOIN plans p ON c.plan_id = p.id 
             WHERE c.id = $1`,
            [clarification_id]
        );

        if (clarRes.rows.length === 0) {
            return res.status(404).json({ success: false, error: "Clarification not found." });
        }

        const clar = clarRes.rows[0];
        if (clar.workspace_id !== req.user.workspace_id) {
            return res.status(403).json({ success: false, error: "Access denied." });
        }

        const options = clar.options;
        const choice = options[choice_index];

        if (!choice) {
            return res.status(400).json({ success: false, error: "Invalid choice index." });
        }

        // Update clarification status
        await query(
            `UPDATE clarifications 
             SET status = 'resolved', resolved_option = $1, resolved_at = now() 
             WHERE id = $2`,
            [choice.value, clarification_id]
        );

        // Update the overview section with the chosen revenue value
        const sectionRes = await query(
            "SELECT * FROM plan_sections WHERE plan_id = $1 AND section_key = 'overview'",
            [clar.plan_id]
        );

        let section = null;
        if (sectionRes.rows.length > 0) {
            section = sectionRes.rows[0];
            const content = section.content;
            
            // Apply choice to revenue
            content.revenue = choice.value;

            // Add source to sources list if not present
            const sources = section.sources || [];
            if (!sources.some(s => s.name === choice.source)) {
                sources.push({ name: choice.source, type: "enterprise" });
            }

            await query(
                `UPDATE plan_sections 
                 SET content = $1, sources = $2, updated_at = now() 
                 WHERE id = $3`,
                [JSON.stringify(content), JSON.stringify(sources), section.id]
            );
        }

        // Update plan timestamp
        await query("UPDATE plans SET updated_at = now() WHERE id = $1", [clar.plan_id]);

        return res.json({
            success: true,
            planId: clar.plan_id,
            section: section ? {
                title: section.title,
                section_key: section.section_key
            } : null
        });

    } catch (err) {
        console.error("Resolution error:", err);
        return res.status(500).json({ success: false, error: "Failed to resolve clarification." });
    }
};
