// ======================================
// InsightIQ Premium Login JavaScript
// ======================================

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const loginButton = document.querySelector(".login-btn");
const rememberCheckbox = document.querySelector(".remember input");
const formError = document.getElementById("formError");

// ==============================
// Show Toast Notification
// ==============================

function showToast(message, success = false) {

    const toast = document.createElement("div");

    toast.className = "toast";

    toast.innerHTML = success
        ? `<i class="fa-solid fa-circle-check"></i> ${message}`
        : `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;

    document.body.appendChild(toast);

    setTimeout(() => {

        toast.classList.add("show");

    }, 100);

    setTimeout(() => {

        toast.classList.remove("show");

        setTimeout(() => toast.remove(), 500);

    }, 3000);

}

// ==============================
// Password Show Hide
// ==============================

togglePassword.addEventListener("click", () => {

    if (passwordInput.type === "password") {

        passwordInput.type = "text";

        togglePassword.classList.replace("fa-eye", "fa-eye-slash");

    } else {

        passwordInput.type = "password";

        togglePassword.classList.replace("fa-eye-slash", "fa-eye");

    }

});

// ==============================
// Remember Email
// ==============================

window.onload = () => {

    const savedEmail = localStorage.getItem("rememberEmail");

    if (savedEmail) {

        emailInput.value = savedEmail;

        rememberCheckbox.checked = true;

    }

};

// ==============================
// Live Email Validation
// ==============================

emailInput.addEventListener("keyup", () => {

    const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (emailInput.value === "") {

        emailInput.style.borderColor = "";

        return;

    }

    if (pattern.test(emailInput.value)) {

        emailInput.style.borderColor = "#00F5FF";

    } else {

        emailInput.style.borderColor = "#ff4d6d";

    }

});

// ==============================
// Password Strength
// ==============================

passwordInput.addEventListener("keyup", () => {

    const value = passwordInput.value;

    if (value.length >= 8) {

        passwordInput.style.borderColor = "#00F5FF";

    } else {

        passwordInput.style.borderColor = "#ff4d6d";

    }

});

// ==============================
// Login Submit
// ==============================

loginForm.addEventListener("submit", function (e) {

    e.preventDefault();

    formError.style.display = "none";

    const email = emailInput.value.trim();

    const password = passwordInput.value.trim();

    if (!email || !password) {

        showToast("Please fill all fields.");

        return;

    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {

        showToast("Invalid email address.");

        return;

    }

    if (password.length < 6) {

        showToast("Password must be at least 6 characters.");

        return;

    }

    if (rememberCheckbox.checked) {

        localStorage.setItem("rememberEmail", email);

    } else {

        localStorage.removeItem("rememberEmail");

    }

    loginButton.disabled = true;

    const messages = [

        "Analyzing credentials...",
        "Connecting to AI Workspace...",
        "Loading Company Intelligence...",
        "Preparing Dashboard..."

    ];

    let index = 0;

    loginButton.innerHTML =
        `<i class="fa-solid fa-spinner fa-spin"></i> ${messages[index]}`;

    const loading = setInterval(() => {

        index++;

        if (index < messages.length) {

            loginButton.innerHTML =
                `<i class="fa-solid fa-spinner fa-spin"></i> ${messages[index]}`;

        }

    }, 700);

    setTimeout(() => {

        clearInterval(loading);

        localStorage.setItem("isLoggedIn", "true");

        localStorage.setItem("userEmail", email);

        showToast("Welcome to InsightIQ!", true);

        loginButton.innerHTML =
            `<i class="fa-solid fa-check"></i> Success`;

        loginButton.style.background =
            "linear-gradient(90deg,#00F5FF,#00FF99)";

        setTimeout(() => {

            window.location.href = "dashboard.html";

        }, 1200);

    }, 2800);

});

// ==============================
// Google Login
// ==============================

document.querySelector(".google-btn").addEventListener("click", () => {

    showToast("Google Login will be available soon.");

});

// ==============================
// Enter Key Support
// ==============================

document.addEventListener("keydown", function (e) {

    if (e.key === "Enter") {

        loginForm.requestSubmit();

    }

});