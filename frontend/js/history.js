// ============================================================
// InsightIQ Plan History — searchable, filterable plan list.
// ============================================================

requireAuth();

const user = getUser();
let plans = [];

function initNav() {
    const name = (user && user.full_name) || "";
    document.getElementById("userName").textContent = name;
    document.getElementById("userAvatar").textContent = (name[0] || "R").toUpperCase();
    const rb = document.getElementById("roleBadge");
    rb.textContent = roleLabel(user && user.role);
    rb.className = "role-badge " + (user && user.role);
    document.getElementById("wsName").textContent = (user && user.workspace_name) || "";
}

async function loadPlans() {
    try {
        const data = await api("/plans");
        plans = data.plans;
        render();
    } catch (err) {
        if (err.status === 401) logout();
        document.getElementById("plansList").innerHTML =
            `<div class="empty"><i class="fa-solid fa-circle-exclamation"></i><h3>Could not load plans</h3><p>${esc(err.message)}</p></div>`;
    }
}

function applyFilters() {
    render();
}

function render() {
    const q = document.getElementById("searchInput").value.trim().toLowerCase();
    const status = document.getElementById("statusFilter").value;
    const list = document.getElementById("plansList");

    let filtered = plans;
    if (status) filtered = filtered.filter((p) => p.status === status);
    if (q) {
        filtered = filtered.filter((p) =>
            [p.company_name, p.industry, p.owner_name].some((v) => (v || "").toLowerCase().includes(q))
        );
    }

    if (!filtered.length) {
        list.innerHTML = `<div class="empty">
            <i class="fa-solid fa-folder-open"></i>
            <h3>No plans match</h3>
            <p>Try a different search or generate a new plan from the research assistant.</p>
            <button class="btn" style="margin-top:14px;" onclick="location.href='chat.html'">Start Research</button>
        </div>`;
        return;
    }

    list.innerHTML = filtered.map((p, idx) => `
        <div class="plan-row" onclick="location.href='company.html?id=${p.id}'" style="animation-delay: ${idx * 0.04}s">
            <div class="company-logo">${esc(p.company_name.slice(0, 1).toUpperCase())}</div>
            <div class="plan-meta">
                <h4>${esc(p.company_name)}</h4>
                <p>${esc(p.industry || "—")} · Owned by ${esc(p.owner_name)} · Updated ${timeAgo(p.updated_at)}</p>
            </div>
            <div class="row-actions">
                ${p.pending_clarifications > 0 ? `<span class="badge clarify"><i class="fa-solid fa-circle-exclamation"></i> ${p.pending_clarifications} pending</span>` : ""}
                <span class="badge ${p.status}">${p.status}</span>
            </div>
        </div>`).join("");
}

initNav();
loadPlans();
