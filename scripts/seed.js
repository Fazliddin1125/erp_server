require("../config/db").loadEnv();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { connectDB } = require("../config/db");
const User = require("../models/User");
const Order = require("../models/Order");
const Material = require("../models/Material");
const Worker = require("../models/Worker");
const Production = require("../models/Production");

async function seed() {
  await connectDB();

  const username = process.env.SEED_ADMIN_USER || "admin";
  const password = process.env.SEED_ADMIN_PASSWORD || "admin123";

  let user = await User.findOne({ username });
  if (!user) {
    const passwordHash = await bcrypt.hash(password, 10);
    user = await User.create({
      username,
      passwordHash,
      fullName: "Administrator",
      email: "admin@erp.local",
      role: "admin",
    });
    console.log("Admin yaratildi:", username, "/", password);
  } else {
    console.log("Admin allaqachon bor:", username);
  }

  const orderCount = await Order.countDocuments();
  if (orderCount === 0) {
    const samples = [
      {
        customer: "Texno Plus",
        productType: "Elektron jihozlar",
        items: 50,
        unit: "dona",
        total: 12500000,
        status: "pending",
      },
      {
        customer: "Mega Stroy",
        productType: "Qurilish materiallari",
        items: 35,
        unit: "dona",
        total: 8750000,
        status: "in-progress",
      },
      {
        customer: "Ideal Mebel",
        productType: "Mebel mahsulotlari",
        items: 20,
        unit: "dona",
        total: 5200000,
        status: "completed",
      },
    ];
    for (const o of samples) {
      const order = await Order.create(o);
      await Production.create({
        orderId: order._id,
        customer: order.customer,
        status:
          o.status === "completed"
            ? "completed"
            : o.status === "in-progress"
              ? "in-progress"
              : "not-started",
        progress: o.status === "completed" ? 100 : o.status === "in-progress" ? 45 : 0,
        startDate: o.status !== "pending" ? new Date() : undefined,
        endDate: o.status === "completed" ? new Date() : undefined,
      });
    }
    console.log("Namuna buyurtmalar qo‘shildi");
  }

  if ((await Material.countDocuments()) === 0) {
    await Material.insertMany([
      { name: "Metall profil", category: "Metall", quantity: 120, unit: "dona", price: 85000, minQuantity: 20 },
      { name: "Boltlar (10mm)", category: "Metall", quantity: 2500, unit: "dona", price: 500, minQuantity: 200 },
      { name: "Elektr simlar", category: "Elektr", quantity: 350, unit: "metr", price: 12000, minQuantity: 400 },
      { name: "Plastik qoplamalar", category: "Plastik", quantity: 5, unit: "dona", price: 25000, minQuantity: 50 },
    ]);
    console.log("Namuna materiallar qo‘shildi");
  }

  if ((await Worker.countDocuments()) === 0) {
    await Worker.insertMany([
      {
        name: "Alisher Karimov",
        position: "Ishlab chiqarish boshlig'i",
        department: "Ishlab chiqarish",
        status: "active",
        assignedOrders: 5,
        hoursWorked: 168,
        hourlyRate: 35000,
      },
      {
        name: "Dilshod Rahimov",
        position: "Muhandis",
        department: "Ishlab chiqarish",
        status: "active",
        assignedOrders: 3,
        hoursWorked: 160,
        hourlyRate: 28000,
      },
    ]);
    console.log("Namuna xodimlar qo‘shildi");
  }

  await mongoose.disconnect();
  console.log("Seed tugadi.");
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
