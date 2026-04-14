const { AppError } = require("../utils/AppError");

function requireRole(...roles) {
  const allowed = roles.flat();
  return (req, _res, next) => {
    if (!req.user) return next(new AppError(401, "Kirish talab qilinadi"));
    if (!allowed.includes(req.user.role)) {
      return next(new AppError(403, "Ushbu amal uchun ruxsat yo‘q"));
    }
    return next();
  };
}

module.exports = { requireRole };
