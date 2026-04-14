const bcrypt = require("bcryptjs");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const { signAccessToken, signRefreshToken, verifyRefreshToken, hashToken } = require("../utils/jwt");
const { AppError } = require("../utils/AppError");

function toPublicUser(u) {
  return {
    id: u._id.toString(),
    username: u.username,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
  };
}

async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      throw new AppError(400, "username va password kerak");
    }
    const user = await User.findOne({ username: username.trim() });
    if (!user) throw new AppError(401, "Login yoki parol noto‘g‘ri");
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new AppError(401, "Login yoki parol noto‘g‘ri");

    const payload = { sub: user._id.toString(), username: user.username, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken({ sub: user._id.toString(), type: "refresh" });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await RefreshToken.create({
      userId: user._id,
      tokenHash: hashToken(refreshToken),
      expiresAt,
    });

    res.json({
      success: true,
      accessToken,
      refreshToken,
      user: toPublicUser(user),
    });
  } catch (e) {
    next(e);
  }
}

async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new AppError(400, "refreshToken kerak");

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError(401, "Refresh token yaroqsiz");
    }

    const tokenHash = hashToken(refreshToken);
    const doc = await RefreshToken.findOne({ tokenHash });
    if (!doc || doc.expiresAt < new Date()) {
      throw new AppError(401, "Refresh token bekor qilingan yoki muddati tugagan");
    }

    const user = await User.findById(decoded.sub);
    if (!user) throw new AppError(401, "Foydalanuvchi topilmadi");

    await RefreshToken.deleteOne({ _id: doc._id });

    const payload = { sub: user._id.toString(), username: user.username, role: user.role };
    const accessToken = signAccessToken(payload);
    const newRefresh = signRefreshToken({ sub: user._id.toString(), type: "refresh" });
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await RefreshToken.create({
      userId: user._id,
      tokenHash: hashToken(newRefresh),
      expiresAt,
    });

    res.json({
      success: true,
      accessToken,
      refreshToken: newRefresh,
      user: toPublicUser(user),
    });
  } catch (e) {
    next(e);
  }
}

async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await RefreshToken.deleteOne({ tokenHash: hashToken(refreshToken) });
    }
    res.json({ success: true, message: "Chiqildi" });
  } catch (e) {
    next(e);
  }
}

async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select("-passwordHash");
    if (!user) throw new AppError(404, "Foydalanuvchi topilmadi");
    res.json({ success: true, user: toPublicUser(user) });
  } catch (e) {
    next(e);
  }
}

module.exports = { login, refresh, logout, me };
