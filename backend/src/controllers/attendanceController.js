import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { todayPKT, toUTCDate, monthRange } from '../utils/timezone.js';
import { calcHours } from '../utils/workingHours.js';
import { logAct } from '../utils/logger.js';

const STATUSES = ['Present', 'Absent', 'Late', 'Half Day', 'Leave', 'On Leave', 'Official Duty', 'Holiday'];

// Safe hours calculator helper
const safeCalcHours = (inTime, outTime) => {
  try {
    if (!inTime || !outTime) return 0;
    const h = calcHours(inTime, outTime);
    return isNaN(h) ? 0 : Number(h);
  } catch {
    return 0;
  }
};

export const list = asyncHandler(async (req, res) => {
  const { date, startDate, endDate, employeeId, status } = req.query;
  const f = {};
  if (date) f.dateOnly = date;
  if (startDate && endDate) f.dateOnly = { $gte: startDate, $lte: endDate };
  if (employeeId) f.employeeId = employeeId;
  if (status) f.status = status;
  res.json(await Attendance.find(f).populate('employeeId').sort({ dateOnly: -1 }));
});

export const daily = asyncHandler(async (req, res) => {
  const d = req.query.date || todayPKT();
  res.json({
    date: d,
    records: await Attendance.find({ dateOnly: d }).populate('employeeId').sort({ 'employeeId.fullName': 1 })
  });
});

export const monthly = asyncHandler(async (req, res) => {
  const y = parseInt(req.query.year) || new Date().getFullYear();
  const m = parseInt(req.query.month) || new Date().getMonth() + 1;
  const { start, end } = monthRange(y, m);
  res.json({
    year: y,
    month: m,
    records: await Attendance.find({ dateOnly: { $gte: start, $lte: end } }).populate('employeeId').sort({ dateOnly: 1 })
  });
});

export const empHistory = asyncHandler(async (req, res) => {
  const f = { employeeId: req.params.id };
  const { startDate, endDate, year, month } = req.query;
  if (startDate && endDate) f.dateOnly = { $gte: startDate, $lte: endDate };
  else if (year && month) {
    const { start, end } = monthRange(parseInt(year), parseInt(month));
    f.dateOnly = { $gte: start, $lte: end };
  }
  res.json(await Attendance.find(f).populate('employeeId').sort({ dateOnly: -1 }));
});

// Single Record Create / Upsert
export const createOne = asyncHandler(async (req, res) => {
  let { employeeId, date, checkIn = '', checkOut = '', status = 'Present', absenceReason = '', remarks = '' } = req.body;

  if (!employeeId || !date) {
    return res.status(400).json({ message: 'employeeId and date are required' });
  }

  // Normalize 'On Leave' -> 'Leave'
  let normalizedStatus = status === 'On Leave' ? 'Leave' : status;
  if (!STATUSES.includes(normalizedStatus)) normalizedStatus = 'Present';

  const emp = await Employee.findById(employeeId);
  if (!emp) return res.status(404).json({ message: 'Employee not found' });

  const wh = safeCalcHours(checkIn, checkOut);

  // 🔥 UPSERT: If record exists for this employee & date, UPDATE IT instead of erroring
  let rec = await Attendance.findOne({ employeeId, dateOnly: date });
  if (rec) {
    rec.checkIn = checkIn;
    rec.checkOut = checkOut;
    rec.status = normalizedStatus;
    rec.absenceReason = absenceReason;
    rec.remarks = remarks;
    rec.workingHours = wh;
    rec.updatedBy = req.user?._id;
    await rec.save();

    if (req.user?._id) {
      await logAct(req.user._id, 'ATT_UPDATE', `${emp.employeeId || emp._id}/${date}`, `Updated ${normalizedStatus}`);
    }
    return res.json(await rec.populate('employeeId'));
  }

  // If not found, create new
  rec = await Attendance.create({
    employeeId,
    date: toUTCDate(date),
    dateOnly: date,
    checkIn,
    checkOut,
    status: normalizedStatus,
    absenceReason,
    remarks,
    workingHours: wh,
    createdBy: req.user?._id
  });

  if (req.user?._id) {
    await logAct(req.user._id, 'ATT_CREATE', `${emp.employeeId || emp._id}/${date}`, `Marked ${normalizedStatus}`);
  }
  res.status(201).json(await rec.populate('employeeId'));
});

// Bulk Attendance Upsert
export const bulk = asyncHandler(async (req, res) => {
  const { date, records } = req.body;
  if (!date || !Array.isArray(records)) {
    return res.status(400).json({ message: 'date and records[] required' });
  }

  const out = [];
  for (const it of records) {
    let { employeeId, checkIn = '', checkOut = '', status = 'Present', absenceReason = '', remarks = '' } = it;
    if (!employeeId) continue;

    let normalizedStatus = status === 'On Leave' ? 'Leave' : status;
    if (!STATUSES.includes(normalizedStatus)) normalizedStatus = 'Present';

    const emp = await Employee.findById(employeeId);
    if (!emp || emp.isActive === false) continue;

    const wh = safeCalcHours(checkIn, checkOut);

    const doc = await Attendance.findOneAndUpdate(
      { employeeId, dateOnly: date },
      {
        $set: {
          employeeId,
          date: toUTCDate(date),
          dateOnly: date,
          checkIn,
          checkOut,
          status: normalizedStatus,
          absenceReason,
          remarks,
          workingHours: wh,
          updatedBy: req.user?._id
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    out.push(doc);
  }

  if (req.user?._id) {
    await logAct(req.user._id, 'ATT_BULK', date, `Bulk saved ${out.length} records`);
  }
  res.json({ success: true, date, count: out.length, records: out });
});

export const updateOne = asyncHandler(async (req, res) => {
  const rec = await Attendance.findById(req.params.id).populate('employeeId');
  if (!rec) return res.status(404).json({ message: 'Not found' });

  let { checkIn, checkOut, status, absenceReason, remarks } = req.body;

  if (status) {
    if (status === 'On Leave') status = 'Leave';
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    rec.status = status;
  }

  if (checkIn !== undefined) rec.checkIn = checkIn;
  if (checkOut !== undefined) rec.checkOut = checkOut;
  if (absenceReason !== undefined) rec.absenceReason = absenceReason;
  if (remarks !== undefined) rec.remarks = remarks;

  rec.workingHours = safeCalcHours(rec.checkIn, rec.checkOut);
  rec.updatedBy = req.user?._id;
  await rec.save();

  if (req.user?._id) {
    await logAct(req.user._id, 'ATT_UPDATE', `${rec.employeeId?.employeeId}/${rec.dateOnly}`, `Updated to ${rec.status}`);
  }
  res.json(rec);
});