const mongoose = require("mongoose");

const UNITS = ["dona", "metr", "kg", "litr", "m2"];

const materialSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    unit: { type: String, enum: UNITS, default: "dona" },
    price: { type: Number, required: true, min: 0, default: 0 },
    minQuantity: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Material", materialSchema);
module.exports.UNITS = UNITS;
