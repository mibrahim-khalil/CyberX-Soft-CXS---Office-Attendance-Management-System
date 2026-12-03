import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import OfficeSettings from '../models/OfficeSettings.js';
import ActivityLog from '../models/ActivityLog.js';

// Helper to get PKT Date string (YYYY-MM-DD)
const getPKTDate = () => {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date());
};

// Helper to get PKT Time string (HH:MM:SS)
const getPKTTime = () => {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(new Date());
};

// Helper: Calculate Exact Duration in Seconds
const calcDurationSeconds = (startStr, endStr) => {
  if (!startStr || !endStr) return 0;
  const [h1 = 0, m1 = 0, s1 = 0] = startStr.split(':').map(Number);
  const [h2 = 0, m2 = 0, s2 = 0] = endStr.split(':').map(Number);
  const totalSecs1 = h1 * 3600 + m1 * 60 + s1;
  const totalSecs2 = h2 * 3600 + m2 * 60 + s2;
  return Math.max(0, totalSecs2 - totalSecs1);
};

// Helper: Extract clean IPv4/IPv6 client address
const getClientIp = (req) => {
  let ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  if (ip.includes(',')) ip = ip.split(',')[0];
  ip = ip.trim();
  if (ip.startsWith('::ffff:')) ip = ip.replace('::ffff:', '');
  return ip;
};

// Helper: Verify IP address against allowed list
const checkIpAllowed = (req, settings) => {
  if (!settings || !settings.enforceOfficeIp) return true;
  const clientIp = getClientIp(req);
  
  // Filter out empty strings to prevent accidental whitelist bypass
  const allowed = (settings.officeIps || [])
    .map(ip => ip.trim())
    .filter(ip => ip.length > 0);

  if (allowed.length === 0) return true;

  return allowed.some(ip => ip === clientIp || clientIp.includes(ip));
};

// GET /api/punch/status
export const getPunchStatus = async (req, res) => {
  try {
    const employeeId = req.user.employeeRef || req.user._id;
    const employee = await Employee.findById(employeeId);

    const todayDate = getPKTDate();
    const settings = (await OfficeSettings.findOne()) || { enforceOfficeIp: false, officeIps: [] };

    const clientIp = getClientIp(req);
    const isAllowedIp = checkIpAllowed(req, settings);

    const attendance = await Attendance.findOne({
      employeeId: employee ? employee._id : req.user._id,
      dateOnly: todayDate
    });

    res.json({
      success: true,
      employee,
      attendance,
      todayDate,
      currentTime: getPKTTime(),
      clientIp,
      isAllowedIp,
      officeSettings: settings
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/punch/history (Past 30 records + stats)
export const getMyHistory = async (req, res) => {
  try {
    const empId = req.user.employeeRef || req.user._id;
    const employee = await Employee.findById(empId);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    const today = new Date();
    const currentMonthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

    const monthlyRecords = await Attendance.find({
      employeeId: employee._id,
      dateOnly: { $regex: `^${currentMonthPrefix}` }
    }).sort({ dateOnly: -1 });

    let presentDays = 0;
    let lateDays = 0;
    let halfDays = 0;
    let leaveDays = 0;
    let totalWorkingHours = 0;
    let totalBreakSeconds = 0;

    monthlyRecords.forEach(rec => {
      if (rec.status === 'Present') presentDays++;
      if (rec.status === 'Late') {
        presentDays++;
        lateDays++;
      }
      if (rec.status === 'Half Day') {
        halfDays++;
        presentDays += 0.5;
      }
      if (rec.status === 'Leave') leaveDays++;

      totalWorkingHours += (rec.workingHours || 0);
      totalBreakSeconds += (rec.totalBreakSeconds || (rec.totalBreakMinutes ? rec.totalBreakMinutes * 60 : 0));
    });

    const recentRecords = await Attendance.find({ employeeId: employee._id }).sort({ dateOnly: -1 }).limit(30);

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
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/punch/calendar?month=YYYY-MM
export const getMonthlyCalendar = async (req, res) => {
  try {
    const empId = req.user.employeeRef || req.user._id;
    const employee = await Employee.findById(empId);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    const monthParam = req.query.month || getPKTDate().substring(0, 7);

    const records = await Attendance.find({
      employeeId: employee._id,
      dateOnly: { $regex: `^${monthParam}` }
    }).sort({ dateOnly: 1 });

    let present = 0;
    let late = 0;
    let halfDay = 0;
    let leave = 0;
    let absent = 0;
    let totalNetHours = 0;

    const recordsMap = {};
    records.forEach(rec => {
      recordsMap[rec.dateOnly] = rec;
      if (rec.status === 'Present') present++;
      else if (rec.status === 'Late') { present++; late++; }
      else if (rec.status === 'Half Day') { halfDay++; present += 0.5; }
      else if (rec.status === 'Leave') leave++;
      else if (rec.status === 'Absent') absent++;

      totalNetHours += (rec.workingHours || 0);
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
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/punch/in
export const punchIn = async (req, res) => {
  try {
    const empId = req.user.employeeRef || req.user._id;
    const employee = await Employee.findById(empId);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    const settings = (await OfficeSettings.findOne()) || {};
    if (!checkIpAllowed(req, settings)) {
      return res.status(403).json({ success: false, message: 'Punch blocked: You must be connected to office WiFi.' });
    }

    const todayDate = getPKTDate();
    const timeNow = getPKTTime();

    let attendance = await Attendance.findOne({ employeeId: employee._id, dateOnly: todayDate });
    if (attendance && attendance.checkIn) {
      return res.status(400).json({ success: false, message: 'You have already punched in for today.' });
    }

    const lateThreshold = settings.lateThresholdTime || '09:30:00';
    const status = timeNow > lateThreshold ? 'Late' : 'Present';

    if (!attendance) {
      attendance = new Attendance({
        employeeId: employee._id,
        date: new Date(),
        dateOnly: todayDate,
        checkIn: timeNow,
        status,
        createdBy: req.user._id
      });
    } else {
      attendance.checkIn = timeNow;
      attendance.status = status;
      attendance.updatedBy = req.user._id;
    }

    await attendance.save();

    try {
      await ActivityLog.create({
        userId: req.user._id,
        action: 'PUNCH_IN',
        affectedRecord: `Attendance/${attendance._id}`,
        description: `${employee.fullName} punched in at ${timeNow} (${status})`
      });
    } catch (_) {}

    res.json({ success: true, message: `Punched in successfully at ${timeNow}`, attendance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/punch/break/start
export const startBreak = async (req, res) => {
  try {
    const empId = req.user.employeeRef || req.user._id;
    const todayDate = getPKTDate();
    const timeNow = getPKTTime();

    const attendance = await Attendance.findOne({ employeeId: empId, dateOnly: todayDate });
    if (!attendance || !attendance.checkIn) {
      return res.status(400).json({ success: false, message: 'You must punch in before taking a break.' });
    }
    if (attendance.checkOut) {
      return res.status(400).json({ success: false, message: 'You have already punched out for today.' });
    }
    if (attendance.isOnBreak) {
      return res.status(400).json({ success: false, message: 'You are already on a break.' });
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
    const empId = req.user.employeeRef || req.user._id;
    const todayDate = getPKTDate();
    const timeNow = getPKTTime();

    const attendance = await Attendance.findOne({ employeeId: empId, dateOnly: todayDate });
    if (!attendance || !attendance.isOnBreak) {
      return res.status(400).json({ success: false, message: 'No active break found to end.' });
    }

    const breakStart = attendance.currentBreakStart;
    const durationSecs = calcDurationSeconds(breakStart, timeNow);
    const durationMinutes = parseFloat((durationSecs / 60).toFixed(2));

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

    const readable = durationSecs < 60 ? `${durationSecs}s` : `${Math.floor(durationSecs / 60)}m ${durationSecs % 60}s`;
    res.json({ success: true, message: `Break ended. Duration: ${readable}`, attendance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/punch/out
export const punchOut = async (req, res) => {
  try {
    const empId = req.user.employeeRef || req.user._id;
    const employee = await Employee.findById(empId);
    const settings = (await OfficeSettings.findOne()) || {};

    if (!checkIpAllowed(req, settings)) {
      return res.status(403).json({ success: false, message: 'Punch blocked: You must be connected to office WiFi.' });
    }

    const todayDate = getPKTDate();
    const timeNow = getPKTTime();

    const attendance = await Attendance.findOne({ employeeId: empId, dateOnly: todayDate });
    if (!attendance || !attendance.checkIn) {
      return res.status(400).json({ success: false, message: 'No punch-in record found for today.' });
    }

    if (attendance.isOnBreak) {
      const breakStart = attendance.currentBreakStart;
      const durationSecs = calcDurationSeconds(breakStart, timeNow);
      attendance.breaks.push({
        startTime: breakStart,
        endTime: timeNow,
        durationSeconds: durationSecs,
        durationMinutes: parseFloat((durationSecs / 60).toFixed(2)),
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

    try {
      await ActivityLog.create({
        userId: req.user._id,
        action: 'PUNCH_OUT',
        affectedRecord: `Attendance/${attendance._id}`,
        description: `${employee?.fullName || 'Employee'} punched out at ${timeNow}. Net hours: ${attendance.workingHours}h`
      });
    } catch (_) {}

    res.json({
      success: true,
      message: `Punched out at ${timeNow}. Total hours: ${attendance.workingHours} hrs`,
      attendance
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};