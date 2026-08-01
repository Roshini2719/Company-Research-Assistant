const express = require("express");
const router = express.Router();
const committeeController = require("../controllers/committeeController");
const auth = require("../middleware/auth");

router.get("/", auth, committeeController.getCommittee);
router.post("/", auth, committeeController.addCommitteeMember);
router.put("/:id", auth, committeeController.updateCommitteeMember);
router.delete("/:id", auth, committeeController.deleteCommitteeMember);

module.exports = router;
