require("../config/db").loadEnv();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { connectDB } = require("../config/db");
const User = require("../models/User");

const ALLOWED_ROLES = ["admin", "manager", "warehouse", "worker"];

function getArg(name, fallback = "") {
  const direct = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (direct) return direct.slice(name.length + 3).trim();
  const idx = process.argv.indexOf(`--${name}`);
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1].trim();
  return process.env[`CREATE_USER_${name.toUpperCase()}`] || fallback;
}

async function run() {
  const username = getArg("username");
  const password = getArg("password");
  const fullName = getArg("fullName", "");
  const email = getArg("email", "");
  const role = getArg("role", "manager");

  if (!username || !password) {
    throw new Error(
      "username va password majburiy. Misol: npm run create-user -- --username=ali --password=123456 --role=manager"
    );
  }
  if (!ALLOWED_ROLES.includes(role)) {
    throw new Error(`role noto‘g‘ri. Ruxsat: ${ALLOWED_ROLES.join(", ")}`);
  }

  await connectDB();
  const existing = await User.findOne({ username });
  if (existing) {
    throw new Error(`Bu username allaqachon mavjud: ${username}`);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    username,
    passwordHash,
    fullName,
    email,
    role,
  });

  console.log("Foydalanuvchi yaratildi:");
  console.log({
    id: user._id.toString(),
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  });
  await mongoose.disconnect();
}

run().catch(async (e) => {
  console.error(e.message || e);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
