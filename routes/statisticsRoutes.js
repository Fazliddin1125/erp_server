const express = require("express");
const { summary } = require("../controllers/statisticsController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);
router.get("/summary", summary);

module.exports = router;
