import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import OfficeSettings from '../models/OfficeSettings.js';

// Helper to get PKT Date string (YYYY-MM-DD)
const getPKTDate = () => {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date());
};

export const summary = async (req, res) => {
  try {
    const queryDate = req.query.date || getPKTDate();
    const startOfDay = new Date(`${queryDate}T00:00:00.000Z`);
    const endOfDay = new Date(`${queryDate}T23:59:59.999Z`);

    const [employees, todayRecords, settings] = await Promise.all([
      Employee.find({ isActive: { $ne: false } }).sort({ fullName: 1, name: 1 }),
      Attendance.find({
        $or: [
          { dateOnly: queryDate },
          { date: queryDate },
          { date: { $gte: startOfDay, $lte: endOfDay } }
        ]
      }).populate('employeeId', 'fullName name employeeCode employeeId department designation'),
      OfficeSettings.findOne() || { shiftStart: '09:00', lateThreshold: '15' }
    ]);

    const totalActive = employees.length;
    let present = 0;
    let late = 0;
    let halfDay = 0;
    let onLeave = 0;

    todayRecords.forEach((r) => {
      if (r.status === 'Present') present++;
      else if (r.status === 'Late') {
        present++;
        late++;
      } else if (r.status === 'Half Day') {
        halfDay++;
        present += 0.5;
      } else if (r.status === 'Leave' || r.status === 'On Leave') {
        onLeave++;
      }
    });

    const absent = Math.max(0, totalActive - Math.floor(present) - onLeave);
    const attendancePct = totalActive > 0 ? Math.round((present / totalActive) * 100) : 0;

    res.json({
      success: true,
      date: queryDate,
      totalActive,
      present: Math.round(present * 10) / 10,
      absent,
      late,
      halfDay,
      onLeave,
      attendancePct,
      records: todayRecords,
      settings
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve dashboard summary' });
  }
};

export default { summary };