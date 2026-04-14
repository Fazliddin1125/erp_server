const AuditEvent = require("../models/AuditEvent");

async function logAudit(req, payload) {
  try {
    await AuditEvent.create({
      actorId: req.user?.id || undefined,
      actorRole: req.user?.role || "",
      ...payload,
    });
  } catch {
    // Audit yozuvi ishlamasa ham biznes amalini yiqitmaymiz.
  }
}

module.exports = { logAudit };
