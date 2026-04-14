function parseListQuery(req, defaultLimit = 20, maxLimit = 100) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number(req.query.limit) || defaultLimit));
  const skip = (page - 1) * limit;
  const q = (req.query.q || "").toString().trim();
  return { page, limit, skip, q };
}

module.exports = { parseListQuery };
