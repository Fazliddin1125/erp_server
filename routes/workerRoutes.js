const express = require("express");
const { list, create, update, remove, payroll } = require("../controllers/workerController");
const { requireAuth } = require("../middleware/auth");
const { requireRole } = require("../middleware/permissions");

const router = express.Router();
router.use(requireAuth);

router.get("/", list);
router.get("/payroll", requireRole("admin", "manager"), payroll);
router.post("/", requireRole("admin", "manager"), create);
router.patch("/:id", requireRole("admin", "manager"), update);
router.delete("/:id", requireRole("admin"), remove);

module.exports = router;
