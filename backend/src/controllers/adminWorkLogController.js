import AdminWorkLog from '../models/AdminWorkLog.js';
import Employee from '../models/Employee.js';
import User from '../models/User.js';

// Helper to extract staff display names cleanly
const resolveStaff = (doc) => {
  if (!doc) return { name: 'Unknown Staff', code: 'N/A', dept: '' };
  const name = doc.fullName || doc.name || doc.username || 'Staff Member';
  const code = doc.employeeId || doc.empCode || (doc._id ? doc._id.toString().slice(-5) : 'N/A');
  const dept = doc.department || doc.designation || '';
  return { name, code, dept };
};

// GET /api/admin-work-logs/staff
export const getOversightStaffList = async (req, res) => {
  try {
    const [employees, users] = await Promise.all([
      Employee.find({ isActive: { $ne: false } }).sort({ fullName: 1 }).lean(),
      User.find({ role: 'employee', isActive: { $ne: false } }).sort({ name: 1 }).lean()
    ]);

    const staffMap = new Map();

    employees.forEach((emp) => {
      const { name, code, dept } = resolveStaff(emp);
      staffMap.set(emp._id.toString(), {
        _id: emp._id,
        name,
        code,
        department: dept,
        model: 'Employee'
      });
    });

    users.forEach((usr) => {
      const alreadyIncluded = Array.from(staffMap.values()).some(
        (s) => s.code === usr.employeeId || s.name.toLowerCase() === (usr.fullName || usr.name || '').toLowerCase()
      );
      if (!alreadyIncluded) {
        const { name, code, dept } = resolveStaff(usr);
        staffMap.set(usr._id.toString(), {
          _id: usr._id,
          name,
          code,
          department: dept,
          model: 'User'
        });
      }
    });

    res.json({
      success: true,
      count: staffMap.size,
      data: Array.from(staffMap.values())
    });
  } catch (error) {
    console.error('Error fetching oversight staff list:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve staff directory.' });
  }
};

// GET /api/admin-work-logs
export const getAdminWorkLogs = async (req, res) => {
  try {
    const { employeeId, rating, category, startDate, endDate, search } = req.query;
    const filter = {};

    if (employeeId && employeeId !== 'all') {
      filter.employee = employeeId;
    }
    if (rating && rating !== 'all') {
      filter.rating = rating;
    }
    if (category && category !== 'all') {
      filter.category = category;
    }
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }
    if (search) {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { title: searchRegex },
        { workAccomplished: searchRegex },
        { confidentialNotes: searchRegex },
        { employeeNameCache: searchRegex }
      ];
    }

    const logs = await AdminWorkLog.find(filter)
      .populate('loggedBy', 'name fullName username role')
      .sort({ date: -1, createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    console.error('Error fetching admin work logs:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve work oversight logs.' });
  }
};

// POST /api/admin-work-logs
export const createAdminWorkLog = async (req, res) => {
  try {
    const {
      employeeId,
      employeeModel = 'Employee',
      date,
      title,
      workAccomplished,
      category,
      rating,
      hoursSpent,
      deliverableLink,
      confidentialNotes
    } = req.body;

    if (!employeeId || !title || !workAccomplished) {
      return res.status(400).json({
        success: false,
        message: 'Employee, Title, and Work Accomplished details are required.'
      });
    }

    // Cache employee metadata
    let nameCache = 'Staff Member';
    let codeCache = '';
    let deptCache = '';

    if (employeeModel === 'Employee') {
      const emp = await Employee.findById(employeeId).lean();
      if (emp) {
        nameCache = emp.fullName || emp.name;
        codeCache = emp.employeeId || '';
        deptCache = emp.department || emp.designation || '';
      }
    } else {
      const usr = await User.findById(employeeId).lean();
      if (usr) {
        nameCache = usr.fullName || usr.name || usr.username;
        codeCache = usr.username || '';
        deptCache = usr.role || '';
      }
    }

    const log = await AdminWorkLog.create({
      employee: employeeId,
      employeeModel,
      employeeNameCache: nameCache,
      employeeCodeCache: codeCache,
      departmentCache: deptCache,
      date: date ? new Date(date) : new Date(),
      title: title.trim(),
      workAccomplished: workAccomplished.trim(),
      category: category || 'Development',
      rating: rating || 'Good',
      hoursSpent: Number(hoursSpent) || 0,
      deliverableLink: (deliverableLink || '').trim(),
      confidentialNotes: (confidentialNotes || '').trim(),
      loggedBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Work oversight entry logged successfully.',
      data: log
    });
  } catch (error) {
    console.error('Error creating admin work log:', error);
    res.status(500).json({ success: false, message: 'Failed to record work log entry.' });
  }
};

// PUT /api/admin-work-logs/:id
export const updateAdminWorkLog = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    if (updateData.date) {
      updateData.date = new Date(updateData.date);
    }
    if (updateData.hoursSpent !== undefined) {
      updateData.hoursSpent = Number(updateData.hoursSpent) || 0;
    }

    const updated = await AdminWorkLog.findByIdAndUpdate(id, updateData, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }

    res.json({
      success: true,
      message: 'Work log entry updated.',
      data: updated
    });
  } catch (error) {
    console.error('Error updating admin work log:', error);
    res.status(500).json({ success: false, message: 'Failed to update entry.' });
  }
};

// DELETE /api/admin-work-logs/:id
export const deleteAdminWorkLog = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await AdminWorkLog.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }
    res.json({ success: true, message: 'Entry removed successfully.' });
  } catch (error) {
    console.error('Error deleting admin work log:', error);
    res.status(500).json({ success: false, message: 'Failed to delete entry.' });
  }
};

export default {
  getOversightStaffList,
  getAdminWorkLogs,
  createAdminWorkLog,
  updateAdminWorkLog,
  deleteAdminWorkLog
};