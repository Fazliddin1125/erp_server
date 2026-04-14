const mongoose = require("mongoose");

const STATUSES = ["pending", "in-progress", "completed", "cancelled"];
const ORDER_UNITS = ["dona", "kg", "litr", "metr", "m2"];

const orderSchema = new mongoose.Schema(
  {
    customer: { type: String, required: true, trim: true },
    productType: { type: String, required: true, trim: true },
    items: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ORDER_UNITS, default: "dona" },
    total: { type: Number, required: true, min: 0 },
    status: { type: String, enum: STATUSES, default: "pending" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
module.exports.STATUSES = STATUSES;
module.exports.ORDER_UNITS = ORDER_UNITS;
