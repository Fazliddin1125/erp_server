const Order = require("../models/Order");
const Production = require("../models/Production");
const { AppError } = require("../utils/AppError");
const { parseListQuery } = require("../utils/listQuery");
const { logAudit } = require("../utils/audit");

const ALLOWED_TRANSITIONS = {
  pending: ["in-progress", "cancelled"],
  "in-progress": ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

function formatOrder(o) {
  return {
    id: o._id.toString(),
    customer: o.customer,
    productType: o.productType,
    items: o.items,
    unit: o.unit || "dona",
    total: o.total,
    status: o.status,
    date: o.createdAt ? o.createdAt.toISOString().slice(0, 10) : "",
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

function parseMoney(v, fieldName) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new AppError(400, `${fieldName} manfiy bo‘lmasligi kerak`);
  return n;
}

async function list(req, res, next) {
  try {
    const { page, limit, skip, q } = parseListQuery(req);
    const status = req.query.status ? String(req.query.status) : "";
    const filter = {};
    if (status) filter.status = status;
    if (q) {
      filter.$or = [
        { customer: { $regex: q, $options: "i" } },
        { productType: { $regex: q, $options: "i" } },
      ];
    }
    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Order.countDocuments(filter),
    ]);
    res.json({ success: true, data: items.map(formatOrder), meta: { page, limit, total } });
  } catch (e) {
    next(e);
  }
}

async function getById(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError(404, "Buyurtma topilmadi");
    res.json({ success: true, data: formatOrder(order) });
  } catch (e) {
    next(e);
  }
}

async function startProduction(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError(404, "Buyurtma topilmadi");
    if (order.status === "completed" || order.status === "cancelled") {
      throw new AppError(400, "Bu buyurtmani ishlab chiqarishga o‘tkazib bo‘lmaydi");
    }

    await Production.findOneAndUpdate(
      { orderId: order._id },
      {
        $setOnInsert: {
          orderId: order._id,
          customer: order.customer,
          status: "not-started",
          progress: 0,
        },
      },
      { upsert: true }
    );

    const p = await Production.findOne({ orderId: order._id });
    if (!p) throw new AppError(500, "Ishlab chiqarish yozuvi yaratilmadi");

    if (!ALLOWED_TRANSITIONS[order.status]?.includes("in-progress")) {
      throw new AppError(400, `${order.status} holatidan in-progress ga o‘tish mumkin emas`);
    }
    const before = formatOrder(order);
    order.status = "in-progress";
    await order.save();

    p.status = "in-progress";
    p.progress = Math.max(Number(p.progress) || 0, 25);
    if (!p.startDate) p.startDate = new Date();
    await p.save();

    const out = formatOrder(order);
    await logAudit(req, {
      action: "order.start-production",
      entity: "order",
      entityId: out.id,
      before,
      after: out,
    });
    res.json({ success: true, data: out });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const { customer, productType, items, unit, total, status } = req.body;
    if (!customer || !productType) throw new AppError(400, "customer va productType kerak");
    const order = await Order.create({
      customer,
      productType,
      items: parseMoney(items ?? 0, "items"),
      unit: unit || "dona",
      total: parseMoney(total ?? 0, "total"),
      status: status || "pending",
    });
    await Production.findOneAndUpdate(
      { orderId: order._id },
      {
        $setOnInsert: {
          orderId: order._id,
          customer: order.customer,
          status: "not-started",
          progress: 0,
        },
      },
      { upsert: true }
    );
    const out = formatOrder(order);
    await logAudit(req, {
      action: "order.create",
      entity: "order",
      entityId: out.id,
      before: null,
      after: out,
    });
    res.status(201).json({ success: true, data: out });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError(404, "Buyurtma topilmadi");
    const { customer, productType, items, unit, total, status } = req.body;
    const before = formatOrder(order);
    if (customer !== undefined) order.customer = customer;
    if (productType !== undefined) order.productType = productType;
    if (items !== undefined) order.items = parseMoney(items, "items");
    if (unit !== undefined) order.unit = unit;
    if (total !== undefined) order.total = parseMoney(total, "total");
    if (status !== undefined) {
      if (status !== order.status && !ALLOWED_TRANSITIONS[order.status]?.includes(status)) {
        throw new AppError(400, `${order.status} holatidan ${status} ga o‘tish mumkin emas`);
      }
      order.status = status;
    }
    await order.save();
    const out = formatOrder(order);
    await logAudit(req, {
      action: "order.update",
      entity: "order",
      entityId: out.id,
      before,
      after: out,
    });
    res.json({ success: true, data: out });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) throw new AppError(404, "Buyurtma topilmadi");
    await Production.deleteMany({ orderId: order._id });
    await logAudit(req, {
      action: "order.delete",
      entity: "order",
      entityId: order._id.toString(),
      before: formatOrder(order),
      after: null,
    });
    res.json({ success: true, message: "O‘chirildi" });
  } catch (e) {
    next(e);
  }
}

module.exports = { list, getById, create, update, remove, startProduction, formatOrder };
