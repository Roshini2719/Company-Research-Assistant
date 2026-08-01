const express = require("express");
const router = express.Router();
const crmController = require("../controllers/crmController");
const auth = require("../middleware/auth");

router.get("/connections", auth, crmController.getCredentials);
router.post("/connections", auth, crmController.saveCredentials);
router.post("/sync", auth, crmController.syncCrm);

module.exports = router;
