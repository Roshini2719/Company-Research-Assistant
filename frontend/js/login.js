const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.querySelector(".login-btn");
const togglePassword = document.getElementById("togglePassword");
const formError = document.getElementById("formError");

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
