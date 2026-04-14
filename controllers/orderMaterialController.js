const mongoose = require("mongoose");
const Order = require("../models/Order");
const Material = require("../models/Material");
const OrderMaterialUsage = require("../models/OrderMaterialUsage");
const { AppError } = require("../utils/AppError");
const { logAudit } = require("../utils/audit");

function formatUsage(u) {
  const mat = u.materialId && typeof u.materialId === "object" && u.materialId._id ? u.materialId : null;
  return {
    id: u._id.toString(),
    orderId: (u.orderId?._id || u.orderId).toString(),
    materialId: mat?._id ? mat._id.toString() : String(u.materialId),
    materialName: mat?.name || "",
    quantity: u.quantity,
    unit: u.unit,
    unitPrice: u.unitPrice,
    totalCost: u.totalCost,
    note: u.note || "",
    usedAt: u.usedAt,
  };
}

async function listByOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError(404, "Buyurtma topilmadi");
    const rows = await OrderMaterialUsage.find({ orderId: order._id }).populate("materialId").sort({ usedAt: -1 });
    const totalCost = rows.reduce((s, r) => s + (Number(r.totalCost) || 0), 0);
    res.json({ success: true, data: rows.map(formatUsage), summary: { totalCost } });
  } catch (e) {
    next(e);
  }
}

async function consume(req, res, next) {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const order = await Order.findById(req.params.id).session(session);
    if (!order) throw new AppError(404, "Buyurtma topilmadi");
    const { materialId, quantity, note } = req.body;
    const qty = Number(quantity);
    if (!materialId || !Number.isFinite(qty) || qty <= 0) {
      throw new AppError(400, "materialId va musbat quantity kerak");
    }
    const material = await Material.findById(materialId).session(session);
    if (!material) throw new AppError(404, "Material topilmadi");
    if (material.quantity < qty) {
      throw new AppError(400, `${material.name} omborda yetarli emas. Mavjud: ${material.quantity} ${material.unit}`);
    }

    const usage = await OrderMaterialUsage.create(
      [
        {
          orderId: order._id,
          materialId: material._id,
          quantity: qty,
          unit: material.unit,
          unitPrice: material.price,
          totalCost: Number((material.price * qty).toFixed(2)),
          note: note || "",
        },
      ],
      { session }
    );

    material.quantity = Number((material.quantity - qty).toFixed(3));
    await material.save({ session });

    await session.commitTransaction();
    const out = usage[0];
    await logAudit(req, {
      action: "order.material.consume",
      entity: "order",
      entityId: order._id.toString(),
      before: null,
      after: {
        materialId: material._id.toString(),
        materialName: material.name,
        consumed: qty,
        unit: material.unit,
      },
    });
    const populated = await OrderMaterialUsage.findById(out._id).populate("materialId");
    res.status(201).json({ success: true, data: formatUsage(populated), inventoryLeft: material.quantity });
  } catch (e) {
    await session.abortTransaction().catch(() => {});
    next(e);
  } finally {
    session.endSession();
  }
}

module.exports = { listByOrder, consume };
