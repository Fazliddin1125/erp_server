const express = require("express");
const {
  list,
  getById,
  createFromOrder,
  update,
  startProduction,
  completeProduction,
} = require("../controllers/productionController");
const { requireAuth } = require("../middleware/auth");
const { requireRole } = require("../middleware/permissions");

const router = express.Router();
router.use(requireAuth);

router.get("/", list);
router.get("/:id", getById);
router.post("/", requireRole("admin", "manager"), createFromOrder);
router.patch("/:id", requireRole("admin", "manager"), update);
router.patch("/:id/start", requireRole("admin", "manager"), startProduction);
router.patch("/:id/complete", requireRole("admin", "manager"), completeProduction);

module.exports = router;
