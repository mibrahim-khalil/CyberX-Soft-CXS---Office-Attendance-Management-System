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
  const users = await User.find({ employeeRef: { $in: employeeIds } }).lean();

  const userMap = {};
  users.forEach((u) => {
    userMap[String(u.employeeRef)] = {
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

// Create Employee AND Phone Login Account in 1 Step
export const createEmployee = asyncHandler(async (req, res) => {
  const {
    fullName,
    designation,
    department,
    contactNumber,
    email,
    joiningDate,
    createLogin,
    username,
    password,
  } = req.body;

  if (!fullName || !designation) {
    return res.status(400).json({ message: 'Full name and designation are required' });
  }

  // 1. Verify login uniqueness if account creation is requested
  let cleanUsername = '';
  let cleanEmail = email ? email.toLowerCase().trim() : '';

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

  // 2. Create Employee Profile
  const employeeId = await genEmpId();
  const employee = await Employee.create({
    employeeId,
    fullName,
    designation,
    department: department || '',
    contactNumber: contactNumber || '',
    email: cleanEmail || '',
    joiningDate: joiningDate || Date.now(),
  });

  // 3. Create Login Account for Phone
  let createdUser = null;
  if (createLogin) {
    const finalEmail = cleanEmail || `${cleanUsername}@office.local`;
    createdUser = await User.create({
      name: fullName,
      email: finalEmail,
      username: cleanUsername,
      passwordHash: await hashPass(password),
      role: 'employee',
      employeeRef: employee._id,
      isActive: true,
    });

    await logAct(req.user._id, 'USER_CREATE', cleanUsername, `Created phone login for ${fullName}`);
  }

  await logAct(req.user._id, 'EMP_CREATE', employeeId, `Created employee ${fullName}`);

  res.status(201).json({
    employee,
    userAccount: createdUser ? createdUser.toJSON() : null,
  });
});

// Create or Reset Login Credentials for an existing employee
export const setEmployeeCredentials = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const employee = await Employee.findById(req.params.id);

  if (!employee) return res.status(404).json({ message: 'Employee not found' });
  if (!username || !password) return res.status(400).json({ message: 'Username and password required' });

  const cleanUsername = username.trim().toLowerCase();
  let user = await User.findOne({ employeeRef: employee._id });

  if (user) {
    // Update existing credentials
    const checkDuplicate = await User.findOne({ username: cleanUsername, _id: { $ne: user._id } });
    if (checkDuplicate) return res.status(400).json({ message: 'Username is already taken' });

    user.username = cleanUsername;
    user.passwordHash = await hashPass(password);
    user.isActive = true;
    await user.save();
    await logAct(req.user._id, 'USER_UPDATE', cleanUsername, `Reset password for ${employee.fullName}`);
  } else {
    // Create new login
    const checkDuplicate = await User.findOne({ username: cleanUsername });
    if (checkDuplicate) return res.status(400).json({ message: 'Username is already taken' });

    user = await User.create({
      name: employee.fullName,
      email: employee.email || `${cleanUsername}@office.local`,
      username: cleanUsername,
      passwordHash: await hashPass(password),
      role: 'employee',
      employeeRef: employee._id,
      isActive: true,
    });
    await logAct(req.user._id, 'USER_CREATE', cleanUsername, `Created mobile login for ${employee.fullName}`);
  }

  res.json({ message: `Credentials updated for ${employee.fullName}!`, user: user.toJSON() });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const { employeeId, ...rest } = req.body;
  const employee = await Employee.findByIdAndUpdate(req.params.id, rest, {
    new: true,
    runValidators: true,
  });
  if (!employee) return res.status(404).json({ message: 'Employee not found' });
  res.json(employee);
});

export const updateStatus = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id);
  if (!employee) return res.status(404).json({ message: 'Employee not found' });
  employee.isActive = Boolean(req.body.isActive);
  await employee.save();

  // Also toggle their user login status
  await User.updateMany({ employeeRef: employee._id }, { isActive: employee.isActive });
  res.json(employee);
});