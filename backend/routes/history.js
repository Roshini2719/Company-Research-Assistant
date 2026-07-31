const express = require("express");
const router = express.Router();
const historyController = require("../controllers/historyController");
const auth = require("../middleware/auth");

router.get("/search", auth, historyController.getHistory);

module.exports = router;
