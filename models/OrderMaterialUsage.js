const mongoose = require("mongoose");

const orderMaterialUsageSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    materialId: { type: mongoose.Schema.Types.ObjectId, ref: "Material", required: true, index: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    totalCost: { type: Number, required: true, min: 0 },
    note: { type: String, default: "", trim: true },
    usedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("OrderMaterialUsage", orderMaterialUsageSchema);
