import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import OfficeSettings from '../models/OfficeSettings.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';

// Helper: Get PKT Date string (YYYY-MM-DD)
const getPKTDate = () => {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date());
};

// Helper: Get PKT Time string (HH:MM:SS)
const getPKTTime = () => {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(new Date());
};

// Format 12-hour display (e.g., "04:55 PM")
const getPKTTime12 = () => {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(new Date());
};

// Helper: Calculate Exact Duration in Seconds
const calcDurationSeconds = (startStr, endStr) => {
  if (!startStr || !endStr) return 0;
  
  const parseSec = (tStr) => {
    if (!tStr) return 0;
    const isPM = /pm/i.test(tStr);
    const isAM = /am/i.test(tStr);
    const clean = tStr.replace(/am|pm/gi, '').trim();
    let [h = 0, m = 0, s = 0] = clean.split(':').map(Number);
    if (isPM && h < 12) h += 12;
    if (isAM && h === 12) h = 0;
    return h * 3600 + m * 60 + s;
  };

  const s1 = parseSec(startStr);
  const s2 = parseSec(endStr);
  return Math.max(0, s2 - s1);
};

/**
 * SECURE IP EXTRACTION:
 * Relies strictly on Express's validated TCP connection address (req.ip / socket).
 * Completely ignores user-forged client headers.
 */
const getClientIp = (req) => {
  let ip = req.ip || req.socket?.remoteAddress || req.connection?.remoteAddress || '';
  
  if (ip.startsWith('::ffff:')) {
    ip = ip.replace('::ffff:', '');
  }
  if (ip === '::1') {
    ip = '127.0.0.1';
  }
  return ip.trim();
};

// Universal Employee Resolver
const resolveEmployee = async (user) => {
  if (!user) return null;

  const directEmpId =
    typeof user.employeeId === 'object' && user.employeeId?._id
      ? user.employeeId._id
      : user.employeeId;

  if (directEmpId) {
    const emp = await Employee.findById(directEmpId);
    if (emp) return emp;
  }

  if (user.employeeRef) {
    const emp = await Employee.findById(user.employeeRef);
    if (emp) return emp;
  }

  const empByUserId = await Employee.findOne({
    $or: [{ _id: user._id }, { user: user._id }, { userId: user._id }]
  });
  if (empByUserId) return empByUserId;

  if (user.email) {
    const empByEmail = await Employee.findOne({ email: user.email.toLowerCase() });
    if (empByEmail) {
      await User.findByIdAndUpdate(user._id, { employeeId: empByEmail._id });
      return empByEmail;
    }
  }

  if (user.name) {
    const empByName = await Employee.findOne({
      $or: [
        { fullName: new RegExp(`^${user.name}$`, 'i') },
        { name: new RegExp(`^${user.name}$`, 'i') }
      ]
    });
    if (empByName) {
      await User.findByIdAndUpdate(user._id, { employeeId: empByName._id });
      return empByName;
    }
  }

  return null;
};

// Safe Today Attendance Finder (Matches any date representation)
const findTodayAttendance = async (employeeId, todayDate) => {
  const startOfDay = new Date(`${todayDate}T00:00:00.000Z`);
  const endOfDay = new Date(`${todayDate}T23:59:59.999Z`);

  return await Attendance.findOne({
    employeeId,
    $or: [
      { dateOnly: todayDate },
      { date: todayDate },
      { date: { $gte: startOfDay, $lte: endOfDay } }
    ]
  }).sort({ createdAt: -1 });
};

/**
 * SECURE IP VERIFICATION:
 * Strict equality comparison only. Substring injection is prevented.
 */
const checkIpAllowed = (req, settings) => {
  const isEnforced = Boolean(settings?.strictMode || settings?.enforceOfficeIp);
  const clientIp = getClientIp(req);

  if (!settings || !isEnforced) return true;

  const allowed = (settings.officeIps || [])
    .map((ip) => String(ip).replace('::ffff:', '').trim().toLowerCase())
    .filter((ip) => ip.length > 0);

  if (allowed.length === 0) return true;

  const clientNormalized = clientIp.toLowerCase();

  // Strict exact match
  return allowed.some((allowedIp) => {
    if (allowedIp === clientNormalized) return true;
    if (allowedIp === '127.0.0.1' && (clientNormalized === '127.0.0.1' || clientNormalized === 'localhost')) return true;
    return false;
  });
};

// Safe Activity Logger
const safeLogActivity = async (data) => {
  try {
    if (ActivityLog) await ActivityLog.create(data);
  } catch (_) {}
};

// GET /api/punch/status
export const getPunchStatus = async (req, res) => {
  try {
    const employee = await resolveEmployee(req.user);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee profile not linked' });
    }

    const todayDate = getPKTDate();
    const settings = (await OfficeSettings.findOne()) || { strictMode: false, officeIps: [] };

    const clientIp = getClientIp(req);
    const isAllowedIp = checkIpAllowed(req, settings);
    const attendance = await findTodayAttendance(employee._id, todayDate);

    res.json({
      success: true,
      employee,
      attendance: attendance || null,
      todayDate,
      currentTime: getPKTTime(),
      clientIp,
      isAllowedIp,
      officeSettings: settings
    });
  } catch (err) {
    console.error('getPunchStatus error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/punch/history (Past 30 records + stats)
export const getMyHistory = async (req, res) => {
  try {
    const employee = await resolveEmployee(req.user);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee profile not linked' });
    }

    const today = new Date();
    const currentMonthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const startOfMonth = new Date(Date.UTC(today.getFullYear(), today.getMonth(), 1));
    const endOfMonth = new Date(Date.UTC(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999));

    const monthlyRecords = await Attendance.find({
      employeeId: employee._id,
      $or: [
        { dateOnly: { $regex: `^${currentMonthPrefix}` } },
        { date: { $gte: startOfMonth, $lte: endOfMonth } }
      ]
    }).sort({ createdAt: -1 });

    let presentDays = 0;
    let lateDays = 0;
    let halfDays = 0;
    let leaveDays = 0;
    let totalWorkingHours = 0;
    let totalBreakSeconds = 0;

    monthlyRecords.forEach((rec) => {
      if (rec.status === 'Present') presentDays++;
      if (rec.status === 'Late') {
        presentDays++;
        lateDays++;
      }
      if (rec.status === 'Half Day') {
        halfDays++;
        presentDays += 0.5;
      }
      if (rec.status === 'Leave' || rec.status === 'On Leave') leaveDays++;

      totalWorkingHours += rec.workingHours || 0;
      totalBreakSeconds += rec.totalBreakSeconds || (rec.totalBreakMinutes ? rec.totalBreakMinutes * 60 : 0);
    });

    const recentRecords = await Attendance.find({ employeeId: employee._id })
      .sort({ createdAt: -1 })
      .limit(30);

    res.json({
      success: true,
      employee,
      stats: {
        presentDays: Math.round(presentDays * 10) / 10,
        lateDays,
        halfDays,
        leaveDays,
        totalWorkingHours: Math.round(totalWorkingHours * 10) / 10,
        totalBreakSeconds,
        totalBreakMinutes: Math.round(totalBreakSeconds / 60),
        totalMonthRecords: monthlyRecords.length,
        onTimeRate: presentDays > 0 ? Math.round(((presentDays - lateDays) / presentDays) * 100) : 100
      },
      records: recentRecords
    });
  } catch (err) {
    console.error('getMyHistory error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/punch/calendar?month=YYYY-MM
export const getMonthlyCalendar = async (req, res) => {
  try {
    const employee = await resolveEmployee(req.user);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee profile not linked' });
    }

    const monthParam = req.query.month || getPKTDate().substring(0, 7);
    const [yearStr, monthStr] = monthParam.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
    const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    const records = await Attendance.find({
      employeeId: employee._id,
      $or: [
        { dateOnly: { $regex: `^${monthParam}` } },
        { date: { $gte: startOfMonth, $lte: endOfMonth } }
      ]
    }).sort({ createdAt: 1 });

    let present = 0;
    let late = 0;
    let halfDay = 0;
    let leave = 0;
    let absent = 0;
    let totalNetHours = 0;

    const recordsMap = {};
    records.forEach((rec) => {
      let key = rec.dateOnly;
      if (!key && rec.date) {
        key = rec.date instanceof Date ? rec.date.toISOString().split('T')[0] : String(rec.date).substring(0, 10);
      }
      if (!key) return;

      recordsMap[key] = rec;
      if (rec.status === 'Present') present++;
      else if (rec.status === 'Late') {
        present++;
        late++;
      } else if (rec.status === 'Half Day') {
        halfDay++;
        present += 0.5;
      } else if (rec.status === 'Leave' || rec.status === 'On Leave') leave++;
      else if (rec.status === 'Absent') absent++;

      totalNetHours += rec.workingHours || 0;
    });

    res.json({
      success: true,
      month: monthParam,
      stats: {
        presentDays: Math.round(present * 10) / 10,
        lateDays: late,
        halfDays: halfDay,
        leaves: leave,
        absentDays: absent,
        totalWorkingHours: Math.round(totalNetHours * 10) / 10
      },
      recordsMap
    });
  } catch (err) {
    console.error('getMonthlyCalendar error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/punch/in
export const punchIn = async (req, res) => {
  try {
    const employee = await resolveEmployee(req.user);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee profile not linked' });
    }

    const settings = (await OfficeSettings.findOne()) || {};
    if (!checkIpAllowed(req, settings)) {
      const clientIp = getClientIp(req);
      return res.status(403).json({
        success: false,
        message: `Punch blocked: You must be connected to office WiFi. (Detected IP: ${clientIp})`
      });
    }

    const todayDate = getPKTDate();
    const timeNow = getPKTTime12();
    let attendance = await findTodayAttendance(employee._id, todayDate);

    if (attendance && attendance.checkIn) {
      return res.json({
        success: true,
        message: `Already checked in at ${attendance.checkIn}`,
        attendance
      });
    }

    // Dynamic Late Threshold Calculation
    const lateThresholdStr = settings.lateThreshold || settings.lateThresholdTime || '09:30';
    let status = 'Present';

    // Parse seconds to compare arrival against late threshold
    const timeNowSec = calcDurationSeconds('00:00:00', timeNow);
    const thresholdSec = calcDurationSeconds('00:00:00', lateThresholdStr);
    if (thresholdSec > 0 && timeNowSec > thresholdSec) {
      status = 'Late';
    }

    if (!attendance) {
      attendance = new Attendance({
        employeeId: employee._id,
        date: new Date(),
        dateOnly: todayDate,
        checkIn: timeNow,
        status,
        breaks: [],
        createdBy: req.user._id
      });
    } else {
      attendance.checkIn = timeNow;
      attendance.status = status;
      attendance.dateOnly = todayDate;
      attendance.updatedBy = req.user._id;
    }

    await attendance.save();

    await safeLogActivity({
      userId: req.user._id,
      action: 'PUNCH_IN',
      affectedRecord: `Attendance/${attendance._id}`,
      description: `${employee.fullName || employee.name} punched in at ${timeNow} (Status: ${status})`
    });

    res.json({
      success: true,
      message: `Punched in successfully at ${timeNow} (${status})`,
      attendance
    });
  } catch (err) {
    console.error('punchIn error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/punch/break/start
export const startBreak = async (req, res) => {
  try {
    const employee = await resolveEmployee(req.user);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee profile not linked' });
    }

    const todayDate = getPKTDate();
    const timeNow = getPKTTime12();
    const attendance = await findTodayAttendance(employee._id, todayDate);

    if (!attendance || !attendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: 'You must punch in before taking a break.'
      });
    }
    if (attendance.checkOut) {
      return res.status(400).json({
        success: false,
        message: 'You have already punched out for today.'
      });
    }
    if (attendance.isOnBreak) {
      return res.status(400).json({
        success: false,
        message: 'You are already on a break.'
      });
    }

    attendance.isOnBreak = true;
    attendance.currentBreakStart = timeNow;
    await attendance.save();

    res.json({ success: true, message: `Break started at ${timeNow}`, attendance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/punch/break/end
export const endBreak = async (req, res) => {
  try {
    const employee = await resolveEmployee(req.user);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee profile not linked' });
    }

    const todayDate = getPKTDate();
    const timeNow = getPKTTime12();
    const attendance = await findTodayAttendance(employee._id, todayDate);

    if (!attendance || !attendance.isOnBreak) {
      return res.status(400).json({
        success: false,
        message: 'No active break found to end.'
      });
    }

    const breakStart = attendance.currentBreakStart;
    const durationSecs = calcDurationSeconds(breakStart, timeNow);
    const durationMinutes = parseFloat((durationSecs / 60).toFixed(2));

    if (!attendance.breaks) attendance.breaks = [];

    attendance.breaks.push({
      startTime: breakStart,
      endTime: timeNow,
      durationSeconds: durationSecs,
      durationMinutes,
      reason: req.body.reason || 'General Break'
    });

    attendance.totalBreakSeconds = (attendance.totalBreakSeconds || 0) + durationSecs;
    attendance.totalBreakMinutes = parseFloat(((attendance.totalBreakSeconds || 0) / 60).toFixed(2));
    attendance.isOnBreak = false;
    attendance.currentBreakStart = null;

    if (attendance.checkIn && attendance.checkOut) {
      const grossSecs = calcDurationSeconds(attendance.checkIn, attendance.checkOut);
      const netSecs = Math.max(0, grossSecs - (attendance.totalBreakSeconds || 0));
      attendance.grossWorkingHours = parseFloat((grossSecs / 3600).toFixed(2));
      attendance.workingHours = parseFloat((netSecs / 3600).toFixed(2));
    }

    await attendance.save();

    const readable =
      durationSecs < 60
        ? `${durationSecs}s`
        : `${Math.floor(durationSecs / 60)}m ${durationSecs % 60}s`;

    res.json({ success: true, message: `Break ended. Duration: ${readable}`, attendance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/punch/out
export const punchOut = async (req, res) => {
  try {
    const employee = await resolveEmployee(req.user);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee profile not linked' });
    }

    const settings = (await OfficeSettings.findOne()) || {};
    if (!checkIpAllowed(req, settings)) {
      const clientIp = getClientIp(req);
      return res.status(403).json({
        success: false,
        message: `Punch blocked: You must be connected to office WiFi. (Detected IP: ${clientIp})`
      });
    }

    const todayDate = getPKTDate();
    const timeNow = getPKTTime12();
    const attendance = await findTodayAttendance(employee._id, todayDate);

    if (!attendance || !attendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: 'No punch-in record found for today.'
      });
    }

    if (attendance.isOnBreak) {
      const breakStart = attendance.currentBreakStart;
      const durationSecs = calcDurationSeconds(breakStart, timeNow);
      if (!attendance.breaks) attendance.breaks = [];

      attendance.breaks.push({
        startTime: breakStart,
        endTime: timeNow,
        durationSeconds: durationSecs,
        durationMinutes,
        reason: 'Auto-closed on Punch Out'
      });
      attendance.totalBreakSeconds = (attendance.totalBreakSeconds || 0) + durationSecs;
      attendance.totalBreakMinutes = parseFloat(((attendance.totalBreakSeconds || 0) / 60).toFixed(2));
      attendance.isOnBreak = false;
      attendance.currentBreakStart = null;
    }

    attendance.checkOut = timeNow;
    const grossSecs = calcDurationSeconds(attendance.checkIn, timeNow);
    const netSecs = Math.max(0, grossSecs - (attendance.totalBreakSeconds || 0));

    attendance.grossWorkingHours = parseFloat((grossSecs / 3600).toFixed(2));
    attendance.workingHours = parseFloat((netSecs / 3600).toFixed(2));
    attendance.updatedBy = req.user._id;

    await attendance.save();

    await safeLogActivity({
      userId: req.user._id,
      action: 'PUNCH_OUT',
      affectedRecord: `Attendance/${attendance._id}`,
      description: `${employee.fullName || employee.name || 'Employee'} punched out at ${timeNow}. Net hours: ${attendance.workingHours}h`
    });

    res.json({
      success: true,
      message: `Punched out at ${timeNow}. Total hours: ${attendance.workingHours} hrs`,
      attendance
    });
  } catch (err) {
    console.error('punchOut error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

export default {
  getPunchStatus,
  getMyHistory,
  getMonthlyCalendar,
  punchIn,
  startBreak,
  endBreak,
  punchOut
};