const Order = require("../models/Order");
const Production = require("../models/Production");
const Material = require("../models/Material");
const Worker = require("../models/Worker");
const { statusFor } = require("./materialController");
const { buildDateRangeFilter } = require("../utils/dateRange");

async function summary(req, res, next) {
  try {
    const orderDateFilter = buildDateRangeFilter(req, "createdAt");
    const productionDateFilter = buildDateRangeFilter(req, "createdAt");

    const ordersTotal = await Order.countDocuments(orderDateFilter);
    const ordersCompleted = await Order.countDocuments({ ...orderDateFilter, status: "completed" });
    const ordersInProgress = await Order.countDocuments({ ...orderDateFilter, status: "in-progress" });
    const ordersPending = await Order.countDocuments({ ...orderDateFilter, status: "pending" });

    const prodTotal = await Production.countDocuments(productionDateFilter);
    const prodCompleted = await Production.countDocuments({ ...productionDateFilter, status: "completed" });
    const prodInProgress = await Production.countDocuments({ ...productionDateFilter, status: "in-progress" });
    const prodPending = await Production.countDocuments({ ...productionDateFilter, status: "not-started" });

    const materials = await Material.find();
    let low = 0;
    let critical = 0;
    let totalQty = 0;
    for (const m of materials) {
      totalQty += m.quantity;
      const s = statusFor(m);
      if (s === "low") low += 1;
      if (s === "critical") critical += 1;
    }

    const workersTotal = await Worker.countDocuments();
    const workersActive = await Worker.countDocuments({ status: "active" });
    const hoursAgg = await Worker.aggregate([{ $group: { _id: null, avg: { $avg: "$hoursWorked" } } }]);
    const avgHours = hoursAgg[0]?.avg ? Math.round(hoursAgg[0].avg) : 0;

    const byDept = await Worker.aggregate([
      { $group: { _id: "$department", count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      data: {
        orders: {
          total: ordersTotal,
          completed: ordersCompleted,
          inProgress: ordersInProgress,
          pending: ordersPending,
        },
        production: {
          total: prodTotal,
          completed: prodCompleted,
          inProgress: prodInProgress,
          pending: prodPending,
        },
        inventory: {
          totalMaterials: materials.length,
          low,
          critical,
          totalQuantity: totalQty,
        },
        workers: {
          total: workersTotal,
          active: workersActive,
          avgHours,
          byDepartment: byDept.map((x) => ({ department: x._id, count: x.count })),
        },
      },
    });
  } catch (e) {
    next(e);
  }
}

module.exports = { summary };
