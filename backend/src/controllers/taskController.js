import mongoose from 'mongoose';
import Task from '../models/Task.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';

const extractDisplayName = (entity) => {
  if (!entity) return 'Staff Member';
  if (entity.name && entity.name.trim() && entity.name.toLowerCase() !== 'employee') {
    return entity.name.trim();
  }
  if (entity.fullName && entity.fullName.trim()) {
    return entity.fullName.trim();
  }
  const composed = `${entity.firstName || ''} ${entity.lastName || ''}`.trim();
  if (composed) return composed;
  if (entity.user?.name) return entity.user.name;
  if (entity.user?.fullName) return entity.user.fullName;
  if (entity.userId?.name) return entity.userId.name;
  if (entity.userId?.fullName) return entity.userId.fullName;
  if (entity.email) return entity.email.split('@')[0];
  if (entity.employeeCode) return entity.employeeCode;
  if (entity.employeeId) return entity.employeeId;
  return 'Staff Member';
};

// @desc    Get assignable employees & staff
// @route   GET /api/tasks/assignees
// @access  Private (Admin, Incharge, Manager)
export const getAssignees = async (req, res) => {
  try {
    let assignees = [];

    if (Employee) {
      try {
        const employees = await Employee.find({ status: { $ne: 'inactive' } })
          .populate({ path: 'user', select: 'name fullName email employeeId', strictPopulate: false })
          .populate({ path: 'userId', select: 'name fullName email employeeId', strictPopulate: false })
          .lean();

        if (employees && employees.length > 0) {
          assignees = employees.map((emp) => ({
            _id: emp._id,
            name: extractDisplayName(emp),
            employeeCode: emp.employeeCode || emp.employeeId || '',
            department: emp.department || '',
            designation: emp.designation || '',
            email: emp.email || emp.user?.email || '',
            avatar: emp.avatar || ''
          }));
        }
      } catch (empErr) {
        console.warn('Employee query notice in getAssignees:', empErr.message);
      }
    }

    if (assignees.length === 0) {
      const users = await User.find({ role: { $in: ['employee', 'manager', 'incharge', 'user'] } }).lean();
      assignees = users.map((u) => ({
        _id: u._id,
        name: extractDisplayName(u),
        employeeCode: u.employeeId || '',
        department: u.department || '',
        designation: u.designation || (u.role ? u.role.toUpperCase() : 'Staff'),
        email: u.email || '',
        avatar: u.avatar || ''
      }));
    }

    res.status(200).json({ success: true, data: assignees });
  } catch (err) {
    console.error('getAssignees error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch assignees', error: err.message });
  }
};

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
export const getTasks = async (req, res) => {
  try {
    const { status, priority, employeeId, category, search, type } = req.query;
    let filter = {};

    if (req.user.role === 'employee') {
      const possibleIds = [req.user._id];
      if (req.user.employeeId) possibleIds.push(req.user.employeeId);

      if (Employee) {
        try {
          const emp = await Employee.findOne({
            $or: [
              { userId: req.user._id },
              { user: req.user._id },
              { email: req.user.email },
              { employeeCode: req.user.employeeId }
            ]
          }).select('_id');
          if (emp) possibleIds.push(emp._id);
        } catch (e) {}
      }

      filter.assignedTo = { $in: possibleIds };
    } else if (employeeId && employeeId !== 'all') {
      filter.assignedTo = employeeId;
    }

    if (status && status !== 'all') filter.status = status;
    if (priority && priority !== 'all') filter.priority = priority;
    if (category && category !== 'all') filter.category = category;
    if (type === 'self') filter.isSelfInitiated = true;
    if (type === 'assigned') filter.isSelfInitiated = false;

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } }
      ];
    }

    const tasks = await Task.find(filter)
      .populate({
        path: 'assignedTo',
        populate: [
          { path: 'user', select: 'name fullName email employeeId', strictPopulate: false },
          { path: 'userId', select: 'name fullName email employeeId', strictPopulate: false }
        ]
      })
      .populate('assignedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (err) {
    console.error('getTasks error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching tasks', error: err.message });
  }
};

// @desc    Get single task by ID
// @route   GET /api/tasks/:id
// @access  Private
export const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate({
        path: 'assignedTo',
        populate: [
          { path: 'user', select: 'name fullName email employeeId', strictPopulate: false },
          { path: 'userId', select: 'name fullName email employeeId', strictPopulate: false }
        ]
      })
      .populate('assignedBy', 'name email role');

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    res.status(200).json({ success: true, data: task });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error retrieving task', error: err.message });
  }
};

// @desc    Create new task (Admin or Employee Self-Initiated Log)
// @route   POST /api/tasks
// @access  Private
export const createTask = async (req, res) => {
  try {
    const {
      title,
      description,
      assignedTo,
      priority,
      category,
      dueDate,
      isSelfInitiated,
      workNote,
      progressPercentage,
      workLink
    } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    let targetAssignedTo = assignedTo;
    let targetModel = 'Employee';
    const isEmployeeSelf = req.user.role === 'employee' || Boolean(isSelfInitiated);

    if (isEmployeeSelf) {
      let selfEmp = null;
      if (Employee) {
        try {
          selfEmp = await Employee.findOne({
            $or: [
              { userId: req.user._id },
              { user: req.user._id },
              { email: req.user.email },
              { employeeCode: req.user.employeeId }
            ]
          });
        } catch (e) {}
      }

      if (selfEmp) {
        targetAssignedTo = selfEmp._id;
        targetModel = 'Employee';
      } else {
        targetAssignedTo = req.user._id;
        targetModel = 'User';
      }
    } else {
      if (!targetAssignedTo) {
        return res.status(400).json({ success: false, message: 'Assigned Employee is required' });
      }
      if (Employee) {
        const empExists = await Employee.findById(targetAssignedTo);
        if (!empExists) targetModel = 'User';
      } else {
        targetModel = 'User';
      }
    }

    const initialProgress = progressPercentage !== undefined ? Number(progressPercentage) : (isEmployeeSelf ? 100 : 0);
    const clampedProgress = Math.min(100, Math.max(0, initialProgress));
    let initialStatus = req.body.status || (clampedProgress === 100 ? 'Completed' : (clampedProgress > 0 ? 'In Progress' : 'To Do'));

    const initialWorkLogs = [];
    if (workNote && workNote.trim()) {
      initialWorkLogs.push({
        userId: req.user._id,
        userName: extractDisplayName(req.user),
        userRole: req.user.role || 'employee',
        entryType: 'progress_update',
        note: workNote.trim(),
        progressPercentage: clampedProgress,
        workLink: (workLink || '').trim(),
        statusAtLog: initialStatus,
        loggedAt: new Date()
      });
    }

    const task = await Task.create({
      title: title.trim(),
      description: (description || workNote || '').trim(),
      assignedTo: targetAssignedTo,
      assignedToModel: targetModel,
      assignedBy: req.user._id,
      isSelfInitiated: isEmployeeSelf,
      priority: priority || 'Medium',
      category: category || (isEmployeeSelf ? 'Daily Work' : 'General'),
      dueDate: dueDate || new Date(),
      status: initialStatus,
      progress: clampedProgress,
      workLogs: initialWorkLogs
    });

    const populatedTask = await Task.findById(task._id)
      .populate({
        path: 'assignedTo',
        populate: [
          { path: 'user', select: 'name fullName email employeeId', strictPopulate: false },
          { path: 'userId', select: 'name fullName email employeeId', strictPopulate: false }
        ]
      })
      .populate('assignedBy', 'name email role');

    res.status(201).json({ success: true, data: populatedTask });
  } catch (err) {
    console.error('createTask error:', err);
    res.status(500).json({ success: false, message: 'Error creating task', error: err.message });
  }
};

// @desc    Admin requests update / report from Employee
// @route   POST /api/tasks/:id/request-update
// @access  Private (Admin, Incharge, Manager)
export const requestTaskUpdate = async (req, res) => {
  try {
    const { note } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const inquiryNote = note && note.trim()
      ? note.trim()
      : 'Admin requested an update: Please provide your daily progress, status report, and any blockers.';

    const inquiryLog = {
      userId: req.user._id,
      userName: req.user.name || 'Administrator',
      userRole: req.user.role || 'admin',
      entryType: 'admin_request',
      note: inquiryNote,
      progressPercentage: task.progress || 0,
      workLink: '',
      statusAtLog: task.status,
      loggedAt: new Date()
    };

    task.workLogs.unshift(inquiryLog);
    task.hasPendingRequest = true;
    task.lastAdminRequestNote = inquiryNote;

    await task.save();

    const populated = await Task.findById(task._id)
      .populate({
        path: 'assignedTo',
        populate: [
          { path: 'user', select: 'name fullName email employeeId', strictPopulate: false },
          { path: 'userId', select: 'name fullName email employeeId', strictPopulate: false }
        ]
      })
      .populate('assignedBy', 'name email role');

    res.status(200).json({
      success: true,
      message: 'Status update request sent to employee',
      data: populated
    });
  } catch (err) {
    console.error('requestTaskUpdate error:', err);
    res.status(500).json({ success: false, message: 'Error sending update request', error: err.message });
  }
};

// @desc    Add a daily progress update or deliverable proof (Employee)
// @route   POST /api/tasks/:id/logs
// @access  Private
export const addWorkLog = async (req, res) => {
  try {
    const { note, progressPercentage, workLink, status } = req.body;

    if (!note) {
      return res.status(400).json({ success: false, message: 'Progress note is required' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const newProgress = progressPercentage !== undefined ? Number(progressPercentage) : task.progress;
    const clampedProgress = Math.min(100, Math.max(0, newProgress));

    let updatedStatus = status || task.status;
    if (clampedProgress === 100) {
      updatedStatus = 'Completed';
    } else if (clampedProgress > 0 && updatedStatus === 'To Do') {
      updatedStatus = 'In Progress';
    }

    const workLog = {
      userId: req.user._id,
      userName: extractDisplayName(req.user),
      userRole: req.user.role || 'employee',
      entryType: 'progress_update',
      note: note.trim(),
      progressPercentage: clampedProgress,
      workLink: (workLink || '').trim(),
      statusAtLog: updatedStatus,
      loggedAt: new Date()
    };

    task.workLogs.unshift(workLog);
    task.progress = clampedProgress;
    task.status = updatedStatus;
    task.hasPendingRequest = false; // clears admin pending request flag

    await task.save();

    const updatedTask = await Task.findById(task._id)
      .populate({
        path: 'assignedTo',
        populate: [
          { path: 'user', select: 'name fullName email employeeId', strictPopulate: false },
          { path: 'userId', select: 'name fullName email employeeId', strictPopulate: false }
        ]
      })
      .populate('assignedBy', 'name email role');

    res.status(200).json({ success: true, data: updatedTask });
  } catch (err) {
    console.error('addWorkLog error:', err);
    res.status(500).json({ success: false, message: 'Error logging work update', error: err.message });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin, Incharge, Manager)
export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    await Task.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error deleting task', error: err.message });
  }
};