<<<<<<< HEAD
const API = "/api";
=======
// ============================================================
// InsightIQ shared API layer + auth helpers
// ============================================================

const API = (window.__API_BASE__ || "http://localhost:3000/api").replace(/\/$/, "");
>>>>>>> f791159 (Update Company Research Assistant frontend)

async function api(path, options = {}) {
    const token = localStorage.getItem("token");
<<<<<<< HEAD

    console.log("➡️ Request:", API + path);
    console.log("Body:", options.body);

    const response = await fetch(API + path, {
=======
    const url = `${API}${path.startsWith("/") ? path : `/${path}`}`;
    return fetch(url, {
>>>>>>> f791159 (Update Company Research Assistant frontend)
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {}),
            ...(options.headers || {})
        },
        body: options.body ? JSON.stringify(options.body) : undefined
    });

    console.log("⬅️ Status:", response.status);

    const data = await response.json().catch(() => ({}));

    console.log("⬅️ Response:", data);

    if (!response.ok) {
        const err = new Error(data.error || "Request failed");
        err.status = response.status;
        throw err;
    }

    return data;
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
    if (!getToken()) window.location.href = "../index.html";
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


function injectSidebar() {
    const path = window.location.pathname;
    if (path.includes("login.html") || path.includes("register.html")) {
        return; // No sidebar on auth pages
    }

    const user = getUser();
    if (!user) {
        window.location.href = "../index.html";
        return;
    }

    const isDash = path.includes("dashboard.html");
    const isChat = path.includes("chat.html");
    const isHist = path.includes("history.html") || path.includes("company.html");
    const isSandbox = path.includes("pitch_sandbox.html");
    const isPres = path.includes("presentation.html");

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
                <a href="pitch_sandbox.html" class="sidebar-link ${isSandbox ? "active" : ""}">
                    <i class="fa-solid fa-microphone-lines"></i>
                    <span>Pitch Area</span>
                </a>
                <a href="presentation.html" class="sidebar-link ${isPres ? "active" : ""}">
                    <i class="fa-solid fa-file-powerpoint"></i>
                    <span>Pitch Presentation</span>
                </a>
                <a href="history.html" class="sidebar-link ${isHist && !path.includes("company.html") ? "active" : ""}">
                    <i class="fa-solid fa-clock-rotate-left"></i>
                    <span>History</span>
                </a>
                <a href="#" class="sidebar-link" onclick="openConnectionsModal(); return false;">
                    <i class="fa-solid fa-plug"></i>
                    <span>Connections</span>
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

    const collapsed = localStorage.getItem("sidebar_collapsed") === "true";
    if (collapsed) {
        document.getElementById("appSidebar").classList.add("collapsed");
        document.body.classList.add("collapsed-layout");
    }


    const topnav = document.querySelector(".topnav");
    if (topnav) {
        topnav.style.display = "none";
    }

    // Inject global Connections Modal 
    const connModalHtml = `
        <div class="modal-backdrop" id="globalConnModal" style="display:none;">
            <div class="modal" style="max-width:540px; text-align:left;">
                <div class="modal-icon" style="background:rgba(99,102,241,0.1); color:var(--blue-2); margin:0 0 16px;"><i class="fa-solid fa-plug"></i></div>
                <h2 style="font-family:var(--font-title); font-size:20px; color:#fff; margin-bottom:6px;">Integrations & OAuth Settings</h2>
                <p class="muted" style="font-size:13px; margin-bottom:20px;">Configure third-party service connections for CRM write-back and visual Power BI Embedded reporting.</p>
                
                <div style="display:flex; flex-direction:column; gap:16px; margin-bottom:24px;">
                    <!-- CRM Section -->
                    <div style="background:rgba(255,255,255,0.015); border:1px solid var(--border); padding:16px; border-radius:12px;">
                        <h4 style="font-size:13.5px; color:#fff; display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                            <span><i class="fa-solid fa-database" style="color:var(--green); margin-right:6px;"></i>CRM Integration</span>
                            <span id="crmStatusBadge" class="badge archived">Disconnected</span>
                        </h4>
                        <div class="field" style="margin-bottom:10px;">
                            <label style="font-size:11.5px; margin-bottom:4px; display:block; color:var(--muted);">CRM Provider</label>
                            <select id="connCrmType" style="width:100%; background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:8px 12px; color:#fff; outline:none; font-size:13px;">
                                <option value="salesforce">Salesforce Connected App</option>
                                <option value="hubspot">HubSpot Private App</option>
                            </select>
                        </div>
                        <div class="field" style="margin-bottom:10px;">
                            <label style="font-size:11.5px; margin-bottom:4px; display:block; color:var(--muted);">Instance / Portal URL</label>
                            <input type="text" id="connCrmUrl" placeholder="https://na102.salesforce.com" style="width:100%; background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:8px 12px; color:#fff; outline:none; font-size:13px;">
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                            <div class="field">
                                <label style="font-size:11.5px; margin-bottom:4px; display:block; color:var(--muted);">Client / App ID</label>
                                <input type="text" id="connCrmClientId" placeholder="OAuth client ID" style="width:100%; background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:8px 12px; color:#fff; outline:none; font-size:13px;">
                            </div>
                            <div class="field">
                                <label style="font-size:11.5px; margin-bottom:4px; display:block; color:var(--muted);">Client Secret</label>
                                <input type="password" id="connCrmSecret" placeholder="••••••••••••" style="width:100%; background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:8px 12px; color:#fff; outline:none; font-size:13px;">
                            </div>
                        </div>
                    </div>

                    <!-- Power BI Section -->
                    <div style="background:rgba(255,255,255,0.015); border:1px solid var(--border); padding:16px; border-radius:12px;">
                        <h4 style="font-size:13.5px; color:#fff; display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                            <span><i class="fa-solid fa-chart-simple" style="color:var(--blue-2); margin-right:6px;"></i>Power BI Embedded</span>
                            <span id="pbiStatusBadge" class="badge archived">Disconnected</span>
                        </h4>
                        <div class="field" style="margin-bottom:10px;">
                            <label style="font-size:11.5px; margin-bottom:4px; display:block; color:var(--muted);">Target Workspace ID</label>
                            <input type="text" id="connPbiWorkspace" placeholder="Power BI Workspace UUID" style="width:100%; background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:8px 12px; color:#fff; outline:none; font-size:13px;">
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                            <div class="field">
                                <label style="font-size:11.5px; margin-bottom:4px; display:block; color:var(--muted);">Service Principal ID</label>
                                <input type="text" id="connPbiClientId" placeholder="Application Client ID" style="width:100%; background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:8px 12px; color:#fff; outline:none; font-size:13px;">
                            </div>
                            <div class="field">
                                <label style="font-size:11.5px; margin-bottom:4px; display:block; color:var(--muted);">Service Secret</label>
                                <input type="password" id="connPbiSecret" placeholder="••••••••••••" style="width:100%; background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:8px 12px; color:#fff; outline:none; font-size:13px;">
                            </div>
                        </div>
                    </div>
                </div>

                <div style="display:flex; gap:12px; justify-content:flex-end;">
                    <button class="btn ghost small" onclick="closeConnectionsModal()">Cancel</button>
                    <button class="btn small" onclick="saveConnectionsModal()"><i class="fa-solid fa-floppy-disk"></i> Save & Connect</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML("beforeend", connModalHtml);
}

// Global modal control functions
window.openConnectionsModal = async function() {
    const modal = document.getElementById("globalConnModal");
    if (!modal) return;
    
    modal.style.display = "flex";
    modal.classList.add("show");
    
    try {
        const res = await api("/crm/connections");
        if (res.success && res.connections) {
            const { crm, powerbi } = res.connections;
            
            // CRM Fields
            document.getElementById("connCrmType").value = crm.type;
            document.getElementById("connCrmUrl").value = crm.instance_url;
            document.getElementById("connCrmClientId").value = crm.client_id;
            document.getElementById("connCrmSecret").value = crm.connected ? "••••••••••••" : "";
            
            const crmBadge = document.getElementById("crmStatusBadge");
            crmBadge.textContent = crm.connected ? "Connected" : "Disconnected";
            crmBadge.className = crm.connected ? "badge finalized" : "badge archived";
            
            // Power BI Fields
            document.getElementById("connPbiWorkspace").value = powerbi.workspace_id;
            document.getElementById("connPbiClientId").value = powerbi.client_id;
            document.getElementById("connPbiSecret").value = powerbi.connected ? "••••••••••••" : "";
            
            const pbiBadge = document.getElementById("pbiStatusBadge");
            pbiBadge.textContent = powerbi.connected ? "Connected" : "Disconnected";
            pbiBadge.className = powerbi.connected ? "badge finalized" : "badge archived";
        }
    } catch (err) {
        console.error("Error loading connections:", err);
    }
};

window.closeConnectionsModal = function() {
    const modal = document.getElementById("globalConnModal");
    if (modal) {
        modal.style.display = "none";
        modal.classList.remove("show");
    }
};

window.saveConnectionsModal = async function() {
    const crm_type = document.getElementById("connCrmType").value;
    const crm_instance_url = document.getElementById("connCrmUrl").value.trim();
    const crm_client_id = document.getElementById("connCrmClientId").value.trim();
    const crm_client_secret = document.getElementById("connCrmSecret").value.trim();
    
    const pbi_workspace_id = document.getElementById("connPbiWorkspace").value.trim();
    const pbi_client_id = document.getElementById("connPbiClientId").value.trim();
    const pbi_client_secret = document.getElementById("connPbiSecret").value.trim();

    try {
        const res = await api("/crm/connections", {
            method: "POST",
            body: {
                crm_type,
                crm_instance_url,
                crm_client_id,
                crm_client_secret: crm_client_secret === "••••••••••••" ? null : crm_client_secret,
                pbi_workspace_id,
                pbi_client_id,
                pbi_client_secret: pbi_client_secret === "••••••••••••" ? null : pbi_client_secret
            }
        });
        
        if (res.success) {
            // Trigger toast if defined in the page context, or alert
            if (typeof toast === "function") {
                toast("Connections configured successfully!");
            } else {
                alert("Connections configured successfully!");
            }
            closeConnectionsModal();
            // Reload context if page has refresh
            if (typeof refresh === "function") refresh();
            else if (typeof loadPlan === "function") loadPlan();
        }
    } catch (err) {
        alert("Failed to save credentials: " + err.message);
    }
};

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

