const Production = require("../models/Production");
const Order = require("../models/Order");
const { AppError } = require("../utils/AppError");
const { parseListQuery } = require("../utils/listQuery");
const { logAudit } = require("../utils/audit");

const ALLOWED_TRANSITIONS = {
  "not-started": ["in-progress"],
  "in-progress": ["completed", "not-started"],
  completed: [],
};

function formatProduction(p) {
  const o = p.orderId && typeof p.orderId === "object" && p.orderId._id ? p.orderId : null;
  const orderIdStr = o?._id ? o._id.toString() : p.orderId?.toString?.() || String(p.orderId);
  const customer = p.customer || o?.customer || "";
  return {
    id: p._id.toString(),
    orderId: orderIdStr,
    customer,
    status: p.status,
    progress: p.progress,
    startDate: p.startDate ? new Date(p.startDate).toISOString().slice(0, 10) : "",
    endDate: p.endDate ? new Date(p.endDate).toISOString().slice(0, 10) : "",
    createdAt: p.createdAt,
  };
}

async function list(req, res, next) {
  try {
    const { page, limit, skip, q } = parseListQuery(req);
    const status = req.query.status ? String(req.query.status) : "";
    const filter = {};
    if (status) filter.status = status;
    if (q) filter.customer = { $regex: q, $options: "i" };
    const [items, total] = await Promise.all([
      Production.find(filter).populate("orderId").sort({ updatedAt: -1 }).skip(skip).limit(limit),
      Production.countDocuments(filter),
    ]);
    const data = items.map((p) => {
      const plain = p.toObject();
      if (plain.orderId && plain.orderId.customer) {
        plain.customer = plain.customer || plain.orderId.customer;
      }
      return formatProduction(plain);
    });
    res.json({ success: true, data, meta: { page, limit, total } });
  } catch (e) {
    next(e);
  }
}

async function getById(req, res, next) {
  try {
    const p = await Production.findById(req.params.id).populate("orderId");
    if (!p) throw new AppError(404, "Topilmadi");
    const plain = p.toObject();
    res.json({ success: true, data: formatProduction(plain) });
  } catch (e) {
    next(e);
  }
}

async function createFromOrder(req, res, next) {
  try {
    const { orderId } = req.body;
    if (!orderId) throw new AppError(400, "orderId kerak");
    const order = await Order.findById(orderId);
    if (!order) throw new AppError(404, "Buyurtma topilmadi");
    let p = await Production.findOne({ orderId: order._id });
    if (!p) {
      p = await Production.create({
        orderId: order._id,
        customer: order.customer,
        status: "not-started",
        progress: 0,
      });
    }
    const populated = await Production.findById(p._id).populate("orderId");
    res.status(201).json({ success: true, data: formatProduction(populated.toObject()) });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const p = await Production.findById(req.params.id);
    if (!p) throw new AppError(404, "Jarayon topilmadi");
    const { status, progress, startDate, endDate } = req.body;

    if (progress !== undefined) p.progress = Math.min(100, Math.max(0, Number(progress)));
    if (startDate !== undefined) p.startDate = startDate ? new Date(startDate) : undefined;
    if (endDate !== undefined) p.endDate = endDate ? new Date(endDate) : undefined;

    const before = formatProduction(p);
    if (status !== undefined) {
      if (status !== p.status && !ALLOWED_TRANSITIONS[p.status]?.includes(status)) {
        throw new AppError(400, `${p.status} holatidan ${status} ga o‘tish mumkin emas`);
      }
      p.status = status;
      const order = await Order.findById(p.orderId);
      if (order) {
        if (status === "in-progress") {
          order.status = "in-progress";
          if (!p.startDate) p.startDate = new Date();
        }
        if (status === "completed") {
          order.status = "completed";
          p.progress = 100;
          p.endDate = new Date();
        }
        if (status === "not-started") {
          p.progress = 0;
        }
        await order.save();
      }
    }

    await p.save();
    const populated = await Production.findById(p._id).populate("orderId");
    const out = formatProduction(populated.toObject());
    await logAudit(req, {
      action: "production.update",
      entity: "production",
      entityId: out.id,
      before,
      after: out,
    });
    res.json({ success: true, data: out });
  } catch (e) {
    next(e);
  }
}

async function startProduction(req, res, next) {
  req.body = { ...req.body, status: "in-progress", progress: req.body.progress ?? 10 };
  return update(req, res, next);
}

async function completeProduction(req, res, next) {
  req.body = { ...req.body, status: "completed", progress: 100 };
  return update(req, res, next);
}

module.exports = {
  list,
  getById,
  createFromOrder,
  update,
  startProduction,
  completeProduction,
  formatProduction,
};
