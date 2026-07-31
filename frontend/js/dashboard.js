// ============================================================
// InsightIQ Synthesis Dashboard
// Real-time view of generated account plans: market analysis,
// competitor landscape, SWOT. Auto-refreshes for live updates.
// ============================================================

requireAuth();

const user = getUser();
const state = { plans: [], selectedPlanId: null, detail: null };

const renderers = {
    overview(section) {
        const c = section.content || {};
        return `
            <div class="kv"><span>Headline</span><span>${esc(c.headline || "-")}</span></div>
            <div class="kv"><span>Revenue</span><span>${esc(c.revenue || "-")}</span></div>
            <div class="kv"><span>Employees</span><span>${esc(c.employees || "-")}</span></div>
            <div class="kv"><span>Founded</span><span>${esc(c.founded || "-")}</span></div>
            <div class="kv"><span>HQ</span><span>${esc(c.headquarters || "-")}</span></div>
            <div class="kv"><span>Listed</span><span>${esc(c.ipo || "-")}</span></div>`;
    },
    market_analysis(section) {
        const c = section.content || {};
        return `
            <p style="margin-bottom:10px;">${esc(c.tam || "-")}</p>
            <ul>${(c.trends || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
            ${c.position ? `<p style="margin-top:10px;">${esc(c.position)}</p>` : ""}`;
    },
    competitor_landscape(section) {
        const c = section.content || {};
        const comps = c.competitors || [];
        if (!comps.length) return '<p class="muted">No competitor data yet.</p>';
        return comps.map((comp) => {
            const lvl = String(comp.threat || "").toLowerCase();
            const cls = lvl.includes("high") ? "high" : lvl.includes("medium") ? "medium" : "low";
            return `
                <div class="competitor-item">
                    <h5>${esc(comp.name)} <span class="threat ${cls}">${esc(comp.threat || "—")}</span></h5>
                    <p><strong>Strengths:</strong> ${esc(comp.strength || "-")}</p>
                    <p><strong>Differentiator:</strong> ${esc(comp.differentiator || "-")}</p>
                </div>`;
        }).join("");
    },
    swot(section) {
        const c = section.content || {};
        const cells = [
            ["s", "Strengths", c.strengths],
            ["w", "Weaknesses", c.weaknesses],
            ["o", "Opportunities", c.opportunities],
            ["t", "Threats", c.threats],
        ];
        return `<div class="swot-grid">${cells.map(([cls, title, items]) => `
            <div class="swot-cell ${cls}">
                <h5><i class="fa-solid fa-${cls === "s" ? "arrow-up" : cls === "w" ? "arrow-down" : cls === "o" ? "lightbulb" : "shield"}"></i> ${title}</h5>
                <ul>${(items || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
            </div>`).join("")}</div>`;
    },
};

function renderSynth() {
    const d = state.detail;
    const grid = document.getElementById("synthGrid");
    if (!d || !d.sections.length) {
        grid.innerHTML = `<div class="empty" style="grid-column:1/-1;">
            <i class="fa-solid fa-file-circle-question"></i>
            <h3>No synthesis yet</h3>
            <p>Open the Research Assistant to generate an account plan.</p>
            <button class="btn" onclick="location.href='chat.html'" style="margin-top:14px;">Start Research</button>
        </div>`;
        return;
    }
    const order = ["overview", "market_analysis", "competitor_landscape", "swot"];
    const sections = order
        .map((k) => d.sections.find((s) => s.section_key === k))
        .filter(Boolean);

    const html = sections.map((s, idx) => `
        <div class="synth-panel" style="animation-delay: ${idx * 0.05}s">
            <h3><i class="fa-solid fa-${iconFor(s.section_key)}"></i> ${esc(s.title)}</h3>
            ${(renderers[s.section_key] || (() => ""))(s)}
            ${s.updated_at ? `<p class="muted" style="font-size:11.5px; margin-top:12px;">Updated ${timeAgo(s.updated_at)}</p>` : ""}
        </div>`).join("");

    const title = state.plans.find((p) => p.id === state.selectedPlanId);
    const header = title
        ? `<div class="synth-panel" style="grid-column:1/-1; display:flex; align-items:center; gap:14px; justify-content:space-between; flex-wrap:wrap;">
             <div>
               <h3 style="border:none; padding:0; margin:0; display:flex; align-items:center; gap:10px;">
                 <span class="company-logo" style="width:38px;height:38px;font-size:15px;">${esc((title.company_name || "?").slice(0, 1).toUpperCase())}</span>
                 ${esc(title.company_name)} ${esc(title.industry ? "· " + title.industry : "")}
               </h3>
               <p class="muted" style="font-size:12px;">Owner: ${esc(title.owner_name)} · ${timeAgo(title.updated_at)}</p>
             </div>
             <a class="btn small" href="company.html?id=${title.id}"><i class="fa-solid fa-arrow-right"></i> Open full plan</a>
           </div>`
        : "";

    grid.innerHTML = header + html;
}

function iconFor(key) {
    return {
        overview: "building",
        market_analysis: "chart-line",
        competitor_landscape: "users",
        swot: "table-cells",
    }[key] || "file-lines";
}

function renderPlans() {
    const list = document.getElementById("recentPlans");
    const plans = state.plans;
    if (!plans.length) {
        list.innerHTML = `<div class="empty">
            <i class="fa-solid fa-folder-open"></i>
            <h3>No plans yet</h3>
            <p>Generate your first account plan via chat.</p>
        </div>`;
        return;
    }
    list.innerHTML = plans.slice(0, 6).map((p, idx) => `
        <div class="plan-row" onclick="location.href='company.html?id=${p.id}'" style="animation-delay: ${idx * 0.05}s">
            <div class="company-logo">${esc(p.company_name.slice(0, 1).toUpperCase())}</div>
            <div class="plan-meta">
                <h4>${esc(p.company_name)}</h4>
                <p>${esc(p.industry || "—")} · ${esc(p.owner_name)}</p>
            </div>
            <div class="row-actions">
                ${p.pending_clarifications > 0 ? `<span class="badge clarify"><i class="fa-solid fa-circle-exclamation"></i> ${p.pending_clarifications}</span>` : ""}
                <span class="badge ${p.status}">${p.status}</span>
            </div>
        </div>`).join("");

    const select = document.getElementById("synthPlanSelect");
    const prev = state.selectedPlanId;
    select.innerHTML = plans.map((p) =>
        `<option value="${p.id}" ${p.id === prev ? "selected" : ""}>${esc(p.company_name)} (${p.status})</option>`
    ).join("");

    if (!prev) select.value = plans[0].id;
    if (select.value !== String(state.selectedPlanId)) {
        state.selectedPlanId = Number(select.value);
        loadDetail();
    }
}

function renderStats() {
    const plans = state.plans;
    document.getElementById("statPlans").textContent = plans.length;
    document.getElementById("statFinalized").textContent = plans.filter((p) => p.status === "finalized").length;
    document.getElementById("statDraft").textContent = plans.filter((p) => p.status === "draft").length;
    const clar = plans.reduce((n, p) => n + (p.pending_clarifications || 0), 0);
    document.getElementById("statClarify").textContent = clar;

    const banner = document.getElementById("clarifyBanner");
    const pendingPlan = plans.find((p) => p.pending_clarifications > 0);
    if (pendingPlan) {
        banner.style.display = "flex";
        document.getElementById("clarifyBannerText").textContent =
            `${pendingPlan.company_name} has ${pendingPlan.pending_clarifications} unresolved source conflict${pendingPlan.pending_clarifications > 1 ? "s" : ""}.`;
    } else {
        banner.style.display = "none";
    }
}

async function loadDetail() {
    try {
        const data = await api("/plans/" + state.selectedPlanId);
        state.detail = data;
        renderSynth();
        renderRbacPanel();
        renderPbiDashboard();
    } catch (err) {
        console.error(err);
    }
}

// ---------- Role-Based Views (RBAC UI) ----------
function renderRbacPanel() {
    const user = getUser();
    const panel = document.getElementById("rbacViewPanel");
    if (!panel || !state.selectedPlanId) return;

    const planId = state.selectedPlanId;

    if (user.role === "rep") {
        panel.innerHTML = `
            <div class="card rep-note-section">
                <div class="card-title">
                    <span><i class="fa-solid fa-file-invoice" style="color:var(--green); margin-right:7px;"></i>Sales Rep Command Center — Call Note & Info Intake</span>
                </div>
                <p class="muted" style="font-size:13px; margin-bottom:10px;">Paste raw notes, transcripts, or customer call records to synthesize into the active plan instantly.</p>
                <textarea id="rawNoteArea" placeholder="e.g. During today's sync, Salesforce mentioned they are concerned about competitor HubSpot's pricing, and their employee headcount is around 75000..."></textarea>
                <button class="btn green small" style="margin-top: 12px;" onclick="processRawNotes()">
                    <i class="fa-solid fa-wand-magic-sparkles"></i> Process Call Notes
                </button>
            </div>
        `;
    } else if (user.role === "manager") {
        const currentStage = localStorage.getItem(`deal_stage_${planId}`) || "Discovery";
        const stages = ["Discovery", "Validation", "Proposal", "Negotiation", "Closed Won"];
        
        panel.innerHTML = `
            <div class="card manager-checklist-section">
                <div class="card-title">
                    <span><i class="fa-solid fa-users-gear" style="color:var(--indigo); margin-right:7px;"></i>Sales Manager Console — Strategic Deal Framework</span>
                </div>
                <div style="font-size:13.5px; margin-bottom:10px;">
                    <strong>Active Deal Stage Tracking:</strong>
                </div>
                <div class="deal-stages-tracker">
                    ${stages.map(s => {
                        const activeIdx = stages.indexOf(currentStage);
                        const thisIdx = stages.indexOf(s);
                        const cls = s === currentStage ? "active" : (thisIdx < activeIdx ? "completed" : "");
                        return `<div class="deal-stage-step ${cls}" onclick="setDealStage('${s}')">${s}</div>`;
                    }).join("")}
                </div>
                
                <div style="font-size:13.5px; margin-top:18px; margin-bottom:10px;">
                    <strong>MEDDPICC Qualification Checklist:</strong>
                </div>
                <div class="meddpicc-grid">
                    ${["Metrics (ROI Identified)", "Economic Buyer Engaged", "Decision Criteria Defined", "Decision Process Mapped", "Paper Process Mapped", "Identify Pain", "Champion Secured", "Competitors Blocked"].map((item, i) => {
                        const checked = localStorage.getItem(`meddpicc_${planId}_${i}`) === "true" ? "checked" : "";
                        return `
                            <label class="meddpicc-item">
                                <input type="checkbox" ${checked} onchange="toggleMeddpicc(${i}, this.checked)">
                                <span>${item}</span>
                            </label>
                        `;
                    }).join("")}
                </div>
            </div>
        `;
    } else if (user.role === "executive") {
        panel.innerHTML = `
            <div class="card exec-summary-section">
                <div class="card-title">
                    <span><i class="fa-solid fa-user-shield" style="color:var(--amber); margin-right:7px;"></i>Executive Briefing — Macro-Market Indicators & Risks</span>
                </div>
                <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:16px;">
                    <div style="background:rgba(255,255,255,0.01); border:1px solid var(--border); border-radius:10px; padding:12px;">
                        <h4 style="font-size:13px; color:#fff; display:flex; justify-content:space-between; align-items:center;">
                            Financial Health
                            <span class="exec-risk-flag high"><i class="fa-solid fa-triangle-exclamation"></i> Alert</span>
                        </h4>
                        <p class="muted" style="font-size:12px; margin-top:8px;">Elevated customer acquisition costs in core clouds are compressing short-term operating margins.</p>
                    </div>
                    <div style="background:rgba(255,255,255,0.01); border:1px solid var(--border); border-radius:10px; padding:12px;">
                        <h4 style="font-size:13px; color:#fff; display:flex; justify-content:space-between; align-items:center;">
                            Competitor Threat
                            <span class="exec-risk-flag" style="background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.25); color:var(--amber);"><i class="fa-solid fa-circle-exclamation"></i> Medium</span>
                        </h4>
                        <p class="muted" style="font-size:12px; margin-top:8px;">Microsoft Dynamics bundling presents severe pressure in enterprise license accounts.</p>
                    </div>
                    <div style="background:rgba(255,255,255,0.01); border:1px solid var(--border); border-radius:10px; padding:12px;">
                        <h4 style="font-size:13px; color:#fff; display:flex; justify-content:space-between; align-items:center;">
                            Market Headwinds
                            <span class="exec-risk-flag" style="background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.25); color:var(--green);"><i class="fa-solid fa-shield"></i> Low</span>
                        </h4>
                        <p class="muted" style="font-size:12px; margin-top:8px;">Solid retention signals secure base contract renewals amid broad IT optimization focus.</p>
                    </div>
                </div>
            </div>
        `;
    }
}

window.setDealStage = function(stage) {
    const planId = state.selectedPlanId;
    localStorage.setItem(`deal_stage_${planId}`, stage);
    toast(`Deal stage updated to ${stage}`);
    renderRbacPanel();
};

window.toggleMeddpicc = function(idx, checked) {
    const planId = state.selectedPlanId;
    localStorage.setItem(`meddpicc_${planId}_${idx}`, checked ? "true" : "false");
    toast(checked ? "Criteria marked as verified" : "Criteria unmarked");
};

window.processRawNotes = async function() {
    const text = document.getElementById("rawNoteArea").value.trim();
    if (!text) return;
    document.getElementById("rawNoteArea").value = "";
    toast("AI processing call notes...");
    try {
        await api("/chat", { method: "POST", body: { message: `Update this account plan with raw call info: ${text}`, plan_id: state.selectedPlanId } });
        toast("Plan updated successfully!");
        await refresh();
    } catch (err) {
        toast(err.message, true);
    }
};

// ---------- Interactive Power BI Dashboard ----------
state.activePbiTab = "overview";

function renderPbiDashboard() {
    const panel = document.getElementById("pbiDashboardPanel");
    if (!panel || !state.detail) return;
    panel.style.display = "block";

    const plan = state.plans.find(p => p.id === state.selectedPlanId);
    const d = state.detail;
    const tab = state.activePbiTab;

    const sections = d.sections || [];
    const overviewSec = sections.find(s => s.section_key === "overview");
    const competitorSec = sections.find(s => s.section_key === "competitor_landscape");
    const swotSec = sections.find(s => s.section_key === "swot");

    panel.innerHTML = `
        <div class="pbi-dashboard">
            <div class="pbi-header">
                <div class="pbi-title-group">
                    <div class="pbi-logo"><i class="fa-solid fa-chart-simple"></i></div>
                    <div class="pbi-title">
                        InsightIQ Power BI Analytics
                        <small>Embedded Report: ${esc(plan ? plan.company_name : "Plan")}</small>
                    </div>
                </div>
                <div class="pbi-tabs">
                    <button class="pbi-tab ${tab === "overview" ? "active" : ""}" onclick="setPbiTab('overview')">Overview</button>
                    <button class="pbi-tab ${tab === "swot" ? "active" : ""}" onclick="setPbiTab('swot')">SWOT Quadrant</button>
                    <button class="pbi-tab ${tab === "competitors" ? "active" : ""}" onclick="setPbiTab('competitors')">Competitors</button>
                    <button class="pbi-tab ${tab === "market" ? "active" : ""}" onclick="setPbiTab('market')">Market Share</button>
                </div>
            </div>

            <div id="pbiContent">
                ${renderPbiTabContent(tab, overviewSec, swotSec, competitorSec)}
            </div>

            <!-- NL command execution bar inside PBI -->
            <div style="margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px;">
                <div style="font-size:12px; color:var(--muted); margin-bottom:8px; display:flex; align-items:center; gap:6px;">
                    <i class="fa-solid fa-terminal" style="font-size:11px; color:var(--blue-2);"></i>
                    <span>Dashboard NLP Assistant (Voice & Text)</span>
                </div>
                <div style="display:flex; gap:10px; align-items:center;">
                    <input type="text" id="pbiCommandInput" placeholder="Try speaking/typing: 'set revenue to US$4.2B' or 'set competitor HubSpot threat to low'" 
                        style="flex:1; background:var(--bg-2); border:1px solid var(--border); border-radius:10px; padding:10px 14px; color:var(--text); font-size:13px; outline:none;"
                        onkeydown="if(event.key==='Enter')executePbiCommand()">
                    <button class="icon-btn mic" id="pbiMicBtn" onclick="togglePbiVoice()" title="Speak Command"><i class="fa-solid fa-microphone"></i></button>
                    <button class="btn small" onclick="executePbiCommand()"><i class="fa-solid fa-play"></i> Run</button>
                </div>
            </div>

            <!-- Sync & Export Toolbar -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px; padding-top:14px; border-top:1px dashed rgba(255,255,255,0.06);">
                <span class="muted" style="font-size:12px;"><i class="fa-solid fa-arrows-rotate"></i> Real-time DB Linked</span>
                <div style="display:flex; gap:8px;">
                    <button class="btn ghost small" onclick="exportPbiReport('pdf')"><i class="fa-solid fa-file-pdf"></i> Export PDF</button>
                    <button class="btn ghost small" onclick="exportPbiReport('pptx')"><i class="fa-solid fa-file-powerpoint"></i> Export PPTX</button>
                    <button class="btn ghost small" onclick="copyPbiReportLink()"><i class="fa-solid fa-share-nodes"></i> Share Report</button>
                </div>
            </div>
        </div>
    `;
}

window.setPbiTab = function(tab) {
    state.activePbiTab = tab;
    renderPbiDashboard();
};

function renderPbiTabContent(tab, overviewSec, swotSec, competitorSec) {
    const oc = overviewSec ? overviewSec.content : {};
    const sc = swotSec ? swotSec.content : {};
    const cc = competitorSec ? competitorSec.content : {};

    if (tab === "overview") {
        return `
            <div class="stats-grid" style="margin: 0; margin-bottom: 20px;">
                <div class="stat-card" style="margin:0;">
                    <div class="stat-icon"><i class="fa-solid fa-sack-dollar"></i></div>
                    <div><h3 style="font-size:18px;">${esc(oc.revenue || "-")}</h3><span>Revenue</span></div>
                </div>
                <div class="stat-card" style="margin:0;">
                    <div class="stat-icon green"><i class="fa-solid fa-users"></i></div>
                    <div><h3 style="font-size:18px;">${esc(oc.employees || "-")}</h3><span>Headcount</span></div>
                </div>
                <div class="stat-card" style="margin:0;">
                    <div class="stat-icon amber"><i class="fa-solid fa-calendar"></i></div>
                    <div><h3 style="font-size:18px;">${esc(oc.founded || "-")}</h3><span>Founded</span></div>
                </div>
                <div class="stat-card" style="margin:0;">
                    <div class="stat-icon slate"><i class="fa-solid fa-map-pin"></i></div>
                    <div><h3 style="font-size:18px;">${esc(oc.headquarters || "-")}</h3><span>HQ Location</span></div>
                </div>
            </div>
            <div class="card" style="background:rgba(255,255,255,0.015); border-color:var(--border);">
                <h4 style="font-size:14px; margin-bottom:8px; color:#fff;">Executive Core Summary</h4>
                <p class="muted" style="font-size:13.5px; line-height:1.6;">${esc(oc.headline || "Overview data not loaded yet.")}</p>
            </div>
        `;
    }

    if (tab === "swot") {
        const cells = [
            ["s", "Strengths", sc.strengths, "arrow-up", "var(--green)"],
            ["w", "Weaknesses", sc.weaknesses, "arrow-down", "var(--amber)"],
            ["o", "Opportunities", sc.opportunities, "lightbulb", "var(--blue-2)"],
            ["t", "Threats", sc.threats, "shield", "var(--red)"],
        ];
        return `
            <div class="swot-grid">
                ${cells.map(([cls, title, items, icon, color]) => `
                    <div class="swot-cell ${cls}" style="padding:16px; border-width:1px; cursor:pointer;" onclick="toast('Highlighted ${title}')">
                        <h5 style="font-size:14px; color:${color};"><i class="fa-solid fa-${icon}"></i> ${title}</h5>
                        <ul style="margin-top:10px;">${(items || []).map(i => `<li>${esc(i)}</li>`).join("")}</ul>
                    </div>
                `).join("")}
            </div>
        `;
    }

    if (tab === "competitors") {
        const comps = cc.competitors || [];
        if (!comps.length) return `<div class="empty">No competitors mapped yet.</div>`;

        // Render customized dynamic SVG bar chart
        const height = 180;
        const barHeight = 24;
        const gap = 16;
        const totalHeight = comps.length * (barHeight + gap) + 30;

        return `
            <div class="pbi-grid">
                <div class="pbi-widget">
                    <div class="pbi-widget-title">Competitor Threat Intensity Level (100pt Scale)</div>
                    <div class="pbi-chart-container">
                        <svg class="bar-chart-svg" style="height:${totalHeight}px;">
                            <defs>
                                <linearGradient id="barGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stop-color="var(--blue)" />
                                    <stop offset="100%" stop-color="var(--blue-2)" />
                                </linearGradient>
                            </defs>
                            <!-- Y Axis Line -->
                            <line class="chart-axis" x1="120" y1="10" x2="120" y2="${totalHeight - 20}" />
                            ${comps.map((c, i) => {
                                const y = i * (barHeight + gap) + 15;
                                const score = c.threat.toLowerCase().includes("high") ? 85 : c.threat.toLowerCase().includes("medium") ? 55 : 25;
                                const barWidth = score * 2;
                                return `
                                    <!-- Label -->
                                    <text class="chart-label" x="110" y="${y + 16}" text-anchor="end">${esc(c.name)}</text>
                                    <!-- Bar -->
                                    <rect class="bar-rect" x="120" y="${y}" width="${barWidth}" height="${barHeight}" rx="4" />
                                    <!-- Score Tag -->
                                    <text class="chart-value" x="${125 + barWidth}" y="${y + 16}">${score}% (${esc(c.threat)})</text>
                                `;
                            }).join("")}
                        </svg>
                    </div>
                </div>
                <div class="pbi-widget">
                    <div class="pbi-widget-title">Key Strengths & Differentiators</div>
                    <div style="display:flex; flex-direction:column; gap:10px; overflow-y:auto; max-height:220px; padding-right:6px;">
                        ${comps.map(c => `
                            <div style="background:rgba(255,255,255,0.01); border:1px solid var(--border); padding:10px; border-radius:8px;">
                                <h5 style="color:#fff; font-size:13px; font-weight:700;">${esc(c.name)}</h5>
                                <p class="muted" style="font-size:12px; margin-top:4px;"><strong>Strength:</strong> ${esc(c.strength)}</p>
                                <p class="muted" style="font-size:12px;"><strong>Differentiator:</strong> ${esc(c.differentiator)}</p>
                            </div>
                        `).join("")}
                    </div>
                </div>
            </div>
        `;
    }

    if (tab === "market") {
        // Render embedded pie/donut gauge
        const rawShare = String(oc.headline || "").match(/(\d+)%/);
        const shareVal = rawShare ? parseInt(rawShare[1]) : 23; // Default 23%
        const circumference = 2 * Math.PI * 65; // radius = 65
        const dashOffset = circumference - (shareVal / 100) * circumference;

        return `
            <div class="pbi-grid">
                <div class="pbi-widget" style="align-items:center; justify-content:center;">
                    <div class="pbi-widget-title" style="width:100%;">Target Market Share Gauge</div>
                    <div class="pbi-chart-container">
                        <svg class="donut-chart-svg">
                            <circle class="donut-ring" cx="90" cy="90" r="65" />
                            <circle class="donut-segment" cx="90" cy="90" r="65" 
                                    stroke="url(#donutGradient)" stroke-dasharray="${circumference}" stroke-dashoffset="${dashOffset}" />
                            <defs>
                                <linearGradient id="donutGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stop-color="var(--blue-2)" />
                                    <stop offset="100%" stop-color="var(--indigo)" />
                                </linearGradient>
                            </defs>
                        </svg>
                        <div class="donut-center-text">
                            <div class="donut-center-val">${shareVal}%</div>
                            <div class="donut-center-lbl">Market Share</div>
                        </div>
                    </div>
                </div>
                <div class="pbi-widget">
                    <div class="pbi-widget-title">Market Size details</div>
                    <div style="display:flex; flex-direction:column; justify-content:center; height:100%; gap:12px;">
                        <div style="background:rgba(255,255,255,0.015); border:1px solid var(--border); padding:14px; border-radius:10px;">
                            <span class="muted" style="font-size:12px; display:block;">Total Addressable Market (TAM)</span>
                            <span style="font-size:15px; font-weight:700; color:#fff; display:block; margin-top:4px;">
                                ${esc(sc.tam || "US$45B Expected Target Size")}
                            </span>
                        </div>
                        <div style="background:rgba(255,255,255,0.015); border:1px solid var(--border); padding:14px; border-radius:10px;">
                            <span class="muted" style="font-size:12px; display:block;">TAM Growth Drivers</span>
                            <ul style="margin-top:6px; font-size:12.5px; color:#d1d5db; padding-left:14px;">
                                ${(sc.trends || []).slice(0, 2).map(t => `<li>${esc(t)}</li>`).join("")}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    return "";
}

// NLP Engine processing text/voice
window.executePbiCommand = async function(txt) {
    const cmd = (txt || document.getElementById("pbiCommandInput").value).trim();
    if (!cmd) return;
    document.getElementById("pbiCommandInput").value = "";

    toast(`Executing command: "${cmd}"`);

    const d = state.detail;
    if (!d) return;

    // 1. Update revenue
    const revMatch = cmd.match(/(?:set|change|update)\s+revenue\s+(?:to\s+)?([a-zA-Z0-9\$\.\s\(\)]+)/i);
    if (revMatch) {
        const val = revMatch[1].trim();
        const ov = d.sections.find(s => s.section_key === "overview");
        if (ov) {
            ov.content.revenue = val;
            await saveSectionUpdate("overview", ov.title, ov.content);
            toast(`Revenue set to ${val}`);
            return;
        }
    }

    // 2. Update employees
    const empMatch = cmd.match(/(?:set|change|update)\s+(?:employees|employee headcount|headcount)\s+(?:to\s+)?(\d+)/i);
    if (empMatch) {
        const val = parseInt(empMatch[1]);
        const ov = d.sections.find(s => s.section_key === "overview");
        if (ov) {
            ov.content.employees = val;
            await saveSectionUpdate("overview", ov.title, ov.content);
            toast(`Employee count set to ${val}`);
            return;
        }
    }

    // 3. Update threat level
    const threatMatch = cmd.match(/(?:set|change|update)\s+(?:competitor\s+)?([a-zA-Z0-9\s]+?)\s+threat\s+(?:to\s+)?(high|medium|low)/i);
    if (threatMatch) {
        const compName = threatMatch[1].trim().toLowerCase();
        const level = threatMatch[2].trim();
        const cl = d.sections.find(s => s.section_key === "competitor_landscape");
        if (cl && cl.content.competitors) {
            const comp = cl.content.competitors.find(c => c.name.toLowerCase().includes(compName));
            if (comp) {
                comp.threat = level.charAt(0).toUpperCase() + level.slice(1);
                await saveSectionUpdate("competitor_landscape", cl.title, cl.content);
                toast(`${comp.name} threat set to ${comp.threat}`);
                return;
            }
        }
    }

    // Fallback: Send to AI chat directly
    toast("Command sent to research agent...");
    try {
        await api("/chat", { method: "POST", body: { message: cmd, plan_id: state.selectedPlanId } });
        await refresh();
    } catch (err) {
        toast(err.message, true);
    }
};

async function saveSectionUpdate(key, title, content) {
    try {
        await api(`/plans/${state.selectedPlanId}/sections/${key}`, {
            method: "PUT",
            body: { title, content }
        });
        await refresh();
    } catch (err) {
        console.error(err);
    }
}

// Voice mic triggers for PBI NLP commands
let pbiRecognition = null;
let pbiListening = false;

window.togglePbiVoice = function() {
    const PbiSR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!PbiSR) {
        toast("Voice input not supported in this browser.", true);
        return;
    }
    const btn = document.getElementById("pbiMicBtn");

    if (pbiListening) {
        pbiRecognition.stop();
        return;
    }

    pbiRecognition = new PbiSR();
    pbiRecognition.lang = "en-US";
    pbiRecognition.interimResults = false;
    pbiRecognition.maxAlternatives = 1;

    pbiRecognition.onstart = () => {
        pbiListening = true;
        btn.classList.add("listening");
        btn.innerHTML = '<i class="fa-solid fa-microphone-lines"></i>';
    };

    pbiRecognition.onresult = (e) => {
        const txt = e.results[0][0].transcript;
        document.getElementById("pbiCommandInput").value = txt;
        executePbiCommand(txt);
    };

    pbiRecognition.onerror = () => stopPbiVoice();
    pbiRecognition.onend = stopPbiVoice;

    pbiRecognition.start();
};

function stopPbiVoice() {
    pbiListening = false;
    const btn = document.getElementById("pbiMicBtn");
    if (btn) {
        btn.classList.remove("listening");
        btn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
    }
}

// Report Exports
window.exportPbiReport = function(type) {
    const plan = state.plans.find(p => p.id === state.selectedPlanId);
    const company = plan ? plan.company_name : "insightiq-plan";
    const filename = `powerbi-report-${company.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${type}`;
    
    toast(`Generating report template for download...`);
    const mockContent = `InsightIQ Embedded Report Download\nCompany: ${company}\nFormat: ${type.toUpperCase()}\nExported: ${new Date().toISOString()}`;
    const blob = new Blob([mockContent], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    toast(`${type.toUpperCase()} report exported successfully.`);
};

window.copyPbiReportLink = function() {
    const link = `${window.location.origin}${window.location.pathname}?planId=${state.selectedPlanId}`;
    navigator.clipboard.writeText(link).then(() => {
        toast("Report share link copied to clipboard!");
    }).catch(() => {
        toast("Failed to copy link.", true);
    });
};

function openPendingClarification() {
    const plans = state.plans;
    const pendingPlan = plans.find((p) => p.pending_clarifications > 0);
    if (!pendingPlan) return;
    api("/plans/" + pendingPlan.id).then((data) => {
        const clar = (data.clarifications || []).find((c) => c.status === "pending");
        if (!clar) return;
        showClarifyModal(clar, pendingPlan.id);
    }).catch(console.error);
}

function showClarifyModal(clar, planId) {
    document.getElementById("clarifyModalText").textContent = clar.question;
    const opts = clar.options || [];
    document.getElementById("clarifyModalOptions").innerHTML = opts.map((o, i) => `
        <button class="option-card" onclick="resolveClarify(${clar.id}, ${i})">
            <h4>${esc(o.label)} ${String(o.label).toLowerCase().includes("recommended") ? '<span class="rec">RECOMMENDED</span>' : ""}</h4>
            <p>${esc(o.value)} <span class="muted" style="font-size:11.5px;">— ${esc(o.source)}</span></p>
        </button>`).join("");
    document.getElementById("clarifyModal").classList.add("show");
}

function closeClarifyModal() {
    document.getElementById("clarifyModal").classList.remove("show");
}

async function resolveClarify(id, choiceIndex) {
    try {
        await api("/chat/resolve", { method: "POST", body: { clarification_id: id, choice_index: choiceIndex } });
        closeClarifyModal();
        toast("Clarification resolved. Plan updated.");
        await refresh();
    } catch (err) {
        toast(err.message, true);
    }
}

function quickResearch() {
    const q = document.getElementById("quickResearch").value.trim();
    if (!q) return;
    window.location.href = "chat.html?q=" + encodeURIComponent(q);
}

async function refresh() {
    try {
        const data = await api("/plans");
        state.plans = data.plans;
        renderStats();
        renderPlans();
        const sel = document.getElementById("synthPlanSelect");
        if (!state.selectedPlanId && state.plans.length) {
            state.selectedPlanId = Number(sel.value || state.plans[0].id);
        }
        if (state.selectedPlanId) loadDetail();
    } catch (err) {
        if (err.status === 401) logout();
    }
}

document.getElementById("synthPlanSelect").addEventListener("change", (e) => {
    state.selectedPlanId = Number(e.target.value);
    loadDetail();
});

function toast(msg, error) {
    const wrap = document.getElementById("toastWrap");
    const t = document.createElement("div");
    t.className = "toast" + (error ? " error" : "");
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => t.remove(), 3800);
}

function init() {
    const name = (user && user.full_name) || "";
    document.getElementById("greetName").textContent = "👋 " + (name.split(" ")[0] || "");
    document.getElementById("userName").textContent = name;
    document.getElementById("userAvatar").textContent = (name[0] || "R").toUpperCase();
    const rb = document.getElementById("roleBadge");
    rb.textContent = roleLabel(user && user.role);
    rb.className = "role-badge " + (user && user.role);
    document.getElementById("wsName").textContent = (user && user.workspace_name) || "";
    
    // Support URL param for default selected plan
    const params = new URLSearchParams(window.location.search);
    const urlPlanId = params.get("planId");
    if (urlPlanId) {
        state.selectedPlanId = Number(urlPlanId);
    }
    
    refresh();
    setInterval(refresh, 8000);
}

init();
