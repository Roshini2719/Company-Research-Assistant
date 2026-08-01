const express = require("express");
const router = express.Router();
const signalsController = require("../controllers/signalsController");
const auth = require("../middleware/auth");

router.get("/", auth, signalsController.getSignals);
router.put("/:id/dismiss", auth, signalsController.dismissSignal);
router.post("/:id/promote", auth, signalsController.promoteSignal);

module.exports = router;
