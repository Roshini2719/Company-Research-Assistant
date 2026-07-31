// ============================================================
// InsightIQ Register — creates workspace + user via API
// ============================================================

const registerForm = document.getElementById("registerForm");
const fullName = document.getElementById("fullName");
const email = document.getElementById("email");
const workspaceName = document.getElementById("workspaceName");
const role = document.getElementById("role");
const password = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const registerButton = document.querySelector(".login-btn");
const formError = document.getElementById("formError");

togglePassword.addEventListener("click", function () {
    if (password.type === "password") {
        password.type = "text";
        togglePassword.classList.remove("fa-eye");
        togglePassword.classList.add("fa-eye-slash");
    } else {
        password.type = "password";
        togglePassword.classList.remove("fa-eye-slash");
        togglePassword.classList.add("fa-eye");
    }
});

window.onload = function () {
    if (localStorage.getItem("token")) {
        window.location.href = "dashboard.html";
    }
};

function showError(msg) {
    formError.textContent = msg;
    formError.style.display = "block";
}

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    showError("");

    const name = fullName.value.trim();
    const mail = email.value.trim();
    const ws = workspaceName.value.trim();
    const pw = password.value.trim();

    if (!name || !mail || !ws || !pw) return showError("Please fill in all fields.");
    if (pw.length < 6) return showError("Password must be at least 6 characters.");

    registerButton.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Creating workspace...`;
    registerButton.disabled = true;

    try {
        const data = await api("/auth/register", {
            method: "POST",
            body: { full_name: name, email: mail, password: pw, workspace_name: ws, role: role.value },
        });
        setSession(data.token, data.user);
        registerButton.innerHTML = `<i class="fa-solid fa-check"></i> Account created!`;
        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 400);
    } catch (err) {
        registerButton.innerHTML = `Create Account`;
        registerButton.disabled = false;
        showError(err.message);
    }
});
