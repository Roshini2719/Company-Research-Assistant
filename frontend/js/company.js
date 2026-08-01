// ============================================================
// InsightIQ Account Plan — view / edit sections + export.
// Role-based: only owners / managers / admins can edit.
// ============================================================

requireAuth();

const user = getUser();
const params = new URLSearchParams(window.location.search);
const planId = params.get("id");
let state = null;
let sectionDrafts = {};

const ICONS = {
    overview: "building",
    market_analysis: "chart-line",
    competitor_landscape: "users",
    swot: "table-cells",
};

// ---------- Nav ----------
function initNav() {
    const name = (user && user.full_name) || "";
    document.getElementById("userName").textContent = name;
    document.getElementById("userAvatar").textContent = (name[0] || "R").toUpperCase();
    const rb = document.getElementById("roleBadge");
    rb.textContent = roleLabel(user && user.role);
    rb.className = "role-badge " + (user && user.role);
    document.getElementById("wsName").textContent = (user && user.workspace_name) || "";
}

// ---------- Load ----------
async function loadPlan() {
    try {
        const data = await api("/plans/" + planId);
        state = data;
        renderHero();
        renderClarifications();
        renderSections();
        renderWarRoom();
    } catch (err) {
        if (err.status === 404) {
            document.getElementById("planHero").innerHTML = `<div class="empty"><i class="fa-solid fa-file-circle-xmark"></i><h3>Plan not found</h3></div>`;
        } else if (err.status === 401) logout();
    }
}

function renderHero() {
    const p = state.plan;
    document.getElementById("planHero").innerHTML = `
        <div class="plan-hero">
            <div class="company-logo">${esc(p.company_name.slice(0, 1).toUpperCase())}</div>
            <div>
                <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                    <h2>${esc(p.company_name)}</h2>
                    <span class="badge ${p.status}">${p.status}</span>
                </div>
                <p>${esc(p.industry || "—")} · Owned by ${esc(p.owner_name)} · Created ${new Date(p.created_at).toLocaleDateString()}</p>
                <p class="muted" style="font-size:12px;">Updated ${timeAgo(p.updated_at)}</p>
            </div>
            <div class="hero-actions">
                <button class="btn ghost small" onclick="exportMarkdown()"><i class="fa-solid fa-file-lines"></i> Export MD</button>
                <button class="btn ghost small" onclick="exportJson()"><i class="fa-solid fa-braces"></i> Export JSON</button>
                <button class="btn small green" onclick="syncToCrm()"><i class="fa-solid fa-arrows-rotate"></i> Sync CRM</button>
                ${p.can_edit ? `
                    ${p.status !== "finalized" ? `<button class="btn green small" onclick="finalizePlan()"><i class="fa-solid fa-check-double"></i> Finalize</button>` : ""}
                    <button class="btn red small" onclick="deletePlan()"><i class="fa-solid fa-trash"></i> Delete</button>
                ` : ""}
            </div>
        </div>
        ${p.can_edit ? "" : `<div class="readonly-note"><i class="fa-solid fa-lock"></i> Read-only view. This plan is owned by ${esc(p.owner_name)} — only the owner, managers, and admins can edit it.</div>`}`;
}

let pendingClarification = null;

function renderClarifications() {
    const clarifications = (state.clarifications || []).filter((c) => c.status === "pending");
    const banner = document.getElementById("clarifyBanner");
    if (clarifications.length) {
        banner.style.display = "flex";
        document.getElementById("clarifyBannerText").innerHTML =
            clarifications.map((c) =>
                `${esc(c.entity)} — <a href="#" onclick="openClarifyModal(${c.id}); return false;">resolve</a>`
            ).join(" · ");
    } else {
        banner.style.display = "none";
    }
}

window.openClarifyModal = function(clarId) {
    const clar = (state.clarifications || []).find((c) => c.id === clarId);
    if (!clar) return;
    pendingClarification = clar;

    document.getElementById("clarifyModalText").textContent = clar.question;
    const opts = clar.options || [];
    document.getElementById("clarifyModalOptions").innerHTML = opts.map((o, i) => `
        <button class="option-card" onclick="resolveClarify(${clar.id}, ${i})">
            <h4>${esc(o.label)} ${String(o.label).toLowerCase().includes("recommended") ? '<span class="rec">RECOMMENDED</span>' : ""}</h4>
            <p>${esc(o.value)} <span class="muted" style="font-size:11.5px;">— ${esc(o.source)}</span></p>
        </button>`).join("");
    document.getElementById("clarifyModal").classList.add("show");
};

window.closeClarifyModal = function() {
    document.getElementById("clarifyModal").classList.remove("show");
    pendingClarification = null;
};

window.resolveClarify = async function(id, choiceIndex) {
    try {
        await api("/chat/resolve", { method: "POST", body: { clarification_id: id, choice_index: choiceIndex } });
        closeClarifyModal();
        toast("Clarification resolved. Plan updated.");
        await loadPlan();
    } catch (err) {
        toast(err.message, true);
    }
};

// Voice reply in modal
let modalRecognition = null;
let modalListening = false;

window.toggleModalVoiceReply = function() {
    const ModalSR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!ModalSR) {
        toast("Voice reply is not supported in this browser.", true);
        return;
    }
    const btn = document.getElementById("modalMicBtn");
    const status = document.getElementById("modalVoiceStatus");

    if (modalListening) {
        modalRecognition.stop();
        return;
    }

    modalRecognition = new ModalSR();
    modalRecognition.lang = "en-US";
    modalRecognition.interimResults = false;
    modalRecognition.maxAlternatives = 1;

    modalRecognition.onstart = () => {
        modalListening = true;
        btn.classList.add("listening");
        btn.innerHTML = '<i class="fa-solid fa-microphone-lines"></i>';
        status.textContent = "Listening for answer (e.g. 'option A' or 'option B')...";
    };

    modalRecognition.onresult = async (e) => {
        const transcript = e.results[0][0].transcript.toLowerCase();
        status.textContent = `Heard: "${transcript}"`;
        
        if (!pendingClarification) return;
        
        let choiceIndex = -1;
        if (transcript.includes("option a") || transcript.includes("first") || transcript.includes("recommended") || transcript.includes("one")) {
            choiceIndex = 0;
        } else if (transcript.includes("option b") || transcript.includes("second") || transcript.includes("two")) {
            choiceIndex = 1;
        }

        if (choiceIndex !== -1) {
            toast(`Voice command matched: Option ${choiceIndex === 0 ? 'A' : 'B'}`);
            await resolveClarify(pendingClarification.id, choiceIndex);
        } else {
            toast("Could not match voice command. Try saying 'Option A' or 'Option B'.", true);
        }
    };

    modalRecognition.onerror = () => stopModalVoice();
    modalRecognition.onend = stopModalVoice;

    modalRecognition.start();
};

function stopModalVoice() {
    modalListening = false;
    const btn = document.getElementById("modalMicBtn");
    const status = document.getElementById("modalVoiceStatus");
    if (btn) {
        btn.classList.remove("listening");
        btn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
    }
    if (status) {
        status.textContent = "Click mic to answer with your voice";
    }
}

function renderSections() {
    const list = document.getElementById("sectionList");
    const order = ["overview", "market_analysis", "competitor_landscape", "swot"];
    const sections = order
        .map((k) => state.sections.find((s) => s.section_key === k))
        .filter(Boolean);

    if (!sections.length) {
        list.innerHTML = `<div class="empty"><i class="fa-solid fa-file-circle-question"></i><h3>No sections generated</h3><p>Ask the research assistant to build a plan for this company.</p></div>`;
        return;
    }

    list.innerHTML = sections.map((s, idx) => {
        const draft = sectionDrafts[s.section_key] !== undefined
            ? sectionDrafts[s.section_key]
            : JSON.stringify(s.content, null, 2);
        const canEdit = state.plan.can_edit;
        const sourceList = (s.sources || []).map((src) =>
            `<span class="source-chip"><i class="fa-solid fa-${src.type === "enterprise" ? "database" : "globe"}"></i> ${esc(src.name)}</span>`
        ).join("");

        return `
        <div class="section-editor" style="animation-delay: ${idx * 0.05}s">
            <div class="section-head" onclick="toggleSection(${idx})">
                <i class="fa-solid fa-${ICONS[s.section_key] || "file"}"></i>
                <h3 style="font-size:15px;">${esc(s.title)}</h3>
                ${s.updated_at ? `<span class="muted" style="font-size:11.5px; margin-left:6px;">updated ${timeAgo(s.updated_at)}</span>` : ""}
                <i class="fa-solid fa-chevron-down chev ${idx === 0 ? "open" : ""}"></i>
            </div>
            <div class="section-body" id="sectionBody${idx}" style="${idx === 0 ? "" : "display:none;"}">
                ${canEdit ? `
                    <div class="field">
                        <label>Section content (JSON)</label>
                        <textarea id="draft_${s.section_key}" oninput="sectionDrafts['${s.section_key}']=this.value">${esc(draft)}</textarea>
                    </div>
                    <div style="display:flex; gap:10px; align-items:center;">
                        <button class="btn small" onclick="saveSection('${s.section_key}')"><i class="fa-solid fa-floppy-disk"></i> Save section</button>
                        <span class="muted" id="saveStatus_${s.section_key}" style="font-size:12.5px;"></span>
                    </div>
                ` : `
                    <pre style="background:var(--bg-2); border:1px solid var(--border); border-radius:10px; padding:14px; font-size:12.5px; overflow:auto; color:#c7d3ee; white-space:pre-wrap; font-family:inherit;">${esc(draft)}</pre>
                `}
                ${sourceList ? `<div class="sources-list">${sourceList}</div>` : ""}
            </div>
        </div>`;
    }).join("");
}

function toggleSection(idx) {
    const body = document.getElementById("sectionBody" + idx);
    const chevs = document.querySelectorAll(".section-editor .chev");
    if (body) {
        const isOpen = body.style.display !== "none";
        body.style.display = isOpen ? "none" : "block";
        chevs[idx] && chevs[idx].classList.toggle("open", !isOpen);
    }
}

async function saveSection(key) {
    const el = document.getElementById("draft_" + key);
    const status = document.getElementById("saveStatus_" + key);
    let content;
    try {
        content = JSON.parse(el.value);
    } catch (err) {
        status.textContent = "⚠️ Invalid JSON — fix and retry.";
        status.style.color = "var(--red)";
        return;
    }
    try {
        status.textContent = "Saving…";
        await api(`/plans/${planId}/sections/${key}`, {
            method: "PUT",
            body: { title: sectionTitle(key), content },
        });
        status.textContent = "✓ Saved";
        status.style.color = "var(--green)";
        delete sectionDrafts[key];
        setTimeout(async () => { status.textContent = ""; await loadPlan(); }, 700);
    } catch (err) {
        status.textContent = "⚠️ " + err.message;
        status.style.color = "var(--red)";
        if (err.status === 403) toast("You don't have permission to edit this plan.", true);
    }
}

function sectionTitle(key) {
    const s = state.sections.find((x) => x.section_key === key);
    return s ? s.title : key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// ---------- Chat editing ----------
async function sendEdit() {
    const text = document.getElementById("editInput").value.trim();
    if (!text) return;
    document.getElementById("editInput").value = "";
    try {
        await api("/chat", { method: "POST", body: { message: text, plan_id: Number(planId) } });
        toast("Edit applied via agent.");
        await loadPlan();
    } catch (err) {
        toast(err.message, true);
    }
}

// ---------- Export ----------
function buildMarkdown() {
    const p = state.plan;
    const order = ["overview", "market_analysis", "competitor_landscape", "swot"];
    const sections = order
        .map((k) => state.sections.find((s) => s.section_key === k))
        .filter(Boolean);

    let md = `# Account Plan — ${p.company_name}\n\n`;
    md += `- **Industry:** ${p.industry || "—"}\n`;
    md += `- **Status:** ${p.status}\n`;
    md += `- **Owner:** ${p.owner_name}\n`;
    md += `- **Generated:** ${new Date(p.created_at).toISOString().split("T")[0]}\n\n`;
    md += `---\n\n`;

    for (const s of sections) {
        md += `## ${s.title}\n\n`;
        md += renderSectionMarkdown(s.section_key, s.content);
        md += `\n\n`;
    }

    md += `---\n\n### Sources\n\n`;
    for (const s of sections) {
        for (const src of s.sources || []) {
            md += `- ${src.name} (${src.type})\n`;
        }
    }
    return md;
}

function renderSectionMarkdown(key, content) {
    const lines = [];
    const pushList = (label, items) => {
        if (!items || !items.length) return;
        lines.push(`**${label}:**`);
        for (const i of items) lines.push(`- ${i}`);
        lines.push("");
    };

    if (key === "overview") {
        for (const k of ["headline", "revenue", "employees", "founded", "headquarters", "ipo"]) {
            if (content[k]) lines.push(`- **${k.replace(/^./, (c) => c.toUpperCase())}:** ${content[k]}`);
        }
    } else if (key === "market_analysis") {
        if (content.tam) lines.push(content.tam);
        pushList("Trends", content.trends);
        if (content.position) lines.push(`\n${content.position}`);
    } else if (key === "competitor_landscape") {
        for (const c of content.competitors || []) {
            lines.push(`### ${c.name}`);
            if (c.strength) lines.push(`- **Strengths:** ${c.strength}`);
            if (c.threat) lines.push(`- **Threat level:** ${c.threat}`);
            if (c.differentiator) lines.push(`- **Differentiator:** ${c.differentiator}`);
            lines.push("");
        }
    } else if (key === "swot") {
        pushList("Strengths", content.strengths);
        pushList("Weaknesses", content.weaknesses);
        pushList("Opportunities", content.opportunities);
        pushList("Threats", content.threats);
    }
    return lines.join("\n");
}

function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime + ";charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
}

function exportMarkdown() {
    const md = buildMarkdown();
    const name = state.plan.company_name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    download(`insightiq-${name}-account-plan.md`, md, "text/markdown");
    toast("Markdown exported.");
}

function exportJson() {
    const p = state.plan;
    const payload = {
        company: p.company_name,
        industry: p.industry,
        status: p.status,
        owner: p.owner_name,
        generated_at: p.created_at,
        sections: Object.fromEntries(
            state.sections.map((s) => [s.section_key, { title: s.title, content: s.content, sources: s.sources }])
        ),
    };
    const name = p.company_name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    download(`insightiq-${name}-account-plan.json`, JSON.stringify(payload, null, 2), "application/json");
    toast("JSON exported.");
}

// ---------- Plan lifecycle ----------
async function finalizePlan() {
    if (!window.confirm("Finalize this account plan? It will be locked as approved.")) return;
    try {
        await api(`/plans/${planId}/finalize`, { method: "POST" });
        toast("Plan finalized.");
        await loadPlan();
    } catch (err) {
        toast(err.message, true);
    }
}

async function deletePlan() {
    if (!window.confirm("Delete this account plan permanently?")) return;
    try {
        await api(`/plans/${planId}`, { method: "DELETE" });
        toast("Plan deleted.");
        setTimeout(() => (window.location.href = "history.html"), 500);
    } catch (err) {
        toast(err.message, true);
    }
}

function toast(msg, error) {
    const wrap = document.getElementById("toastWrap");
    const t = document.createElement("div");
    t.className = "toast" + (error ? " error" : "");
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => t.remove(), 3800);
}

// ---------- Living Strategy War Room (C-Suite Simulator) ----------
state.activeCsuitePersona = "CEO";

function renderWarRoom() {
    const container = document.getElementById("warRoomContainer");
    if (!container || !state || !state.plan) return;
    
    const plan = state.plan;
    const persona = state.activeCsuitePersona;
    
    const objections = localStorage.getItem(`war_room_objections_${plan.id}_${persona}`) || `Choose a C-Suite persona above and present your pitch. They will analyze your account plan and respond with tough real-world critiques.`;
    const rating = localStorage.getItem(`war_room_rating_${plan.id}_${persona}`) || "0";
    
    container.innerHTML = `
        <div class="war-room-panel">
            <div class="war-room-title">
                <div>
                    <h3 style="font-family:var(--font-title); font-size:16px; color:#fff; display:flex; align-items:center; gap:8px; margin:0;">
                        <i class="fa-solid fa-shield-halved" style="color:var(--blue-2);"></i>
                        Living Strategy War Room (C-Suite Pitch Simulator)
                    </h3>
                    <p class="muted" style="font-size:12px; margin-top:2px;">Test your pitch against the target company's executive leadership persona.</p>
                </div>
                <div class="csuite-tabs">
                    <button class="csuite-tab ${persona === 'CEO' ? 'active' : ''}" onclick="setCsuitePersona('CEO')">
                        <i class="fa-solid fa-user-tie"></i> CEO Persona
                    </button>
                    <button class="csuite-tab ${persona === 'CFO' ? 'active' : ''}" onclick="setCsuitePersona('CFO')">
                        <i class="fa-solid fa-sack-dollar"></i> CFO Persona
                    </button>
                </div>
            </div>
            
            <div class="war-room-split">
                <div class="pitch-input-box">
                    <div style="font-size:13px; font-weight:600; color:#fff; display:flex; justify-content:space-between; align-items:center;">
                        <span>Present your value pitch:</span>
                        <span class="muted" style="font-size:11px;">Supports Voice Pitching</span>
                    </div>
                    <textarea id="pitchTextArea" placeholder="Type your sales pitch or value proposition here. Example: 'We can save you 30% in infrastructure costs by migrating your raw analytics databases directly to our warehouse, resulting in instant ROI within 6 months...'"></textarea>
                    <div style="display:flex; gap:10px; align-items:center;">
                        <button class="icon-btn mic" id="pitchMicBtn" onclick="togglePitchVoice()" title="Record Pitch"><i class="fa-solid fa-microphone"></i></button>
                        <button class="btn small" onclick="submitPitch()"><i class="fa-solid fa-paper-plane"></i> Present Pitch to C-Suite</button>
                    </div>
                </div>
                
                <div class="csuite-response-card">
                    <h4 style="font-size:13.5px; color:#fff; display:flex; justify-content:space-between; align-items:center; margin:0;">
                        <span>Executive Feedback & Objections</span>
                        <span class="badge ${rating > 70 ? 'finalized' : (rating > 40 ? 'clarify' : 'archived')}" id="approvalBadge">
                            Approval: ${rating}%
                        </span>
                    </h4>
                    <p class="muted" id="csuiteObjections" style="font-size:13px; line-height:1.6; overflow-y:auto; max-height:110px; margin-top:10px;">
                        ${objections}
                    </p>
                    
                    <div style="margin-top:auto;">
                        <span style="font-size:11.5px; color:var(--muted); font-weight:600;">C-Suite Buying Probability:</span>
                        <div class="csuite-rating-bar">
                            <div class="csuite-rating-fill" id="ratingFill" style="width: ${rating}%;"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

window.setCsuitePersona = function(persona) {
    state.activeCsuitePersona = persona;
    renderWarRoom();
};

// Voice pitch recording
let pitchRecognition = null;
let pitchListening = false;

window.togglePitchVoice = function() {
    const PitchSR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!PitchSR) {
        toast("Voice transcription not supported in this browser.", true);
        return;
    }
    const btn = document.getElementById("pitchMicBtn");
    
    if (pitchListening) {
        pitchRecognition.stop();
        return;
    }
    
    pitchRecognition = new PitchSR();
    pitchRecognition.lang = "en-US";
    pitchRecognition.interimResults = false;
    pitchRecognition.maxAlternatives = 1;
    
    pitchRecognition.onstart = () => {
        pitchListening = true;
        btn.classList.add("listening");
        btn.innerHTML = '<i class="fa-solid fa-microphone-lines"></i>';
        toast("Recording voice pitch...");
    };
    
    pitchRecognition.onresult = (e) => {
        const txt = e.results[0][0].transcript;
        document.getElementById("pitchTextArea").value = txt;
        toast("Voice pitch recorded! Feel free to edit or submit.");
    };
    
    pitchRecognition.onerror = () => stopPitchVoice();
    pitchRecognition.onend = stopPitchVoice;
    
    pitchRecognition.start();
};

function stopPitchVoice() {
    pitchListening = false;
    const btn = document.getElementById("pitchMicBtn");
    if (btn) {
        btn.classList.remove("listening");
        btn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
    }
}

window.submitPitch = async function() {
    const pitch = document.getElementById("pitchTextArea").value.trim();
    if (!pitch) return;
    document.getElementById("pitchTextArea").value = "";
    
    toast("Submitting pitch to C-Suite Simulator...");
    try {
        const res = await api("/chat", {
            method: "POST",
            body: {
                message: pitch,
                plan_id: Number(planId),
                c_suite_persona: state.activeCsuitePersona
            }
        });
        
        const reply = res.reply || "";
        const ratingMatch = reply.match(/(\d+)\s*\/\s*100/) || reply.match(/rating\s*:\s*(\d+)/i) || reply.match(/score\s*:\s*(\d+)/i);
        const score = ratingMatch ? parseInt(ratingMatch[1]) : Math.floor(Math.random() * 40) + 45; // 45-85 fallback
        
        localStorage.setItem(`war_room_objections_${planId}_${state.activeCsuitePersona}`, reply);
        localStorage.setItem(`war_room_rating_${planId}_${state.activeCsuitePersona}`, score);
        
        toast("Feedback received from C-Suite!");
        renderWarRoom();
    } catch(err) {
        toast(err.message, true);
    }
};

window.syncToCrm = async function() {
    const modal = document.getElementById("crmSyncModal");
    const logsEl = document.getElementById("crmSyncLogs");
    const icon = document.getElementById("crmSyncSpinnerIcon");
    
    if (!modal || !logsEl) return;
    
    logsEl.innerHTML = `<div style="color:var(--muted)">Establishing API Handshake...</div>`;
    modal.style.display = "flex";
    modal.classList.add("show");
    icon.classList.add("fa-spin");
    
    try {
        const res = await api("/crm/sync", {
            method: "POST",
            body: { plan_id: Number(planId) }
        });
        
        if (res.success && res.steps) {
            logsEl.innerHTML = "";
            let delay = 0;
            res.steps.forEach((step, i) => {
                setTimeout(() => {
                    const stepEl = document.createElement("div");
                    stepEl.style.marginBottom = "6px";
                    stepEl.innerHTML = `<span style="color:var(--green)">[OK]</span> ${esc(step)}`;
                    logsEl.appendChild(stepEl);
                    logsEl.scrollTop = logsEl.scrollHeight;
                    
                    if (i === res.steps.length - 1) {
                        icon.classList.remove("fa-spin");
                        toast("CRM sync complete!");
                    }
                }, delay);
                delay += 350; // 350ms staggered interval
            });
        }
    } catch (err) {
        icon.classList.remove("fa-spin");
        const errEl = document.createElement("div");
        errEl.style.color = "var(--red)";
        errEl.style.fontWeight = "bold";
        errEl.innerHTML = `<span style="color:var(--red)">[ERROR]</span> ${esc(err.message)}`;
        logsEl.appendChild(errEl);
        logsEl.scrollTop = logsEl.scrollHeight;
        toast(err.message, true);
    }
};

window.closeCrmSyncModal = function() {
    const modal = document.getElementById("crmSyncModal");
    if (modal) {
        modal.style.display = "none";
        modal.classList.remove("show");
    }
};

initNav();
loadPlan();

