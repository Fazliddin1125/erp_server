require("dotenv").config();
const mongoose = require("mongoose");

function mongoHelpText() {
  return (
    "\n\n--- MongoDB Atlas ulanmadi ---\n" +
    "• cloud.mongodb.com -> Network Access -> IP qo‘shing (0.0.0.0/0).\n" +
    "• Database Access: foydalanuvchi/parol to‘g‘ri ekanini tekshiring.\n" +
    "• MONGODB_URI da parolni URL-kodlangan bo'lishi shart.\n"
  );
}

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error("XATO: .env faylida MONGODB_URI topilmadi!");
    process.exit(1);
  }

  mongoose.set("strictQuery", true);
  
  const opts = { 
    serverSelectionTimeoutMS: 10000 
  };

  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
      
      await mongoose.connect(uri, opts);
      console.log("✅ MongoDB muvaffaqiyatli ulandi");
      return;
    } catch (e) {
      console.error(`❌ Urinish ${attempt}/${maxAttempts} xato:`, e.message);
      
      if (attempt < maxAttempts) {
        const ms = 2000 * attempt;
        console.warn(`${ms}ms dan keyin qayta uriniladi...`);
        await new Promise((r) => setTimeout(r, ms));
      } else {
        console.error(mongoHelpText());
        throw e;
      }
    }
  }
}

module.exports = { connectDB };