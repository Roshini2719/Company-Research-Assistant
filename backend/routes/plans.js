const express = require("express");
const router = express.Router();
const planController = require("../controllers/planController");
const auth = require("../middleware/auth");

// All routes are protected by auth middleware
router.get("/", auth, planController.getPlans);
router.get("/:id", auth, planController.getPlanById);
router.put("/:id/sections/:key", auth, planController.updateSection);
router.post("/:id/finalize", auth, planController.finalizePlan);
router.delete("/:id", auth, planController.deletePlan);

module.exports = router;