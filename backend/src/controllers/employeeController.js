import mongoose from 'mongoose';
import Employee from '../models/Employee.js';
import User, { hashPass } from '../models/User.js';
import Attendance from '../models/Attendance.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { genEmpId } from '../utils/employeeId.js';
import { logAct } from '../utils/logger.js';

// Get list of employees with their linked login account details
export const getEmployees = asyncHandler(async (req, res) => {
  const { search = '', status = 'all' } = req.query;
  const filter = {};

  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;

  if (search) {
    filter.$or = [
      { fullName: new RegExp(search, 'i') },
      { employeeId: new RegExp(search, 'i') },
      { designation: new RegExp(search, 'i') },
    ];
  }

  const employees = await Employee.find(filter).sort({ createdAt: -1 }).lean();

  // Attach linked user account information (username, role)
  const employeeIds = employees.map((e) => e._id);
  const users = await User.find({
    $or: [
      { employeeRef: { $in: employeeIds } },
      { employeeId: { $in: employeeIds } }
    ]
  }).lean();

  const userMap = {};
  users.forEach((u) => {
    const key = String(u.employeeRef || u.employeeId);
    userMap[key] = {
      userId: u._id,
      username: u.username,
      email: u.email,
      isActive: u.isActive,
    };
  });

  const result = employees.map((e) => ({
    ...e,
    loginAccount: userMap[String(e._id)] || null,
  }));

  res.json(result);
});

// Create Employee AND Phone/Portal Login Account in 1 Step
export const createEmployee = asyncHandler(async (req, res) => {
  const {
    fullName,
    designation,
    department,
    contactNumber,
    phone,
    phoneNumber,
    email,
    joiningDate,
    createLogin,
    username,
    password,
    employeeCode,
    employeeId: reqEmpId,
    status,
    isActive,
  } = req.body;

  if (!fullName || !designation) {
    return res.status(400).json({ message: 'Full name and designation are required' });
  }

  let cleanEmail = email ? email.toLowerCase().trim() : '';
  let cleanUsername = '';

  // 1. Verify login uniqueness if account creation is requested
  if (createLogin) {
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required to create a login account' });
    }
    cleanUsername = username.trim().toLowerCase();

    const existingUser = await User.findOne({
      $or: [{ username: cleanUsername }, ...(cleanEmail ? [{ email: cleanEmail }] : [])],
    });
    if (existingUser) {
      return res.status(400).json({ message: 'Username or Email is already registered with another account' });
    }
  }

  // 2. Resolve Employee ID
  let finalEmpId = (employeeCode || reqEmpId || '').trim();
  if (finalEmpId) {
    const existingEmp = await Employee.findOne({ employeeId: finalEmpId });
    if (existingEmp) {
      return res.status(400).json({ message: `Employee ID "${finalEmpId}" already exists.` });
    }
  } else {
    finalEmpId = await genEmpId();
  }

  const finalContact = (contactNumber || phone || phoneNumber || '').trim();
  const finalActive = typeof isActive === 'boolean' ? isActive : status !== 'Inactive';

  // 3. Create Employee Profile
  const employee = await Employee.create({
    employeeId: finalEmpId,
    fullName: fullName.trim(),
    designation: designation.trim(),
    department: (department || '').trim(),
    contactNumber: finalContact,
    email: cleanEmail,
    joiningDate: joiningDate || Date.now(),
    isActive: finalActive,
  });

  // 4. Create Login Account if requested
  let createdUser = null;
  if (createLogin) {
    const finalLoginEmail = cleanEmail || `${cleanUsername}@office.local`;
    createdUser = await User.create({
      name: fullName.trim(),
      email: finalLoginEmail,
      username: cleanUsername,
      passwordHash: await hashPass(password),
      role: 'employee',
      employeeRef: employee._id,
      employeeId: employee.employeeId,
      isActive: finalActive,
    });

    if (req.user?._id) {
      await logAct(req.user._id, 'USER_CREATE', cleanUsername, `Created login for ${fullName}`);
    }
  }

  if (req.user?._id) {
    await logAct(req.user._id, 'EMP_CREATE', finalEmpId, `Created employee ${fullName}`);
  }

  res.status(201).json({
    success: true,
    employee,
    userAccount: createdUser ? createdUser.toJSON() : null,
  });
});

// Update Employee Profile AND Synchronize Linked User Account
export const updateEmployee = asyncHandler(async (req, res) => {
  const {
    employeeId,
    employeeCode,
    fullName,
    designation,
    department,
    contactNumber,
    phone,
    phoneNumber,
    email,
    joiningDate,
    status,
    isActive,
  } = req.body;

  const targetEmp = await Employee.findById(req.params.id);
  if (!targetEmp) {
    return res.status(404).json({ message: 'Employee not found' });
  }

  const oldEmail = targetEmp.email;
  const oldEmpId = targetEmp.employeeId;

  // 1. Resolve and validate Employee ID change
  const newEmpId = (employeeCode || employeeId || '').trim();
  if (newEmpId && newEmpId !== targetEmp.employeeId) {
    const existing = await Employee.findOne({
      employeeId: newEmpId,
      _id: { $ne: req.params.id },
    });
    if (existing) {
      return res.status(400).json({ message: `Employee ID "${newEmpId}" is already taken.` });
    }
    targetEmp.employeeId = newEmpId;
  }

  // 2. Map updated fields
  if (fullName !== undefined) targetEmp.fullName = fullName.trim();
  if (designation !== undefined) targetEmp.designation = designation.trim();
  if (department !== undefined) targetEmp.department = department.trim();

  const finalContact = contactNumber !== undefined ? contactNumber : phone !== undefined ? phone : phoneNumber;
  if (finalContact !== undefined) targetEmp.contactNumber = String(finalContact).trim();

  const cleanEmail = email !== undefined ? email.trim().toLowerCase() : '';
  if (cleanEmail) targetEmp.email = cleanEmail;
  if (joiningDate !== undefined) targetEmp.joiningDate = joiningDate;

  if (typeof isActive === 'boolean') {
    targetEmp.isActive = isActive;
  } else if (status) {
    targetEmp.isActive = status === 'Active';
  }

  const updatedEmployee = await targetEmp.save();

  // 3. 🔥 CRITICAL SYNC: Update linked User account (Email, Name, Status, ID)
  const userUpdates = {
    isActive: updatedEmployee.isActive,
    name: updatedEmployee.fullName,
    employeeRef: updatedEmployee._id,
    employeeId: updatedEmployee.employeeId,
  };

  if (cleanEmail) {
    userUpdates.email = cleanEmail;
  }

  await User.updateMany(
    {
      $or: [
        { employeeRef: updatedEmployee._id },
        { employeeId: updatedEmployee._id },
        { employeeId: oldEmpId },
        ...(oldEmail ? [{ email: oldEmail.toLowerCase() }] : []),
        ...(cleanEmail ? [{ email: cleanEmail }] : [])
      ]
    },
    { $set: userUpdates }
  );

  res.json({
    success: true,
    data: updatedEmployee,
  });
});

// Update Status (Toggle Active/Inactive)
export const updateStatus = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id);
  if (!employee) return res.status(404).json({ message: 'Employee not found' });

  employee.isActive = Boolean(req.body.isActive);
  await employee.save();

  await User.updateMany(
    {
      $or: [
        { employeeRef: employee._id },
        { employeeId: employee._id },
        { employeeId: employee.employeeId }
      ]
    },
    { isActive: employee.isActive }
  );

  res.json(employee);
});

// Create or Reset Login Credentials for an existing employee
export const setEmployeeCredentials = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const employee = await Employee.findById(req.params.id);

  if (!employee) return res.status(404).json({ message: 'Employee not found' });
  if (!username || !password) return res.status(400).json({ message: 'Username and password required' });

  const cleanUsername = username.trim().toLowerCase();
  let user = await User.findOne({
    $or: [
      { employeeRef: employee._id },
      { employeeId: employee._id },
      { employeeId: employee.employeeId }
    ]
  });

  if (user) {
    const checkDuplicate = await User.findOne({ username: cleanUsername, _id: { $ne: user._id } });
    if (checkDuplicate) return res.status(400).json({ message: 'Username is already taken' });

    user.username = cleanUsername;
    user.email = employee.email || user.email;
    user.passwordHash = await hashPass(password);
    user.employeeRef = employee._id;
    user.employeeId = employee.employeeId;
    user.isActive = true;
    await user.save();

    if (req.user?._id) {
      await logAct(req.user._id, 'USER_UPDATE', cleanUsername, `Reset password for ${employee.fullName}`);
    }
  } else {
    const checkDuplicate = await User.findOne({ username: cleanUsername });
    if (checkDuplicate) return res.status(400).json({ message: 'Username is already taken' });

    user = await User.create({
      name: employee.fullName,
      email: employee.email || `${cleanUsername}@office.local`,
      username: cleanUsername,
      passwordHash: await hashPass(password),
      role: 'employee',
      employeeRef: employee._id,
      employeeId: employee.employeeId,
      isActive: true,
    });

    if (req.user?._id) {
      await logAct(req.user._id, 'USER_CREATE', cleanUsername, `Created login for ${employee.fullName}`);
    }
  }

  res.json({ message: `Credentials updated for ${employee.fullName}!`, user: user.toJSON() });
});