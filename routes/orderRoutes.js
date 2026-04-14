const express = require("express");
const { list, getById, create, update, remove, startProduction } = require("../controllers/orderController");
const { listByOrder, consume } = require("../controllers/orderMaterialController");
const { requireAuth } = require("../middleware/auth");
const { requireRole } = require("../middleware/permissions");

const router = express.Router();
router.use(requireAuth);

router.get("/", list);
router.post("/", requireRole("admin", "manager"), create);
router.post("/:id/start-production", requireRole("admin", "manager"), startProduction);
router.get("/:id/material-usage", listByOrder);
router.post("/:id/material-usage", requireRole("admin", "manager", "warehouse"), consume);
router.get("/:id", getById);
router.patch("/:id", requireRole("admin", "manager"), update);
router.delete("/:id", requireRole("admin"), remove);

module.exports = router;
