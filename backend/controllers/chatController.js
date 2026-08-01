const { query } = require("../db");
const researchService = require("../services/researchService");
const llmService = require("../services/llmService");

function extractCompanyName(msg) {
    const match = msg.match(
        /(?:for|about|research|generate|plan)\s+([a-zA-Z0-9\s.\-,&]+)/i
    );
    if (match && match[1]) {
        return match[1].trim().replace(/[?.!,;:]+$/, "");
    }
    const words = msg.trim().split(/\s+/);
    return words[words.length - 1].replace(/[?!,.]/g, "");
}

exports.chat = async (req, res) => {

    console.log("========== CHAT ==========");
    console.log(req.body);

    const { message, plan_id, c_suite_persona } = req.body;

    try {
        console.log("Inside chat controller");
        let planId = plan_id ? Number(plan_id) : null;
        let reply = "";
        let clarification = null;
        let clarificationId = null;

        // ---------- C-suite persona simulation ----------
        if (c_suite_persona && planId) {
            const planCheck = await query(
                "SELECT id, company_name FROM plans WHERE id = $1 AND workspace_id = $2",
                [planId, req.user.workspace_id]
            );
            if (planCheck.rows.length === 0) {
                return res
                    .status(404)
                    .json({
                        success: false,
                        error: "Plan not found in your workspace.",
                    });
            }
            const companyName = planCheck.rows[0].company_name;

            reply = await llmService.generatePersonaReply(
                c_suite_persona,
                companyName,
                message
            );

            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'user', $3)",
                [
                    planId,
                    req.user.id,
                    `Presented pitch to ${c_suite_persona}: "${message}"`,
                ]
            );
            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'assistant', $3)",
                [planId, req.user.id, reply]
            );

            return res.json({
                success: true,
                planId,
                reply,
                aiEnabled: llmService.isAiEnabled(),
            });
        }

        // ---------- Contextual chat on an existing plan ----------
        if (planId) {
            const planCheck = await query(
                "SELECT id, company_name FROM plans WHERE id = $1 AND workspace_id = $2",
                [planId, req.user.workspace_id]
            );
            if (planCheck.rows.length === 0) {
                return res
                    .status(404)
                    .json({
                        success: false,
                        error: "Plan not found in your workspace.",
                    });
            }

            const companyName = planCheck.rows[0].company_name;

            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'user', $3)",
                [planId, req.user.id, message]
            );

            reply = await llmService.generateChatReply(companyName, message);

            await query(
                "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'assistant', $3)",
                [planId, req.user.id, reply]
            );

            // Touch plan + SWOT so UI shows "updated"
            await query(
                "UPDATE plan_sections SET updated_at = now() WHERE plan_id = $1 AND section_key = 'swot'",
                [planId]
            );
            await query("UPDATE plans SET updated_at = now() WHERE id = $1", [
                planId,
            ]);

            return res.json({
                success: true,
                planId,
                reply,
                aiEnabled: llmService.isAiEnabled(),
            });
        }

        // ---------- New plan: extract company + generate sections ----------
        const companyName = extractCompanyName(message);

        const planRes = await query(
            "INSERT INTO plans (workspace_id, owner_id, company_name, status, created_at, updated_at) VALUES ($1, $2, $3, 'draft', now(), now()) RETURNING id",
            [req.user.workspace_id, req.user.id, companyName]
        );
        planId = planRes.rows[0].id;

        await query(
            "INSERT INTO messages (plan_id, user_id, role, content) VALUES ($1, $2, 'user', $3)",
            [planId, req.user.id, message]
        );

        const mockClarification = await researchService.generatePlanSections(
            planId,
            companyName,
            req.user.id
        );

        const aiOn = llmService.isAiEnabled();
        reply = aiOn
            ? `Research complete for **${companyName}**. I synthesized overview, market analysis, competitor landscape, and SWOT. Please resolve any conflicting sources in the clarification dialog.`
            : `Initiated research for **${companyName}** using offline/mock data (set GEMINI_API_KEY for live AI). Please verify the correct source in the popup dialog.`;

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

        return res.json({
            success: true,
            planId,
            reply,
            clarification,
            clarificationId,
            aiEnabled: aiOn,
        });
    } catch (err) {
        console.error("Chat error:", err);
        return res.status(500).json({
            success: false,
            error: "Chat service encountered an error.",
            detail: process.env.NODE_ENV === "development" ? err.message : undefined,
        });
    }
};

exports.resolve = async (req, res) => {
    const { clarification_id, choice_index } = req.body;

    if (clarification_id === undefined || choice_index === undefined) {
        return res.status(400).json({
            success: false,
            error: "clarification_id and choice_index are required.",
        });
    }

    try {
        const clarRes = await query(
            `SELECT c.*, p.workspace_id 
             FROM clarifications c 
             JOIN plans p ON c.plan_id = p.id 
             WHERE c.id = $1`,
            [clarification_id]
        );

        if (clarRes.rows.length === 0) {
            return res
                .status(404)
                .json({ success: false, error: "Clarification not found." });
        }

        const clar = clarRes.rows[0];
        if (clar.workspace_id !== req.user.workspace_id) {
            return res
                .status(403)
                .json({ success: false, error: "Access denied." });
        }

        const options = clar.options;
        const choice = options[choice_index];

        if (!choice) {
            return res
                .status(400)
                .json({ success: false, error: "Invalid choice index." });
        }

        await query(
            `UPDATE clarifications 
             SET status = 'resolved', resolved_option = $1, resolved_at = now() 
             WHERE id = $2`,
            [choice.value, clarification_id]
        );

        const entityParts = (clar.entity || "overview.revenue").split(".");
        const sectionKey = entityParts[0] || "overview";
        const fieldKey = entityParts[1] || "revenue";

        const sectionRes = await query(
            "SELECT * FROM plan_sections WHERE plan_id = $1 AND section_key = $2",
            [clar.plan_id, sectionKey]
        );

        let section = null;
        if (sectionRes.rows.length > 0) {
            section = sectionRes.rows[0];
            const content = section.content;

            content[fieldKey] = choice.value;

            const sources = section.sources || [];
            if (!sources.some((s) => s.name === choice.source)) {
                sources.push({ name: choice.source, type: "enterprise" });
            }

            await query(
                `UPDATE plan_sections 
                 SET content = $1, sources = $2, updated_at = now() 
                 WHERE id = $3`,
                [
                    JSON.stringify(content),
                    JSON.stringify(sources),
                    section.id,
                ]
            );
        }

        await query("UPDATE plans SET updated_at = now() WHERE id = $1", [
            clar.plan_id,
        ]);

        return res.json({
            success: true,
            planId: clar.plan_id,
            section: section
                ? {
                      title: section.title,
                      section_key: section.section_key,
                  }
                : null,
        });
    } catch (err) {
        console.error("Resolution error:", err);
        return res.status(500).json({
            success: false,
            error: "Failed to resolve clarification.",
        });
    }
};