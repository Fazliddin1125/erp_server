const mongoose = require("mongoose");

const ROLES = ["admin", "manager", "warehouse", "worker"];

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    fullName: { type: String, default: "" },
    email: { type: String, default: "" },
    role: { type: String, enum: ROLES, default: "manager" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
module.exports.ROLES = ROLES;
