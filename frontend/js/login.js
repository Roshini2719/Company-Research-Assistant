const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.querySelector(".login-btn");
const togglePassword = document.getElementById("togglePassword");
const formError = document.getElementById("formError");

<<<<<<< HEAD
togglePassword.addEventListener("click", () => {
    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        togglePassword.classList.replace("fa-eye", "fa-eye-slash");
    } else {
        passwordInput.type = "password";
        togglePassword.classList.replace("fa-eye-slash", "fa-eye");
    }
});

window.onload = function () {
    if (localStorage.getItem("token")) {
        window.location.href = "dashboard.html";
=======
const form = document.getElementById("loginForm");
const email = document.getElementById("email");
const pass = document.getElementById("password");
const workspace = document.getElementById("workspace");
const toggle = document.getElementById("togglePass");
const btn = document.getElementById("loginBtn");

if (toggle) {
    toggle.addEventListener("click", function () {
        if (pass.type === "password") {
            pass.type = "text";
            toggle.classList.replace("fa-eye", "fa-eye-slash");
        } else {
            pass.type = "password";
            toggle.classList.replace("fa-eye-slash", "fa-eye");
        }
    });
}

form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const emailVal = email.value.trim();
    const passVal = pass.value.trim();
    const wsVal = workspace ? workspace.value : "";

    if (emailVal === "") {
        alert("Please enter your email");
        return;
    }

    if (passVal === "") {
        alert("Please enter your password");
        return;
    }

    if (passVal.length < 6) {
        alert("Password must be at least 6 characters");
        return;
    }

    const checkbox = document.querySelector(".login-check input");
    if (checkbox && checkbox.checked) {
        localStorage.setItem("rememberEmail", emailVal);
    } else {
        localStorage.removeItem("rememberEmail");
    }

    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';
    btn.disabled = true;

    try {
        const data = await api("/auth/login", {
            method: "POST",
            body: { email: emailVal, password: passVal },
        });

        setSession(data.token, data.user);
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("userEmail", emailVal);
        localStorage.setItem("workspace", wsVal);
        window.location.href = "dashboard.html";
    } catch (err) {
        btn.innerHTML = "Sign In";
        btn.disabled = false;
        alert(err.message || "Login failed");
    }
});

// Google login button
document.querySelector(".google-btn").addEventListener("click", function () {
    // Google Identity Services integration
    // To use real Google OAuth, add your Client ID below and load Google GIS script in login.html
    const GOOGLE_CLIENT_ID = ""; // Add your Google OAuth Client ID here

    if (GOOGLE_CLIENT_ID && window.google) {
        // Real Google OAuth flow
        google.accounts.oauth2.initTokenClient({
            client_id: GOOGLE_CLIENT_ID,
            scope: "email profile",
            callback: function (response) {
                if (response.access_token) {
                    // Fetch user info
                    fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
                        headers: { Authorization: "Bearer " + response.access_token }
                    })
                    .then(function (r) { return r.json(); })
                    .then(function (user) {
                        completeGoogleLogin(user.email, user.name);
                    });
                }
            }
        }).requestAccessToken();
    } else {
        // Demo Google login (simulated)
        const btn = document.querySelector(".google-btn");
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Connecting to Google...';
        btn.disabled = true;

        setTimeout(function () {
            // Simulate Google user
            const googleUser = {
                email: "demo.user@gmail.com",
                name: "Demo User"
            };
            completeGoogleLogin(googleUser.email, googleUser.name);
        }, 1500);
>>>>>>> f791159 (Update Company Research Assistant frontend)
    }
};

function showError(message) {
    formError.innerHTML = message;
    formError.style.display = "block";
}

const googleBtn = document.querySelector(".google-btn");

loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    formError.style.display = "none";

    loginButton.disabled = true;
    loginButton.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Signing In...`;

    try {
        const data = await api("/auth/login", {
            method: "POST",
            body: {
                email: emailInput.value.trim(),
                password: passwordInput.value.trim()
            }
        });

        setSession(data.token, data.user);
        loginButton.innerHTML = `<i class="fa-solid fa-check"></i> Connected!`;
        
        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 400);
    } catch (err) {
        showError(err.message);
        loginButton.disabled = false;
        loginButton.innerHTML = "Sign In";
    }
});

googleBtn.addEventListener("click", () => {
    formError.style.display = "none";
    googleBtn.disabled = true;
    googleBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Connecting to Google...';
    const googleEmail = window.prompt("Enter your Google email to continue:", "");
    if (!googleEmail) { resetGoogleBtn(); return; }
    handleGoogleCredential({ credential: null, email: googleEmail, name: googleEmail.split("@")[0] });
});

async function handleGoogleCredential(response) {
    let email = response.email || "";
    let name = response.name || "";
    try {
        const data = await api("/auth/google", { method: "POST", body: { email, full_name: name } });
        setSession(data.token, data.user);
        googleBtn.innerHTML = '<i class="fa-solid fa-check"></i> Connected!';
        setTimeout(() => { window.location.href = "dashboard.html"; }, 400);
    } catch (err) {
        showError(err.message);
        resetGoogleBtn();
    }
}

function resetGoogleBtn() {
    googleBtn.disabled = false;
    googleBtn.innerHTML = '<img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google">Continue with Google';
}
