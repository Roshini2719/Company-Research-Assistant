// ============================================================
// InsightIQ Research Assistant — chat + clarification modal +
// voice input + live synthesis rail + conversational editing.
// ============================================================

requireAuth();

const user = getUser();
let currentPlanId = null;
let plans = [];
let clarPending = null;

const messagesEl = document.getElementById("messages");
const inputEl = document.getElementById("userInput");
const railBody = document.getElementById("railBody");

const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const chatController = require("../controllers/chatController");

router.post("/", auth, chatController.chat);

router.post("/resolve", auth, chatController.resolveClarification);

module.exports = router;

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

// ---------- Messages ----------
function addMessage(role, html) {
    const avatarContent = role === "user" 
        ? `<i class="fa-solid fa-user-tie"></i>` 
        : `<i class="fa-solid fa-robot"></i>`;
    const el = document.createElement("div");
    el.className = "msg " + role;
    
    let speakButtonHtml = "";
    if (role !== "user") {
        speakButtonHtml = `<button class="speak-btn" onclick="speakText(this.closest('.bubble').querySelector('.msg-text').innerText, this)"><i class="fa-solid fa-volume-high"></i> Listen</button>`;
    }

    el.innerHTML = `
        <div class="msg-avatar">${avatarContent}</div>
        <div class="bubble">
            <div class="msg-text">${html}</div>
            ${speakButtonHtml}
        </div>`;
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return el;
}

function addTyping() {
    const el = document.createElement("div");
    el.className = "msg ai";
    el.id = "typing";
    el.innerHTML = `
        <div class="msg-avatar"><i class="fa-solid fa-robot"></i></div>
        <div class="bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return el;
}

function removeTyping() {
    const t = document.getElementById("typing");
    if (t) t.remove();
}

// ---------- Send ----------
async function sendMessage(text) {
    const message = (text || inputEl.value).trim();
    if (!message) return;
    inputEl.value = "";
    setSendDisabled(true);

    addMessage("user", esc(message));
    addTyping();

    try {
        const data = await api("/chat", {
            method: "POST",
            body: { message, plan_id: currentPlanId },
        });
        removeTyping();
        addMessage("ai", markdownToHtml(data.reply));

        if (data.planId) {
            currentPlanId = data.planId;
            document.getElementById("chatContext").textContent =
                `Bound to plan #${currentPlanId} — edits apply to this account plan`;
            await loadPlans();
        }
        if (data.clarification) {
            clarPending = { ...data.clarification, planId: data.planId, pendingId: data.clarificationId };
            showClarifyModal(clarPending);
        }
    } catch (err) {
        removeTyping();
        addMessage("ai", "⚠️ " + esc(err.message));
    } finally {
        setSendDisabled(false);
    }
}

function setSendDisabled(disabled) {
    document.getElementById("sendBtn").disabled = disabled;
}

function quickAsk(text) {
    inputEl.value = text;
    sendMessage();
}

// ---------- Clarification modal ----------
function showClarifyModal(clar) {
    document.getElementById("clarifyModalText").textContent = clar.question;
    const opts = clar.optionA && clar.optionB ? [clar.optionA, clar.optionB] : [];
    document.getElementById("clarifyModalOptions").innerHTML = opts.map((o, i) => `
        <button class="option-card" onclick="resolveClarify(${i})">
            <h4>${esc(o.label)} ${String(o.label).toLowerCase().includes("recommended") ? '<span class="rec">RECOMMENDED</span>' : ""}</h4>
            <p>${esc(o.value)}</p>
            <p style="font-size:11.5px; color:var(--blue-2);">${esc(o.source)}</p>
        </button>`).join("");
    document.getElementById("clarifyModal").classList.add("show");
}

function closeClarifyModal() {
    document.getElementById("clarifyModal").classList.remove("show");
}

async function resolveClarify(choiceIndex) {
    if (!clarPending) return;
    const id = clarPending.pendingId;
    const body = id ? { clarification_id: id, choice_index: choiceIndex } : null;
    closeClarifyModal();

    if (body) {
        addTyping();
        try {
            const data = await api("/chat/resolve", { method: "POST", body });
            removeTyping();
            addMessage("ai", `Resolved using <strong>${esc(data.section && data.section.title || "selected source")}</strong>. The ${esc(data.section.section_key.replace(/_/g, " "))} section has been updated.`);
            if (data.planId) {
                currentPlanId = data.planId;
                await loadPlans();
                await loadPlanDetail();
            }
        } catch (err) {
            removeTyping();
            toast(err.message, true);
        }
    }
    clarPending = null;
}

// ---------- Plan rail ----------
async function loadPlans() {
    try {
        const data = await api("/plans");
        plans = data.plans;
        const sel = document.getElementById("railPlanSelect");
        sel.innerHTML = `<option value="">No plan selected</option>` +
            plans.map((p) =>
                `<option value="${p.id}" ${p.id === currentPlanId ? "selected" : ""}>${esc(p.company_name)} (${p.status})</option>`
            ).join("");
        if (currentPlanId) await loadPlanDetail();
    } catch (err) {
        if (err.status === 401) logout();
    }
}

async function bindPlan(id) {
    currentPlanId = id || null;
    document.getElementById("chatContext").textContent = id
        ? `Bound to plan #${id} — edits apply to this account plan`
        : "Conversational company research & account plan synthesis";
    if (id) await loadPlanDetail();
    else renderEmptyRail();
}

async function loadPlanDetail() {
    if (!currentPlanId) return renderEmptyRail();
    try {
        const data = await api("/plans/" + currentPlanId);
        renderRail(data);
    } catch (err) {
        console.error(err);
    }
}

function renderEmptyRail() {
    railBody.innerHTML = `<div class="empty">
        <i class="fa-solid fa-chart-pie"></i>
        <h3>No plan bound yet</h3>
        <p>Send a research prompt and the generated account plan will appear here in real time.</p>
    </div>`;
}

function renderRail(data) {
    const plan = data.plan;
    const sections = data.sections || [];
    const s = (key) => sections.find((x) => x.section_key === key);
    const ov = s("overview");
    const ma = s("market_analysis");
    const cl = s("competitor_landscape");
    const sw = s("swot");

    const pendingClar = (data.clarifications || []).filter((c) => c.status === "pending");

    railBody.innerHTML = `
        <div class="rail-plan">
            <div class="company-logo">${esc(plan.company_name.slice(0, 1).toUpperCase())}</div>
            <h4>${esc(plan.company_name)}</h4>
            <p>${esc(plan.industry || "—")}</p>
            <span class="badge ${plan.status}" style="margin-top:6px;">${plan.status}</span>
            ${plan.can_edit ? '<span class="badge draft" style="margin-left:6px;"><i class="fa-solid fa-pen"></i> Editable</span>' : ""}
        </div>

        ${pendingClar.length ? `
        <div class="alert-banner" style="margin-top:14px;">
            <i class="fa-solid fa-circle-exclamation"></i>
            <div style="font-size:12.5px;">${pendingClar.length} source conflict${pendingClar.length > 1 ? "s" : ""} pending verification.</div>
        </div>` : ""}

        <div class="rail-sections">
            ${ov ? `<div class="synth-panel" style="animation-delay: 0.05s">
                <h3><i class="fa-solid fa-building"></i> Overview</h3>
                <div class="kv"><span>Revenue</span><span>${esc(ov.content.revenue || "-")}</span></div>
                <div class="kv"><span>Employees</span><span>${esc(ov.content.employees || "-")}</span></div>
                <div class="kv"><span>Founded</span><span>${esc(ov.content.founded || "-")}</span></div>
                <div class="kv"><span>HQ</span><span>${esc(ov.content.headquarters || "-")}</span></div>
            </div>` : ""}

            ${ma ? `<div class="synth-panel" style="animation-delay: 0.1s">
                <h3><i class="fa-solid fa-chart-line"></i> Market Analysis</h3>
                <p>${esc(ma.content.tam || "")}</p>
                <ul>${(ma.content.trends || []).slice(0, 3).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
            </div>` : ""}

            ${cl ? `<div class="synth-panel" style="animation-delay: 0.15s">
                <h3><i class="fa-solid fa-users"></i> Competitor Landscape</h3>
                ${(cl.content.competitors || []).slice(0, 2).map((comp) => `
                    <div class="competitor-item">
                        <h5>${esc(comp.name)}</h5>
                        <p>${esc(comp.strength || "")}</p>
                    </div>`).join("") || '<p class="muted">No data</p>'}
            </div>` : ""}

            ${sw ? `<div class="synth-panel" style="animation-delay: 0.2s">
                <h3><i class="fa-solid fa-table-cells"></i> SWOT</h3>
                <div class="swot-grid">
                    <div class="swot-cell s"><h5>S</h5>${(sw.content.strengths || []).slice(0, 2).map((i) => `<li>${esc(i)}</li>`).join("")}</div>
                    <div class="swot-cell w"><h5>W</h5>${(sw.content.weaknesses || []).slice(0, 2).map((i) => `<li>${esc(i)}</li>`).join("")}</div>
                    <div class="swot-cell o"><h5>O</h5>${(sw.content.opportunities || []).slice(0, 2).map((i) => `<li>${esc(i)}</li>`).join("")}</div>
                    <div class="swot-cell t"><h5>T</h5>${(sw.content.threats || []).slice(0, 2).map((i) => `<li>${esc(i)}</li>`).join("")}</div>
                </div>
            </div>` : ""}

            <a class="btn small ghost" href="company.html?id=${plan.id}" style="animation-delay: 0.25s"><i class="fa-solid fa-arrow-right"></i> Open full plan & export</a>
        </div>`;
}

// ---------- Voice input ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let listening = false;

function toggleMic() {
    if (!SR) {
        toast("Voice input isn't supported in this browser (try Chrome).", true);
        return;
    }
    if (listening) {
        recognition.stop();
        return;
    }
    recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
        listening = true;
        document.getElementById("micBtn").classList.add("listening");
        document.getElementById("micBtn").innerHTML = '<i class="fa-solid fa-microphone-lines"></i>';
        document.getElementById("audioWave").classList.add("active");
    };
    recognition.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        inputEl.value = transcript;
        sendMessage();
    };
    recognition.onerror = () => stopListening();
    recognition.onend = stopListening;

    recognition.start();
}

function stopListening() {
    listening = false;
    const btn = document.getElementById("micBtn");
    btn.classList.remove("listening");
    btn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
    document.getElementById("audioWave").classList.remove("active");
}

// ---------- Toast ----------
function toast(msg, error) {
    const wrap = document.getElementById("toastWrap");
    const t = document.createElement("div");
    t.className = "toast" + (error ? " error" : "");
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => t.remove(), 3800);
}

// ---------- Init ----------
async function init() {
    initNav();
    addMessage("ai", "Hello! I'm your research agent. I can generate account plans with market analysis, competitor landscapes, and SWOT — just name a company. If my sources conflict, I'll ask you to verify before finalizing.");
    await loadPlans();

    // Bind Enter key to input
    inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            sendMessage();
        }
    });

    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (q) {
        inputEl.value = q;
        sendMessage();
    }
    setInterval(loadPlanDetail, 8000);
}

init();
