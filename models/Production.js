const mongoose = require("mongoose");

const STATUSES = ["not-started", "in-progress", "completed"];

const productionSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },
    customer: { type: String, required: true },
    status: { type: String, enum: STATUSES, default: "not-started" },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    startDate: { type: Date },
    endDate: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Production", productionSchema);
module.exports.STATUSES = STATUSES;
