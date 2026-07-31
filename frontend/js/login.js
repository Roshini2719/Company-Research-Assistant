// ================================
// InsightIQ Login JavaScript
// ================================


// Get HTML elements

const loginForm = document.getElementById("loginForm");

const emailInput = document.getElementById("email");

const passwordInput = document.getElementById("password");

const togglePassword = document.getElementById("togglePassword");

const loginButton = document.querySelector(".login-btn");


// ================================
// Show / Hide Password
// ================================

togglePassword.addEventListener("click", function () {

    if (passwordInput.type === "password") {

        passwordInput.type = "text";

        togglePassword.classList.remove("fa-eye");

        togglePassword.classList.add("fa-eye-slash");

    } 
    else {

        passwordInput.type = "password";

        togglePassword.classList.remove("fa-eye-slash");

        togglePassword.classList.add("fa-eye");

    }

});


// ================================
// Load Saved Email
// ================================

window.onload = function () {

    const savedEmail = localStorage.getItem("rememberEmail");


    if(savedEmail){

        emailInput.value = savedEmail;

    }

};


// ================================
// Login Validation
// ================================


loginForm.addEventListener("submit", function(event){

    event.preventDefault();


    const email = emailInput.value.trim();

    const password = passwordInput.value.trim();


    // Empty validation

    if(email === ""){

        alert("Please enter your email address.");

        emailInput.focus();

        return;

    }


    if(password === ""){

        alert("Please enter your password.");

        passwordInput.focus();

        return;

    }



    // Email format validation

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


    if(!emailPattern.test(email)){

        alert("Please enter a valid email address.");

        emailInput.focus();

        return;

    }



    // Password length validation

    if(password.length < 6){

        alert("Password must contain at least 6 characters.");

        passwordInput.focus();

        return;

    }



    // ================================
    // Remember Me
    // ================================


    const rememberCheckbox = document.querySelector(
        ".remember input"
    );


    if(rememberCheckbox.checked){

        localStorage.setItem(
            "rememberEmail",
            email
        );

    }
    else{

        localStorage.removeItem(
            "rememberEmail"
        );

    }



    // ================================
    // Login Loading Effect
    // ================================


    loginButton.innerHTML = 
    `
    <i class="fa-solid fa-spinner fa-spin"></i>
    Logging In...
    `;


    loginButton.disabled = true;



    // ================================
    // Temporary Authentication
    // Replace this with API call later
    // ================================


    setTimeout(function(){


        // Demo login success

        localStorage.setItem(
            "isLoggedIn",
            "true"
        );


        localStorage.setItem(
            "userEmail",
            email
        );


        alert(
            "Login successful! Welcome to InsightIQ."
        );


        // Redirect

        window.location.href =
        "dashboard.html";



    },1500);



});


// ================================
// Google Login Button
// ================================


const googleButton =
document.querySelector(".google-btn");


googleButton.addEventListener("click",function(){


    alert(
        "Google authentication will be integrated soon."
    );


});