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
    } catch (err) {
        console.error(err);
    }
}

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
    refresh();
    setInterval(refresh, 8000);
}

init();
