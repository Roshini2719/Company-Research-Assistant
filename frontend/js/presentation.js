// InsightIQ Pitch Presentation Generator
requireAuth();

const user = getUser();
let plans = [];
let currentPlan = null;
let currentSections = {};

async function loadPlans() {
    try {
        const data = await api("/plans");
        plans = data.plans || [];
        const select = document.getElementById("slidePlanSelect");
        if (!plans.length) return;
        select.innerHTML = '<option value="">Select an account plan</option>' +
            plans.map(p => `<option value="${p.id}">${esc(p.company_name)} (${p.status})</option>`).join("");
        const params = new URLSearchParams(window.location.search);
        const pid = params.get("planId");
        if (pid) { select.value = pid; loadPresentation(); }
    } catch (err) { toast("Failed to load plans.", true); }
}

async function loadPresentation() {
    const planId = document.getElementById("slidePlanSelect").value;
    if (!planId) return;
    try {
        const data = await api("/plans/" + planId);
        currentPlan = data.plan;
        currentSections = {};
        for (const s of data.sections || []) currentSections[s.section_key] = s.content;
        renderSlides();
    } catch (err) { toast(err.message, true); }
}

function slideHeader(title, icon, num) {
    return `<div class="slide-header"><h2><i class="fa-solid fa-${icon}"></i> ${title}</h2><span class="slide-number">Slide ${num}</span></div>`;
}

function renderSlides() {
    const container = document.getElementById("presentationContainer");
    if (!currentPlan) return;
    const p = currentPlan;
    const ov = currentSections.overview || {};
    const ma = currentSections.market_analysis || {};
    const cl = currentSections.competitor_landscape || {};
    const sw = currentSections.swot || {};
    const comps = cl.competitors || [];
    const hasComp = comps.length > 0;
    const slides = [];

    slides.push(`<div class="deck-slide"><div class="slide-body" style="text-align:center; padding:60px 24px;">
        <div style="width:70px;height:70px;border-radius:18px;background:linear-gradient(135deg,var(--blue),var(--indigo));display:flex;align-items:center;justify-content:center;font-size:30px;color:#fff;margin:0 auto 20px;"><i class="fa-solid fa-building"></i></div>
        <h2 style="font-family:var(--font-title); font-size:34px; color:#fff; font-weight:800; margin-bottom:6px;">${esc(p.company_name)}</h2>
        <p class="muted" style="font-size:15px; margin-bottom:20px;">${esc(p.industry || "Company Research Analysis")}</p>
        <p class="muted" style="font-size:12px;">Prepared by InsightIQ Research Assistant</p>
    </div></div>`);

    slides.push(`<div class="deck-slide">${slideHeader("Company Overview", "building", 2)}
        <div class="slide-body">
            <p style="font-size:16px; font-weight:500; color:#e5e7eb; margin-bottom:16px;">${esc(ov.headline || "Overview not available.")}</p>
            <div class="slide-stats">
                <div class="slide-stat"><div class="stat-label">Revenue</div><div class="stat-value">${esc(ov.revenue || "-")}</div></div>
                <div class="slide-stat"><div class="stat-label">Employees</div><div class="stat-value">${esc(ov.employees || "-")}</div></div>
                <div class="slide-stat"><div class="stat-label">Founded</div><div class="stat-value">${esc(ov.founded || "-")}</div></div>
                <div class="slide-stat"><div class="stat-label">HQ</div><div class="stat-value">${esc(ov.headquarters || "-")}</div></div>
                <div class="slide-stat"><div class="stat-label">Listed</div><div class="stat-value">${esc(ov.ipo || "-")}</div></div>
            </div>
        </div></div>`);

    slides.push(`<div class="deck-slide">${slideHeader("Market Analysis", "chart-line", 3)}
        <div class="slide-body">
            <div style="background:rgba(99,102,241,0.05); border:1px solid rgba(99,102,241,0.2); border-radius:10px; padding:14px; margin-bottom:16px;">
                <p style="color:#c7d2fe; font-size:14px; margin:0;"><strong style="color:#fff;">TAM:</strong> ${esc(ma.tam || "Market data not available.")}</p>
            </div>
            <p style="font-weight:600; color:#fff; font-size:14px; margin-bottom:10px;">Key Market Trends:</p>
            <ul>${(ma.trends || []).map(t => `<li>${esc(t)}</li>`).join("")}</ul>
            <p style="color:#d1d5db; font-size:14px; margin-top:16px;"><strong style="color:#fff;">Position:</strong> ${esc(ma.position || "Competitive position not available.")}</p>
        </div></div>`);

    if (hasComp) {
        slides.push(`<div class="deck-slide">${slideHeader("Competitive Landscape", "users", 4)}
            <div class="slide-body"><div style="display:flex; flex-direction:column; gap:14px;">
                ${comps.map(c => `<div style="background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:10px; padding:14px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                        <h4 style="font-family:var(--font-title); font-size:14px; color:#fff; font-weight:700;">${esc(c.name)}</h4>
                        <span class="badge ${String(c.threat).toLowerCase().includes("high") ? "clarify" : "draft"}">${esc(c.threat)}</span>
                    </div>
                    <p class="muted" style="font-size:13px; margin-bottom:4px;"><strong style="color:#e5e7eb;">Strength:</strong> ${esc(c.strength || "-")}</p>
                    <p class="muted" style="font-size:13px;"><strong style="color:#e5e7eb;">Differentiator:</strong> ${esc(c.differentiator || "-")}</p>
                </div>`).join("")}
            </div></div></div>`);
    }

    const swotNum = hasComp ? 5 : 4;
    slides.push(`<div class="deck-slide">${slideHeader("SWOT Analysis", "table-cells", swotNum)}
        <div class="slide-body"><div class="swot-slide-grid">
            <div class="swot-slide-cell s"><h4><i class="fa-solid fa-arrow-up"></i> Strengths</h4><ul>${(sw.strengths || []).map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>
            <div class="swot-slide-cell w"><h4><i class="fa-solid fa-arrow-down"></i> Weaknesses</h4><ul>${(sw.weaknesses || []).map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>
            <div class="swot-slide-cell o"><h4><i class="fa-solid fa-lightbulb"></i> Opportunities</h4><ul>${(sw.opportunities || []).map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>
            <div class="swot-slide-cell t"><h4><i class="fa-solid fa-shield"></i> Threats</h4><ul>${(sw.threats || []).map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>
        </div></div></div>`);

    const closeNum = hasComp ? 6 : 5;
    slides.push(`<div class="deck-slide">${slideHeader("Strategic Recommendations", "bullseye", closeNum)}
        <div class="slide-body">
            <ul>
                <li><strong style="color:#fff;">Leverage strengths</strong> to differentiate against key competitors.</li>
                <li><strong style="color:#fff;">Address weaknesses</strong> by prioritizing modernization.</li>
                <li><strong style="color:#fff;">Capture opportunities</strong> in AI integrations and expansion.</li>
                <li><strong style="color:#fff;">Mitigate threats</strong> through strategic partnerships.</li>
            </ul>
            <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border); text-align:center;">
                <p class="muted" style="font-size:12px;">Generated by InsightIQ • ${new Date().toLocaleDateString()}</p>
            </div>
        </div></div>`);

    container.innerHTML = `<div class="slide-deck">${slides.join("")}</div>`;
}

function exportPresentation() {
    if (!currentPlan) { toast("Select a plan first to export.", true); return; }
    const p = currentPlan;
    const ov = currentSections.overview || {};
    const ma = currentSections.market_analysis || {};
    const cl = currentSections.competitor_landscape || {};
    const sw = currentSections.swot || {};
    const comps = cl.competitors || [];

    let md = `# ${p.company_name} - Pitch Presentation\n\n`;
    md += `**Industry:** ${p.industry || "-"} | **Status:** ${p.status}\n\n---\n\n`;
    md += `## Slide 1: ${p.company_name}\n\n${p.industry || "Company Research"}\n\n---\n\n`;
    md += `## Slide 2: Company Overview\n\n${ov.headline || ""}\n\n`;
    md += `- **Revenue:** ${ov.revenue || "-"}\n- **Employees:** ${ov.employees || "-"}\n- **Founded:** ${ov.founded || "-"}\n- **HQ:** ${ov.headquarters || "-"}\n- **Listed:** ${ov.ipo || "-"}\n\n---\n\n`;
    md += `## Slide 3: Market Analysis\n\n**TAM:** ${ma.tam || "-"}\n\n**Trends:**\n`;
    for (const t of (ma.trends || [])) md += `- ${t}\n`;
    md += `\n**Position:** ${ma.position || "-"}\n\n---\n\n`;

    if (comps.length) {
        md += `## Slide 4: Competitive Landscape\n\n`;
        for (const c of comps) {
            md += `### ${c.name}\n- **Threat:** ${c.threat}\n- **Strength:** ${c.strength}\n- **Differentiator:** ${c.differentiator}\n\n`;
        }
        md += `---\n\n`;
    }

    const swotNum = comps.length ? 5 : 4;
    md += `## Slide ${swotNum}: SWOT Analysis\n\n`;
    const pushSwot = (label, items) => {
        if (!items || !items.length) return;
        md += `**${label}:**\n`;
        for (const i of items) md += `- ${i}\n`;
        md += `\n`;
    };
    pushSwot("Strengths", sw.strengths);
    pushSwot("Weaknesses", sw.weaknesses);
    pushSwot("Opportunities", sw.opportunities);
    pushSwot("Threats", sw.threats);
    md += `---\n\n`;

    const closeNum = comps.length ? 6 : 5;
    md += `## Slide ${closeNum}: Strategic Recommendations\n\n`;
    md += `- Leverage strengths to differentiate against key competitors.\n`;
    md += `- Address weaknesses by prioritizing modernization.\n`;
    md += `- Capture opportunities in AI integrations and expansion.\n`;
    md += `- Mitigate threats through strategic positioning.\n\n---\n\n`;
    md += `*Generated by InsightIQ on ${new Date().toLocaleDateString()}*\n`;

    const name = p.company_name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pitch-deck-${name}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Pitch deck exported as Markdown!");
}

function toast(msg, error) {
    const wrap = document.getElementById("toastWrap");
    if (!wrap) return;
    const t = document.createElement("div");
    t.className = "toast" + (error ? " error" : "");
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => t.remove(), 3800);
}

loadPlans();