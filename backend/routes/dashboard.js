const express = require("express");
const router = express.Router();
const dashboardCollector = require("../controllers/dashboardCollector");
const auth = require("../middleware/auth");

router.get("/stats", auth, dashboardCollector.getDashboardStats);

module.exports = router;
