import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';
import ActivityLog from '../models/ActivityLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { todayPKT } from '../utils/timezone.js';

export const summary = asyncHandler(async (req, res) => {
  const date = req.query.date || todayPKT();

  // Find active employees (supports both isActive boolean and status !== 'Inactive')
  const active = await Employee.find({
    $or: [{ isActive: true }, { status: 'Active' }, { status: { $ne: 'Inactive' } }]
  });
  const total = active.length;

  // Find attendance for the given date (supports dateOnly or date string)
  const recs = await Attendance.find({
    $or: [{ dateOnly: date }, { date: date }]
  }).populate('employeeId');

  const c = (s) => recs.filter((r) => r.status === s).length;
  const present = c('Present');
  const absent = c('Absent');
  const late = c('Late');
  const leave = c('Leave');
  const half = c('Half Day');
  const duty = c('Official Duty');
  const holiday = c('Holiday');
  const marked = recs.length;

  const attPct = total
    ? parseFloat((((present + late + half * 0.5 + duty) / (total - holiday || 1)) * 100).toFixed(1))
    : 0;

  // Safely retrieve activity logs if available
  let recentLogs = [];
  try {
    if (ActivityLog) {
      recentLogs = await ActivityLog.find()
        .populate('userId', 'name username fullName')
        .sort({ timestamp: -1 })
        .limit(10);
    }
  } catch (err) {
    console.warn('ActivityLog fetch skipped:', err.message);
  }

  res.json({
    success: true,
    date,
    totalActive: total,
    present,
    absent,
    late,
    leave,
    halfDay: half,
    officialDuty: duty,
    holiday,
    marked,
    unmarked: Math.max(0, total - marked),
    attendancePct: Math.max(0, Math.min(100, attPct)),
    chart: [
      { name: 'Present', value: present },
      { name: 'Absent', value: absent },
      { name: 'Late', value: late },
      { name: 'Half Day', value: half },
      { name: 'Leave', value: leave },
      { name: 'Official Duty', value: duty },
      { name: 'Holiday', value: holiday }
    ],
    absentList: recs.filter((r) => r.status === 'Absent'),
    lateList: recs.filter((r) => r.status === 'Late'),
    recent: recentLogs
  });
});

export default { summary };