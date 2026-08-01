// ============================================================
// InsightIQ Pitch Rehearsal Sandbox JS logic
// ============================================================

requireAuth();

const user = getUser();
let state = {
    plans: [],
    selectedPlanId: null,
    activePersona: "CEO",
    activeSessionId: null,
    companyName: "",
    listening: false,
    recognition: null,
    speechSynthesisActive: false
};

// ---------- Load Plans ----------
async function loadPlans() {
    try {
        const data = await api("/plans");
        state.plans = data.plans || [];
        const select = document.getElementById("sandboxPlanSelect");
        if (state.plans.length === 0) {
            select.innerHTML = `<option value="">No plans generated yet. Please generate one first.</option>`;
            return;
        }

        select.innerHTML = state.plans.map(p => 
            `<option value="${p.id}">${esc(p.company_name)} (${p.status})</option>`
        ).join("");
        
        // Handle pre-selection from URL
        const params = new URLSearchParams(window.location.search);
        const urlPlanId = params.get("planId");
        if (urlPlanId) {
            select.value = urlPlanId;
        }
    } catch (err) {
        console.error("Error loading plans:", err);
        toast("Failed to load plans.", true);
    }
}

// ---------- Persona Selection ----------
window.selectPersona = function(persona) {
    state.activePersona = persona;
    document.getElementById("cardCEO").classList.toggle("active", persona === "CEO");
    document.getElementById("cardCFO").classList.toggle("active", persona === "CFO");
};

// ---------- Start Rehearsal ----------
window.startRehearsal = async function() {
    const planSelect = document.getElementById("sandboxPlanSelect");
    const planId = planSelect.value;
    if (!planId) {
        toast("Please select an account plan to practice against.", true);
        return;
    }

    state.selectedPlanId = Number(planId);
    toast("Initializing C-Suite Simulation...");

    try {
        const res = await api("/roleplay/sessions", {
            method: "POST",
            body: {
                plan_id: state.selectedPlanId,
                persona_role: state.activePersona
            }
        });

        if (res.success) {
            state.activeSessionId = res.session_id;
            state.companyName = res.company_name;

            // Load Brief Panel details
            document.getElementById("briefAvatar").innerHTML = state.activePersona === "CEO" 
                ? '<i class="fa-solid fa-user-tie"></i>' 
                : '<i class="fa-solid fa-sack-dollar"></i>';
            document.getElementById("briefName").textContent = res.persona_name;
            document.getElementById("briefTitle").textContent = `${res.persona_role} · ${state.companyName}`;
            document.getElementById("briefBio").textContent = res.bio;

            const prioritiesEl = document.getElementById("briefPriorities");
            prioritiesEl.innerHTML = (res.priorities || []).map(p => `<li>${esc(p)}</li>`).join("");

            // Setup Account Tag on Chat Box
            document.getElementById("sandboxAccountTag").textContent = `Account: ${state.companyName}`;

            // Switch Screen
            document.getElementById("setupStage").style.display = "none";
            document.getElementById("rehearsalStage").style.display = "block";

            // Welcome Message
            const welcomeText = `Hello, I am ${res.persona_name}, the ${res.persona_role} of ${state.companyName}. I have reviewed your account details. Pitch me your value proposition.`;
            addSandboxMessage("assistant", welcomeText, res.persona_name);
            
            // Auto Speak welcome message
            speakPersonaText(welcomeText);
        }
    } catch (err) {
        toast(err.message, true);
    }
};

// ---------- Sandbox Chat Helper ----------
function addSandboxMessage(role, text, senderName) {
    const messagesEl = document.getElementById("sandboxMessages");
    const el = document.createElement("div");
    el.className = "msg " + (role === "user" ? "user" : "ai");

    const avatar = role === "user" 
        ? '<i class="fa-solid fa-user-tie"></i>'
        : (state.activePersona === "CEO" ? '<i class="fa-solid fa-user-tie"></i>' : '<i class="fa-solid fa-sack-dollar"></i>');

    const speakBtn = role === "user" 
        ? "" 
        : `<button class="speak-btn" onclick="speakPersonaText(this.closest('.bubble').querySelector('.msg-text').innerText, this)"><i class="fa-solid fa-volume-high"></i> Listen</button>`;

    el.innerHTML = `
        <div class="msg-avatar">${avatar}</div>
        <div class="bubble">
            <span class="sender-name" style="font-size:10.5px; font-weight:700; color:var(--blue-2); display:block; margin-bottom:4px;">${esc(senderName || (role === 'user' ? 'You' : 'Executive'))}</span>
            <div class="msg-text">${esc(text)}</div>
            ${speakBtn}
        </div>
    `;
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
}

// ---------- Send Rehearsal Message ----------
window.sendSandboxMessage = async function() {
    const inputEl = document.getElementById("sandboxUserInput");
    const text = inputEl.value.trim();
    if (!text) return;

    inputEl.value = "";
    addSandboxMessage("user", text, user.full_name);

    // Typing dots
    const messagesEl = document.getElementById("sandboxMessages");
    const dotsEl = document.createElement("div");
    dotsEl.className = "msg ai";
    dotsEl.id = "sandboxTyping";
    dotsEl.innerHTML = `
        <div class="msg-avatar">${state.activePersona === "CEO" ? '<i class="fa-solid fa-user-tie"></i>' : '<i class="fa-solid fa-sack-dollar"></i>'}</div>
        <div class="bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>
    `;
    messagesEl.appendChild(dotsEl);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    // Disable input
    inputEl.disabled = true;
    document.getElementById("sandboxSendBtn").disabled = true;

    try {
        const res = await api("/roleplay/sessions/chat", {
            method: "POST",
            body: {
                session_id: state.activeSessionId,
                message: text
            }
        });

        dotsEl.remove();
        if (res.success) {
            const sender = state.activePersona === "CEO" ? "Arthur CEO" : "Maya CFO";
            addSandboxMessage("assistant", res.reply, sender);
            speakPersonaText(res.reply);
        }
    } catch (err) {
        dotsEl.remove();
        toast("Communication failed: " + err.message, true);
    } finally {
        inputEl.disabled = false;
        document.getElementById("sandboxSendBtn").disabled = false;
        inputEl.focus();
    }
};

// ---------- End Rehearsal & Analyze ----------
window.endSessionAndEvaluate = async function() {
    if (!confirm("Are you ready to end the sandbox practice and receive executive scoring?")) return;

    toast("Evaluating rehearsal and syncing with CRM...");
    try {
        const res = await api(`/roleplay/sessions/${state.activeSessionId}/evaluate`, {
            method: "POST"
        });

        if (res.success) {
            const evalData = res.evaluation;
            
            // Switch Screen
            document.getElementById("rehearsalStage").style.display = "none";
            document.getElementById("evaluationStage").style.display = "block";

            // Render Score Gauge with animation
            document.getElementById("evaluationScore").textContent = `${evalData.score}%`;
            const fill = document.getElementById("scoreGaugeFill");
            
            // Circumference of R=55 circle is 345.5
            const circ = 345.5;
            const offset = circ - (evalData.score / 100) * circ;
            
            setTimeout(() => {
                fill.style.transition = "stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)";
                fill.style.strokeDashoffset = offset;
                
                // Color mapping
                if (evalData.score >= 75) {
                    fill.style.stroke = "var(--green)";
                } else if (evalData.score >= 50) {
                    fill.style.stroke = "var(--amber)";
                } else {
                    fill.style.stroke = "var(--red)";
                }
            }, 100);

            // Headline
            const headlineEl = document.getElementById("evaluationHeadline");
            if (evalData.score >= 75) headlineEl.innerHTML = `<span style="color:var(--green);">Excellent Pitch!</span>`;
            else if (evalData.score >= 50) headlineEl.innerHTML = `<span style="color:var(--amber);">Valid Attempt</span>`;
            else headlineEl.innerHTML = `<span style="color:var(--red);">Objections Raised</span>`;

            // Strengths, Objections, Recommendations
            const strengthsEl = document.getElementById("evalStrengths");
            strengthsEl.innerHTML = (evalData.strengths || []).map(s => `<li>${esc(s)}</li>`).join("") || "<li>No major strengths highlighted.</li>";

            const objectionsEl = document.getElementById("evalObjections");
            objectionsEl.innerHTML = (evalData.objections || []).map(o => `<li>${esc(o)}</li>`).join("") || "<li>No major objections raised.</li>";

            document.getElementById("evalRecommendations").textContent = evalData.recommendations || "No recommendations generated.";

            // CRM Sync Logs
            const crmLogsEl = document.getElementById("evalCrmLogs");
            crmLogsEl.innerHTML = (evalData.crm_logs || []).map(log => 
                `<div style="display:flex; gap:8px; border-bottom:1px dashed rgba(255,255,255,0.03); padding-bottom:4px;">
                    <span style="color:var(--green);">[OK]</span>
                    <span style="color:var(--text);">${esc(log)}</span>
                 </div>`
            ).join("");
        }
    } catch (err) {
        toast("Evaluation failed: " + err.message, true);
    }
};

// ---------- Reset Sandbox ----------
window.resetSandbox = function() {
    // Reset view variables
    state.activeSessionId = null;
    state.companyName = "";
    
    // Clear elements
    document.getElementById("sandboxMessages").innerHTML = "";
    document.getElementById("evalStrengths").innerHTML = "";
    document.getElementById("evalObjections").innerHTML = "";
    document.getElementById("evalRecommendations").textContent = "";
    document.getElementById("evalCrmLogs").innerHTML = "";
    
    const fill = document.getElementById("scoreGaugeFill");
    fill.style.transition = "none";
    fill.style.strokeDashoffset = "345.5";
    
    // Switch screens
    document.getElementById("evaluationStage").style.display = "none";
    document.getElementById("setupStage").style.display = "block";
};

// ---------- Web Speech API: Speech-to-Text ----------
const SandboxSR = window.SpeechRecognition || window.webkitSpeechRecognition;

window.toggleSandboxMic = function() {
    if (!SandboxSR) {
        toast("Speech recognition is not supported in this browser (please use Chrome).", true);
        return;
    }

    const btn = document.getElementById("sandboxMicBtn");

    if (state.listening) {
        state.recognition.stop();
        return;
    }

    state.recognition = new SandboxSR();
    state.recognition.lang = "en-US";
    state.recognition.interimResults = false;
    state.recognition.maxAlternatives = 1;

    state.recognition.onstart = () => {
        state.listening = true;
        btn.classList.add("listening");
        btn.innerHTML = '<i class="fa-solid fa-microphone-lines"></i>';
        toast("Listening to your pitch...");
    };

    state.recognition.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        document.getElementById("sandboxUserInput").value = transcript;
        sendSandboxMessage();
    };

    state.recognition.onerror = (err) => {
        console.error("Speech Recognition Error:", err);
        stopListening();
    };

    state.recognition.onend = stopListening;
    state.recognition.start();
};

function stopListening() {
    state.listening = false;
    const btn = document.getElementById("sandboxMicBtn");
    if (btn) {
        btn.classList.remove("listening");
        btn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
    }
}

// ---------- Text-to-Speech Helper ----------
let currentUtterance = null;

window.speakPersonaText = function(text, btn) {
    if (!window.speechSynthesis) return;

    if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        if (currentUtterance && currentUtterance.btn) {
            currentUtterance.btn.classList.remove("active");
            currentUtterance.btn.innerHTML = '<i class="fa-solid fa-volume-high"></i> Listen';
        }
        if (currentUtterance && currentUtterance.text === text) {
            currentUtterance = null;
            return;
        }
    }

    // Clean markdown
    const clean = text.replace(/[*#_\-`\[\]()]/g, "").replace(/<[^>]*>/g, "");
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 0.95;

    utterance.onend = () => {
        if (btn) {
            btn.classList.remove("active");
            btn.innerHTML = '<i class="fa-solid fa-volume-high"></i> Listen';
        }
        currentUtterance = null;
    };

    utterance.onerror = () => {
        if (btn) {
            btn.classList.remove("active");
            btn.innerHTML = '<i class="fa-solid fa-volume-high"></i> Listen';
        }
        currentUtterance = null;
    };

    if (btn) {
        btn.classList.add("active");
        btn.innerHTML = '<i class="fa-solid fa-circle-stop"></i> Stop';
    }

    currentUtterance = { text, btn };
    window.speechSynthesis.speak(utterance);
};

// ---------- Toast Helper ----------
function toast(msg, error) {
    const wrap = document.getElementById("toastWrap");
    if (!wrap) return;
    const t = document.createElement("div");
    t.className = "toast" + (error ? " error" : "");
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => t.remove(), 3800);
}

// ---------- Init Nav ----------
function initNav() {
    const name = (user && user.full_name) || "";
    document.getElementById("userName").textContent = name;
    document.getElementById("userAvatar").textContent = (name[0] || "R").toUpperCase();
    const rb = document.getElementById("roleBadge");
    rb.textContent = roleLabel(user && user.role);
    rb.className = "role-badge " + (user && user.role);
    document.getElementById("wsName").textContent = (user && user.workspace_name) || "";
}

// ---------- DOM Load ----------
document.addEventListener("DOMContentLoaded", () => {
    initNav();
    loadPlans();
});
