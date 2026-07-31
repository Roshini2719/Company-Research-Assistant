// ============================================================
// InsightIQ shared API layer + auth helpers
// ============================================================

const API = "/api";

function api(path, options = {}) {
    const token = localStorage.getItem("token");
    return fetch(API + path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {}),
            ...(options.headers || {}),
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
    }).then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) {
            const err = new Error(data.error || "Request failed");
            err.status = r.status;
            throw err;
        }
        return data;
    });
}

function getToken() {
    return localStorage.getItem("token");
}

function getUser() {
    try {
        return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        return null;
    }
}

function setSession(token, user) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

function requireAuth() {
    if (!getToken()) window.location.href = "login.html";
}

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
}

function roleLabel(role) {
    return { admin: "Admin", manager: "Manager", rep: "Sales Rep" }[role] || role;
}

function esc(s) {
    const div = document.createElement("div");
    div.textContent = s == null ? "" : String(s);
    return div.innerHTML;
}

function markdownToHtml(md) {
    if (!md) return "";
    let s = esc(md);
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/^\s*[-*]\s+(.+)$/gm, "<li>$1</li>");
    s = s.replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>");
    s = s.replace(/\n/g, "<br>");
    return s;
}

function timeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "just now";
    if (m < 60) return m + "m ago";
    const h = Math.floor(m / 60);
    if (h < 24) return h + "h ago";
    const d = Math.floor(h / 24);
    return d + "d ago";
}

// ---------- Sidebar Injector ----------
function injectSidebar() {
    const path = window.location.pathname;
    if (path.includes("login.html") || path.includes("register.html")) {
        return; // No sidebar on auth pages
    }

    const user = getUser();
    if (!user) {
        window.location.href = "login.html";
        return;
    }

    // Prepare active classes
    const isDash = path.includes("dashboard.html");
    const isChat = path.includes("chat.html");
    const isHist = path.includes("history.html") || path.includes("company.html");

    const sidebarHtml = `
        <div class="sidebar" id="appSidebar">
            <div class="sidebar-brand">
                <div class="sidebar-brand-left">
                    <i class="fa-solid fa-brain"></i>
                    <div class="sidebar-brand-text">
                        InsightIQ
                        <small>Research Assistant</small>
                    </div>
                </div>
                <button class="sidebar-toggle-btn" onclick="toggleSidebar()" title="Collapse Sidebar">
                    <i class="fa-solid fa-chevron-left"></i>
                </button>
            </div>
            
            <div class="sidebar-links">
                <a href="dashboard.html" class="sidebar-link ${isDash ? "active" : ""}">
                    <i class="fa-solid fa-chart-pie"></i>
                    <span>Dashboard</span>
                </a>
                <a href="chat.html" class="sidebar-link ${isChat ? "active" : ""}">
                    <i class="fa-solid fa-robot"></i>
                    <span>Research Assistant</span>
                </a>
                <a href="history.html" class="sidebar-link ${isHist ? "active" : ""}">
                    <i class="fa-solid fa-clock-rotate-left"></i>
                    <span>History</span>
                </a>
            </div>

            <div class="sidebar-persona-section">
                <div class="sidebar-section-title">Active Persona</div>
                <div class="persona-button-group">
                    <button class="persona-btn ${user.role === "rep" ? "active rep" : ""}" onclick="switchPersona('rep')">
                        <i class="fa-solid fa-user-tie"></i>
                        <span>Sales Rep</span>
                    </button>
                    <button class="persona-btn ${user.role === "manager" ? "active manager" : ""}" onclick="switchPersona('manager')">
                        <i class="fa-solid fa-users"></i>
                        <span>Sales Manager</span>
                    </button>
                    <button class="persona-btn ${user.role === "executive" ? "active executive" : ""}" onclick="switchPersona('executive')">
                        <i class="fa-solid fa-user-shield"></i>
                        <span>Executive</span>
                    </button>
                </div>
            </div>

            <div class="sidebar-footer">
                <div class="sidebar-user-card">
                    <div class="avatar" id="sidebarAvatar">${(user.full_name[0] || "R").toUpperCase()}</div>
                    <div class="sidebar-user-info">
                        <span class="sidebar-user-name">${esc(user.full_name)}</span>
                        <span class="sidebar-user-role">${roleLabel(user.role)}</span>
                    </div>
                </div>
                <div class="sidebar-footer-actions">
                    <span class="workspace-chip" style="max-width:130px; font-size:11px;" title="${esc(user.workspace_name)}">
                        <i class="fa-solid fa-building"></i> ${esc(user.workspace_name)}
                    </span>
                    <button class="icon-btn" onclick="logout()" title="Sign out" style="width:30px; height:30px; border-radius:8px;">
                        <i class="fa-solid fa-right-from-bracket" style="font-size:12px;"></i>
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.classList.add("sidebar-active");
    document.body.insertAdjacentHTML("afterbegin", sidebarHtml);

    // Apply saved collapsed state
    const collapsed = localStorage.getItem("sidebar_collapsed") === "true";
    if (collapsed) {
        document.getElementById("appSidebar").classList.add("collapsed");
        document.body.classList.add("collapsed-layout");
    }

    // Hide old topnav
    const topnav = document.querySelector(".topnav");
    if (topnav) {
        topnav.style.display = "none";
    }
}

function toggleSidebar() {
    const sidebar = document.getElementById("appSidebar");
    const isCollapsed = sidebar.classList.toggle("collapsed");
    document.body.classList.toggle("collapsed-layout", isCollapsed);
    localStorage.setItem("sidebar_collapsed", isCollapsed ? "true" : "false");
}

function switchPersona(role) {
    const user = getUser();
    if (!user) return;
    user.role = role;
    localStorage.setItem("user", JSON.stringify(user));
    window.location.reload();
}

// ---------- Text-to-Speech Engine ----------
let currentUtterance = null;
function speakText(text, btn) {
    if (!window.speechSynthesis) {
        alert("Text-to-speech is not supported in this browser.");
        return;
    }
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

    // Clean text: strip markdown elements and HTML tags
    const cleanText = text.replace(/[*#_\-`\[\]()]/g, "").replace(/<[^>]*>/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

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
}

// Auto-run sidebar injector on page load
document.addEventListener("DOMContentLoaded", injectSidebar);

