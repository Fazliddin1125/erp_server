const { verifyAccessToken } = require("../utils/jwt");
const { AppError } = require("../utils/AppError");

function requireAuth(req, _res, next) {
  const h = req.headers.authorization;
  const token = h?.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) {
    return next(new AppError(401, "Kirish talab qilinadi"));
  }
  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      username: payload.username,
      role: payload.role,
    };
    next();
  } catch (e) {
    next(new AppError(401, "Access token yaroqsiz"));
  }
}

function optionalAuth(req, _res, next) {
  const h = req.headers.authorization;
  const token = h?.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return next();
  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      username: payload.username,
      role: payload.role,
    };
  } catch {
    /* ignore */
  }
  next();
}

module.exports = { requireAuth, optionalAuth };
