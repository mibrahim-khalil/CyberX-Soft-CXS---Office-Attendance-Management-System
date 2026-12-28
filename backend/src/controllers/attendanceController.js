import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import Holiday from '../models/Holiday.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { todayPKT, toUTCDate, monthRange } from '../utils/timezone.js';
import { calcHours } from '../utils/workingHours.js';
import { logAct } from '../utils/logger.js';

const STATUSES = ['Present', 'Absent', 'Late', 'Half Day', 'Leave', 'On Leave', 'Official Duty', 'Holiday'];

/**
 * Universal Working Hours Calculator
 */
export const calculateWorkingHours = (inTime, outTime, breaks = []) => {
  if (!inTime || !outTime) return 0;

  try {
    const parseToMins = (t) => {
      if (!t) return null;
      if (t instanceof Date) return t.getHours() * 60 + t.getMinutes();
      const s = String(t).trim();
      if (!s) return null;

      if (s.includes('T')) {
        const d = new Date(s);
        if (!isNaN(d.getTime())) return d.getHours() * 60 + d.getMinutes();
      }

      const m = s.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
      if (m) {
        let hrs = parseInt(m[1], 10);
        const mins = parseInt(m[2], 10);
        const mod = m[3] ? m[3].toUpperCase() : null;

        if (mod === 'PM' && hrs < 12) hrs += 12;
        if (mod === 'AM' && hrs === 12) hrs = 0;

        return hrs * 60 + mins;
      }
      return null;
    };

    const inM = parseToMins(inTime);
    const outM = parseToMins(outTime);

    if (inM === null || outM === null) {
      if (typeof calcHours === 'function') {
        const h = calcHours(inTime, outTime);
        return isNaN(h) ? 0 : Number(h);
      }
      return 0;
    }

    let diff = outM - inM;
    if (diff < 0) diff += 24 * 60; // Overnight shift

    let breakMins = 0;
    if (Array.isArray(breaks) && breaks.length > 0) {
      for (const b of breaks) {
        if (b.durationMinutes) {
          breakMins += Number(b.durationMinutes);
        } else if (b.start && b.end) {
          const bs = parseToMins(b.start);
          const be = parseToMins(b.end);
          if (bs !== null && be !== null) {
            let bDiff = be - bs;
            if (bDiff < 0) bDiff += 24 * 60;
            breakMins += bDiff;
          }
        }
      }
    }

    const netDiff = Math.max(0, diff - breakMins);
    return Math.round((netDiff / 60) * 100) / 100;
  } catch {
    return 0;
  }
};

// Safe hours calculator wrapper
const safeCalcHours = (inTime, outTime, status = 'Present', breaks = []) => {
  const zeroStatuses = ['Absent', 'Leave', 'On Leave', 'Holiday'];
  if (zeroStatuses.includes(status)) return 0;
  return calculateWorkingHours(inTime, outTime, breaks);
};

// Check if a date string YYYY-MM-DD falls on Saturday or Sunday
export const isWeekend = (dateStr) => {
  if (!dateStr) return false;
  const d = new Date(dateStr + 'T12:00:00Z');
  const day = d.getUTCDay();
  return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
};

// Check if date is a holiday or weekend
export const checkHolidayOrWeekend = async (dateStr) => {
  if (isWeekend(dateStr)) {
    return { isOff: true, reason: 'Weekend (Saturday/Sunday)' };
  }
  const hol = await Holiday.findOne({ dateOnly: dateStr });
  if (hol) {
    return { isOff: true, reason: hol.title };
  }
  return { isOff: false, reason: '' };
};

/**
 * Auto-Absent Engine
 * If 8 hours have passed since standard shift start (09:00 AM PKT -> 05:00 PM / 17:00),
 * mark any unpunched employee on a working day as 'Absent'.
 */
export const runAutoAbsentCheck = async (targetDate = null) => {
  try {
    const today = targetDate || todayPKT();
    const offCheck = await checkHolidayOrWeekend(today);

    // If it's Saturday, Sunday or an official Holiday, DO NOT mark absent
    if (offCheck.isOff) return;

    // Check if current PKT time is 8+ hours after shift start (17:00 onwards) or if checking past date
    const now = new Date();
    const isPastDate = today < todayPKT();
    const isPastCutoffToday = today === todayPKT() && (now.getHours() >= 17 || (now.getHours() === 17 && now.getMinutes() >= 0));

    if (!isPastDate && !isPastCutoffToday) return;

    const activeEmployees = await Employee.find({
      isActive: true,
      status: { $ne: 'Inactive' }
    });

    const existingRecords = await Attendance.find({ dateOnly: today });
    const punchedMap = new Set(existingRecords.map((r) => r.employeeId.toString()));

    const bulkOps = [];
    for (const emp of activeEmployees) {
      const empIdStr = emp._id.toString();
      if (!punchedMap.has(empIdStr)) {
        bulkOps.push({
          updateOne: {
            filter: { employeeId: emp._id, dateOnly: today },
            update: {
              $set: {
                employeeId: emp._id,
                date: toUTCDate(today),
                dateOnly: today,
                checkIn: '',
                checkOut: '',
                status: 'Absent',
                workingHours: 0,
                hours: 0,
                absenceReason: 'Unannounced / No Check-In (8h Limit)',
                remarks: 'Auto-marked Absent after 8 hours shift cutoff'
              }
            },
            upsert: true
          }
        });
      }
    }

    if (bulkOps.length > 0) {
      await Attendance.bulkWrite(bulkOps);
      console.log(`⏱️ Auto-Absent: Processed ${bulkOps.length} absent records for ${today}`);
    }
  } catch (err) {
    console.error('Error running auto-absent check:', err.message);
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

  // Run auto-absent calculation if working day cutoff passed
  await runAutoAbsentCheck(d);

  const offStatus = await checkHolidayOrWeekend(d);

  const records = await Attendance.find({ dateOnly: d }).populate('employeeId').sort({ 'employeeId.fullName': 1 });

  res.json({
    date: d,
    isWeekend: isWeekend(d),
    isHoliday: offStatus.isOff,
    holidayReason: offStatus.reason,
    records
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

  let normalizedStatus = status === 'On Leave' ? 'Leave' : status;
  if (!STATUSES.includes(normalizedStatus)) normalizedStatus = 'Present';

  const emp = await Employee.findById(employeeId);
  if (!emp) return res.status(404).json({ message: 'Employee not found' });

  const isOffDay = ['Absent', 'Leave', 'On Leave', 'Holiday'].includes(normalizedStatus);
  const cleanIn = isOffDay ? '' : checkIn;
  const cleanOut = isOffDay ? '' : checkOut;
  const wh = safeCalcHours(cleanIn, cleanOut, normalizedStatus);

  let rec = await Attendance.findOne({ employeeId, dateOnly: date });
  if (rec) {
    rec.checkIn = cleanIn;
    rec.checkOut = cleanOut;
    rec.status = normalizedStatus;
    rec.absenceReason = absenceReason;
    rec.remarks = remarks;
    rec.workingHours = wh;
    rec.hours = wh;
    rec.updatedBy = req.user?._id;
    await rec.save();

    if (req.user?._id) {
      await logAct(req.user._id, 'ATT_UPDATE', `${emp.employeeId || emp._id}/${date}`, `Updated ${normalizedStatus} (${wh} hrs)`);
    }
    return res.json(await rec.populate('employeeId'));
  }

  rec = await Attendance.create({
    employeeId,
    date: toUTCDate(date),
    dateOnly: date,
    checkIn: cleanIn,
    checkOut: cleanOut,
    status: normalizedStatus,
    absenceReason,
    remarks,
    workingHours: wh,
    hours: wh,
    createdBy: req.user?._id
  });

  if (req.user?._id) {
    await logAct(req.user._id, 'ATT_CREATE', `${emp.employeeId || emp._id}/${date}`, `Marked ${normalizedStatus} (${wh} hrs)`);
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

    const isOffDay = ['Absent', 'Leave', 'On Leave', 'Holiday'].includes(normalizedStatus);
    const cleanIn = isOffDay ? '' : checkIn;
    const cleanOut = isOffDay ? '' : checkOut;
    const wh = safeCalcHours(cleanIn, cleanOut, normalizedStatus);

    const doc = await Attendance.findOneAndUpdate(
      { employeeId, dateOnly: date },
      {
        $set: {
          employeeId,
          date: toUTCDate(date),
          dateOnly: date,
          checkIn: cleanIn,
          checkOut: cleanOut,
          status: normalizedStatus,
          absenceReason,
          remarks,
          workingHours: wh,
          hours: wh,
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

  const isOffDay = ['Absent', 'Leave', 'On Leave', 'Holiday'].includes(rec.status);
  if (isOffDay) {
    rec.checkIn = '';
    rec.checkOut = '';
    rec.workingHours = 0;
    rec.hours = 0;
  } else {
    const wh = safeCalcHours(rec.checkIn, rec.checkOut, rec.status, rec.breaks);
    rec.workingHours = wh;
    rec.hours = wh;
  }

  rec.updatedBy = req.user?._id;
  await rec.save();

  if (req.user?._id) {
    await logAct(req.user._id, 'ATT_UPDATE', `${rec.employeeId?.employeeId}/${rec.dateOnly}`, `Updated to ${rec.status} (${rec.workingHours} hrs)`);
  }
  res.json(rec);
});