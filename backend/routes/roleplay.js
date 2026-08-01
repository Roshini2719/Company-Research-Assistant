const express = require("express");
const router = express.Router();
const roleplayController = require("../controllers/roleplayController");
const auth = require("../middleware/auth");

router.post("/sessions", auth, roleplayController.startSession);
router.post("/sessions/chat", auth, roleplayController.chatMessage);
router.post("/sessions/:id/evaluate", auth, roleplayController.evaluateSession);

module.exports = router;
