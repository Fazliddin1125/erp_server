const express = require("express");
const authRoutes = require("./authRoutes");
const orderRoutes = require("./orderRoutes");
const materialRoutes = require("./materialRoutes");
const workerRoutes = require("./workerRoutes");
const productionRoutes = require("./productionRoutes");
const dashboardRoutes = require("./dashboardRoutes");
const statisticsRoutes = require("./statisticsRoutes");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/orders", orderRoutes);
router.use("/materials", materialRoutes);
router.use("/workers", workerRoutes);
router.use("/productions", productionRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/statistics", statisticsRoutes);

module.exports = router;
