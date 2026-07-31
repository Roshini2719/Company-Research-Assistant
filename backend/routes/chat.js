const express = require("express");
const router = express.Router();
const chatController = require("../controllers/chatController");
const auth = require("../middleware/auth");

// Protect all chat endpoints with JWT authentication middleware
router.post("/", auth, chatController.chat);
router.post("/resolve", auth, chatController.resolve);

module.exports = router;