const Material = require("../models/Material");
const { AppError } = require("../utils/AppError");
const { parseListQuery } = require("../utils/listQuery");
const { logAudit } = require("../utils/audit");

function statusFor(m) {
  if (m.quantity <= 0) return "critical";
  if (m.quantity < m.minQuantity) return "low";
  return "normal";
}

function formatMaterial(m) {
  return {
    id: m._id.toString(),
    name: m.name,
    category: m.category,
    quantity: m.quantity,
    unit: m.unit,
    price: m.price,
    minQuantity: m.minQuantity ?? 0,
    status: statusFor(m),
  };
}

async function list(req, res, next) {
  try {
    const { page, limit, skip, q } = parseListQuery(req);
    const category = req.query.category ? String(req.query.category) : "";
    const filter = {};
    if (category) filter.category = category;
    if (q) filter.name = { $regex: q, $options: "i" };
    const [items, total] = await Promise.all([
      Material.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
      Material.countDocuments(filter),
    ]);
    res.json({ success: true, data: items.map(formatMaterial), meta: { page, limit, total } });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const { name, category, quantity, unit, price, minQuantity } = req.body;
    if (!name || !category) throw new AppError(400, "name va category kerak");
    const m = await Material.create({
      name,
      category,
      quantity: Number(quantity) || 0,
      unit: unit || "dona",
      price: Number(price) || 0,
      minQuantity: Number(minQuantity) || 0,
    });
    const out = formatMaterial(m);
    await logAudit(req, {
      action: "material.create",
      entity: "material",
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
    const m = await Material.findById(req.params.id);
    if (!m) throw new AppError(404, "Material topilmadi");
    const before = formatMaterial(m);
    const { name, category, quantity, unit, price, minQuantity } = req.body;
    if (name !== undefined) m.name = name;
    if (category !== undefined) m.category = category;
    if (quantity !== undefined) m.quantity = Number(quantity);
    if (unit !== undefined) m.unit = unit;
    if (price !== undefined) m.price = Number(price);
    if (minQuantity !== undefined) m.minQuantity = Number(minQuantity);
    await m.save();
    const out = formatMaterial(m);
    await logAudit(req, {
      action: "material.update",
      entity: "material",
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
    const m = await Material.findByIdAndDelete(req.params.id);
    if (!m) throw new AppError(404, "Material topilmadi");
    await logAudit(req, {
      action: "material.delete",
      entity: "material",
      entityId: m._id.toString(),
      before: formatMaterial(m),
      after: null,
    });
    res.json({ success: true, message: "O‘chirildi" });
  } catch (e) {
    next(e);
  }
}

module.exports = { list, create, update, remove, formatMaterial, statusFor };
