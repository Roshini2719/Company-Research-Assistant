const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

// Register Route
router.post("/register", authController.register);

// Login Route
router.post("/login", authController.login);

// Google OAuth Login
router.post("/google", authController.googleLogin);

module.exports = router;
