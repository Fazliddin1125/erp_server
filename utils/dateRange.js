function buildDateRangeFilter(req, field = "createdAt") {
  const from = req.query.from ? new Date(String(req.query.from)) : null;
  const to = req.query.to ? new Date(String(req.query.to)) : null;
  const month = req.query.month ? String(req.query.month) : "";

  let start = from;
  let end = to;

  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split("-").map(Number);
    start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0));
    end = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
  }

  const clause = {};
  if (start && !Number.isNaN(start.valueOf())) clause.$gte = start;
  if (end && !Number.isNaN(end.valueOf())) {
    // "to" sanasini kun oxirigacha qamrab olamiz.
    if (!month) end.setHours(23, 59, 59, 999);
    clause.$lte = end;
  }

  if (!Object.keys(clause).length) return {};
  return { [field]: clause };
}

module.exports = { buildDateRangeFilter };
