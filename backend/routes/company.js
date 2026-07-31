const express = require("express");
const router = express.Router();
const companyController = require("../controllers/companyController");
const auth = require("../middleware/auth");

router.get("/details", auth, companyController.getCompanyDetails);

module.exports = router;
