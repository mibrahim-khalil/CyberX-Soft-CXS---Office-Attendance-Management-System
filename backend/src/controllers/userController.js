import User, { hashPass } from '../models/User.js';
import Employee from '../models/Employee.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { logAct } from '../utils/logger.js';

export const list = asyncHandler(async (req, res) => {
  res.json(await User.find().populate('employeeRef').select('-passwordHash').sort({ createdAt: -1 }));
});

export const create = asyncHandler(async (req, res) => {
  const { name, email, username, password, role = 'employee', employeeRef } = req.body;
  if (!name || !email || !username || !password) {
    return res.status(400).json({ message: 'All fields required' });
  }

  if (await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] })) {
    return res.status(409).json({ message: 'Email/username already exists' });
  }

  const u = await User.create({
    name,
    email: email.toLowerCase(),
    username,
    passwordHash: await hashPass(password),
    role,
    employeeRef: employeeRef || null,
  });

  await logAct(req.user._id, 'USER_CREATE', u.username, `Created user account (${role})`);
  res.status(201).json(u.toJSON());
});

export const update = asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: 'Not found' });

  const { name, email, username, role, password, employeeRef } = req.body;
  if (name) u.name = name;
  if (email) u.email = email.toLowerCase();
  if (username) u.username = username;
  if (role) u.role = role;
  if (employeeRef !== undefined) u.employeeRef = employeeRef || null;
  if (password) u.passwordHash = await hashPass(password);

  await u.save();
  await logAct(req.user._id, 'USER_UPDATE', u.username, 'Updated user');
  res.json(u.toJSON());
});

export const setStatus = asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: 'Not found' });
  if (String(u._id) === String(req.user._id)) {
    return res.status(400).json({ message: 'Cannot deactivate self' });
  }

  u.isActive = req.body.isActive;
  await u.save();
  res.json(u.toJSON());
});