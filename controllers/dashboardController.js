const Order = require("../models/Order");
const Material = require("../models/Material");
const Worker = require("../models/Worker");
const Production = require("../models/Production");
const { formatOrder } = require("./orderController");
const { statusFor } = require("./materialController");
const { buildDateRangeFilter } = require("../utils/dateRange");

async function summary(req, res, next) {
  try {
    const orderDateFilter = buildDateRangeFilter(req, "createdAt");
    const productionDateFilter = buildDateRangeFilter(req, "createdAt");

    const [ordersCount, materialsCount, workersCount, productionsCount] = await Promise.all([
      Order.countDocuments(orderDateFilter),
      Material.countDocuments(),
      Worker.countDocuments(),
      Production.countDocuments(productionDateFilter),
    ]);

    const orderByStatus = await Order.aggregate([
      ...(Object.keys(orderDateFilter).length ? [{ $match: orderDateFilter }] : []),
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    const statusMap = Object.fromEntries(orderByStatus.map((x) => [x._id, x.count]));

    const prodByStatus = await Production.aggregate([
      ...(Object.keys(productionDateFilter).length ? [{ $match: productionDateFilter }] : []),
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    const prodMap = Object.fromEntries(prodByStatus.map((x) => [x._id, x.count]));

    const materials = await Material.find();
    let lowStock = 0;
    let critical = 0;
    const alerts = [];
    for (const m of materials) {
      const st = statusFor(m);
      if (st === "low") lowStock += 1;
      if (st === "critical") critical += 1;
      if (st !== "normal") {
        alerts.push({
          type: st === "critical" ? "critical" : "low",
          message: `"${m.name}" material zaxirasi ${st === "critical" ? "kritik" : "kam"}`,
        });
      }
    }

    const recentOrders = await Order.find(orderDateFilter).sort({ createdAt: -1 }).limit(8);
    const news = [
      ...recentOrders.slice(0, 2).map((o) => ({
        title: "Yangi buyurtma",
        body: `${o.customer} — ${o.items} ta`,
        badge: "Yangi",
      })),
      ...alerts.slice(0, 1).map((a) => ({
        title: "Material zaxirasi",
        body: a.message,
        badge: "Muhim",
        variant: "destructive",
      })),
    ];

    res.json({
      success: true,
      data: {
        counts: {
          orders: ordersCount,
          production: productionsCount,
          inventoryMaterials: materialsCount,
          workers: workersCount,
          completedOrders: statusMap.completed || 0,
          completedProduction: prodMap.completed || 0,
        },
        orderStatus: {
          pending: statusMap.pending || 0,
          "in-progress": statusMap["in-progress"] || 0,
          completed: statusMap.completed || 0,
          cancelled: statusMap.cancelled || 0,
        },
        productionStatus: {
          "not-started": prodMap["not-started"] || 0,
          "in-progress": prodMap["in-progress"] || 0,
          completed: prodMap.completed || 0,
        },
        inventory: {
          lowStock,
          critical,
        },
        recentOrders: recentOrders.map(formatOrder),
        news,
      },
    });
  } catch (e) {
    next(e);
  }
}

module.exports = { summary };
