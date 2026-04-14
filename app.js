require("dotenv").config(); // .env faylini o'qish uchun (npm install dotenv)
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const routes = require("./routes");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = Number(process.env.PORT) || 4000;

// JWT xavfsizligi uchun default qiymatlar
if (!process.env.JWT_ACCESS_SECRET) {
  process.env.JWT_ACCESS_SECRET = "dev-only-change-me-access";
  process.env.JWT_REFRESH_SECRET = "dev-only-change-me-refresh";
  console.warn("⚠️ JWT_ACCESS_SECRET o‘rnatilmagan — default ishlatilmoqda");
}

// CORS va Middleware
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:3000";
app.use(
  cors({
    origin: clientOrigin.split(",").map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

// Route-lar
app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api", routes);

// Xatolarni boshqarish
app.use(errorHandler);

// --- Mongoose ulanish va Serverni ishga tushirish qismi ---
async function start() {
  const MONGODB_URI = process.env.MONGODB_URI;

  if (!MONGODB_URI) {
    console.error("❌ XATO: .env faylida MONGODB_URI topilmadi!");
    process.exit(1);
  }

  try {
    // MongoDB-ga ulanish
    mongoose.set("strictQuery", true);
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000, // 10 soniya ichida ulanmasa xato beradi
    });
    console.log("✅ MongoDB Atlas-ga muvaffaqiyatli ulandi");

    // Serverni yoqish
    app.listen(PORT, () => {
      console.log(`🚀 ERP API ishga tushdi: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ MongoDB ulanishida xatolik:", err.message);
    
    // Agar IP ruxsat etilmagan bo'lsa yoki DNS xatosi bo'lsa ko'rsatiladi
    console.log(`
      --- Eslatma ---
      1. MongoDB Atlas-da Network Access -> IP (0.0.0.0/0) qo'shilganini tekshiring.
      2. .env faylida parolingiz to'g'ri yozilganini tekshiring.
    `);
    
    process.exit(1);
  }
}

start();

module.exports = app;