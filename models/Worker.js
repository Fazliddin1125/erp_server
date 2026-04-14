const mongoose = require("mongoose");

const STATUSES = ["active", "on-leave", "inactive"];

const workerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    position: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    status: { type: String, enum: STATUSES, default: "active" },
    assignedOrders: { type: Number, default: 0, min: 0 },
    hoursWorked: { type: Number, default: 0, min: 0 },
    hourlyRate: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Worker", workerSchema);
module.exports.STATUSES = STATUSES;
