const Worker = require("../models/Worker");
const { AppError } = require("../utils/AppError");
const { parseListQuery } = require("../utils/listQuery");
const { logAudit } = require("../utils/audit");

function formatWorker(w) {
  const salary = Number((Number(w.hoursWorked || 0) * Number(w.hourlyRate || 0)).toFixed(2));
  return {
    id: w._id.toString(),
    name: w.name,
    position: w.position,
    department: w.department,
    status: w.status,
    assignedOrders: w.assignedOrders,
    hoursWorked: w.hoursWorked,
    hourlyRate: w.hourlyRate || 0,
    salary,
  };
}

async function list(req, res, next) {
  try {
    const { page, limit, skip, q } = parseListQuery(req);
    const department = req.query.department ? String(req.query.department) : "";
    const status = req.query.status ? String(req.query.status) : "";
    const filter = {};
    if (department) filter.department = department;
    if (status) filter.status = status;
    if (q) filter.name = { $regex: q, $options: "i" };
    const [items, total] = await Promise.all([
      Worker.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
      Worker.countDocuments(filter),
    ]);
    res.json({ success: true, data: items.map(formatWorker), meta: { page, limit, total } });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const { name, position, department, status, assignedOrders, hoursWorked, hourlyRate } = req.body;
    if (!name || !position || !department) {
      throw new AppError(400, "name, position, department kerak");
    }
    const w = await Worker.create({
      name,
      position,
      department,
      status: status || "active",
      assignedOrders: Number(assignedOrders) || 0,
      hoursWorked: Number(hoursWorked) || 0,
      hourlyRate: Number(hourlyRate) || 0,
    });
    const out = formatWorker(w);
    await logAudit(req, {
      action: "worker.create",
      entity: "worker",
      entityId: out.id,
      before: null,
      after: out,
    });
    res.status(201).json({ success: true, data: out });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const w = await Worker.findById(req.params.id);
    if (!w) throw new AppError(404, "Xodim topilmadi");
    const before = formatWorker(w);
    const fields = ["name", "position", "department", "status", "assignedOrders", "hoursWorked", "hourlyRate"];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        if (f === "assignedOrders" || f === "hoursWorked" || f === "hourlyRate") w[f] = Number(req.body[f]);
        else w[f] = req.body[f];
      }
    }
    await w.save();
    const out = formatWorker(w);
    await logAudit(req, {
      action: "worker.update",
      entity: "worker",
      entityId: out.id,
      before,
      after: out,
    });
    res.json({ success: true, data: out });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    const w = await Worker.findByIdAndDelete(req.params.id);
    if (!w) throw new AppError(404, "Xodim topilmadi");
    await logAudit(req, {
      action: "worker.delete",
      entity: "worker",
      entityId: w._id.toString(),
      before: formatWorker(w),
      after: null,
    });
    res.json({ success: true, message: "O‘chirildi" });
  } catch (e) {
    next(e);
  }
}

async function payroll(req, res, next) {
  try {
    const workers = await Worker.find().sort({ name: 1 });
    const data = workers.map((w) => formatWorker(w));
    const totalSalary = data.reduce((s, w) => s + (w.salary || 0), 0);
    res.json({ success: true, data, summary: { totalSalary: Number(totalSalary.toFixed(2)) } });
  } catch (e) {
    next(e);
  }
}

module.exports = { list, create, update, remove, payroll, formatWorker };
