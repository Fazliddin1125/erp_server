const { AppError } = require("../utils/AppError");

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      details: err.details ?? null,
    });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Validatsiya xatosi",
      details: err.message,
    });
  }
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Token yaroqsiz yoki muddati tugagan",
      details: null,
    });
  }
  console.error(err);
  return res.status(500).json({
    success: false,
    message: "Server xatosi",
    details: process.env.NODE_ENV === "development" ? err.message : null,
  });
}

module.exports = { errorHandler };
