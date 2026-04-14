const express = require("express");
const { list, create, update, remove } = require("../controllers/materialController");
const { requireAuth } = require("../middleware/auth");
const { requireRole } = require("../middleware/permissions");

const router = express.Router();
router.use(requireAuth);

router.get("/", list);
router.post("/", requireRole("admin", "manager", "warehouse"), create);
router.patch("/:id", requireRole("admin", "manager", "warehouse"), update);
router.delete("/:id", requireRole("admin", "manager"), remove);

module.exports = router;
