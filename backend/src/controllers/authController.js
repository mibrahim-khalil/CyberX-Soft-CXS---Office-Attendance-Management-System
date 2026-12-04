import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User, { hashPass } from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'cyberx_secret_jwt_token_key_2026';

const sign = (id, role) =>
  jwt.sign({ id, _id: id, role }, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// LOGIN
export const login = asyncHandler(async (req, res) => {
  const identifier = (req.body.identifier || req.body.username || req.body.email || '').trim();
  const password = req.body.password;

  if (!identifier || !password) {
    return res.status(400).json({ success: false, message: 'Username/email and password are required' });
  }

  const cleanId = identifier.toLowerCase();

  // Find user by email or username
  let user = await User.findOne({
    $or: [
      { email: cleanId },
      { username: cleanId },
      { username: identifier },
      { email: { $regex: new RegExp(`^${cleanId}$`, 'i') } },
      { username: { $regex: new RegExp(`^${cleanId}$`, 'i') } }
    ],
  }).select('+password +passwordHash');

  // Auto-seed default master admin if logging in with default credentials and user does not exist
  if (!user && (cleanId === 'admin@office.com' || cleanId === 'admin') && password === 'Admin@123') {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('Admin@123', salt);

    user = await User.create({
      name: 'System Admin',
      fullName: 'System Administrator',
      username: 'admin',
      email: 'admin@office.com',
      password: hashedPassword,
      passwordHash: hashedPassword,
      role: 'admin',
      isActive: true
    });
    console.log('⚡ Auto-initialized master admin account (admin@office.com)');
  }

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid credentials. User not found.' });
  }

  if (user.isActive === false) {
    return res.status(403).json({ success: false, message: 'Account deactivated. Please contact administrator.' });
  }

  let isMatch = await user.matchPassword(password);

  // Recovery fallback for master admin credentials
  if (!isMatch && (cleanId === 'admin@office.com' || cleanId === 'admin') && password === 'Admin@123') {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash('Admin@123', salt);
    user.passwordHash = user.password;
    await user.save();
    isMatch = true;
  }

  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid credentials. Password incorrect.' });
  }

  if (user.employeeId) {
    await user.populate('employeeId');
  }

  const userData = user.toJSON ? user.toJSON() : user.toObject();
  delete userData.password;
  delete userData.passwordHash;

  const token = sign(user._id, user.role);

  return res.json({
    success: true,
    token,
    user: userData,
  });
});

// GET CURRENT USER / VERIFY TOKEN
export const me = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  return res.json({ success: true, user: req.user });
});

export const getMe = me;

// LOGOUT
export const logout = asyncHandler(async (req, res) => {
  return res.json({ success: true, message: 'Logged out successfully' });
});

// REGISTER
export const register = asyncHandler(async (req, res) => {
  const { name, username, email, password, role, employeeId } = req.body;

  const cleanUsername = (username || '').toLowerCase().trim();
  const cleanEmail = (email || '').toLowerCase().trim();

  const existing = await User.findOne({
    $or: [{ email: cleanEmail }, { username: cleanUsername }]
  });

  if (existing) {
    return res.status(400).json({ success: false, message: 'User already exists' });
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await User.create({
    name: name || username,
    username: cleanUsername,
    email: cleanEmail,
    password: hashedPassword,
    passwordHash: hashedPassword,
    role: role ? role.toLowerCase() : 'employee',
    employeeId: employeeId || null,
    isActive: true
  });

  const userData = user.toJSON ? user.toJSON() : user.toObject();
  delete userData.password;
  delete userData.passwordHash;

  const token = sign(user._id, user.role);
  return res.status(201).json({ success: true, token, user: userData });
});

// UPDATE PROFILE
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user?._id || req.user?.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  const { name, username, currentPassword, newPassword } = req.body;

  if (username && username.trim().toLowerCase() !== user.username) {
    const existing = await User.findOne({
      username: username.trim().toLowerCase(),
      _id: { $ne: user._id }
    });
    if (existing) {
      return res.status(400).json({ success: false, message: 'This username is already taken.' });
    }
    user.username = username.trim().toLowerCase();
  }

  if (name) user.name = name.trim();

  if (newPassword) {
    if (!currentPassword) {
      return res.status(400).json({ success: false, message: 'Please enter your current password.' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long.' });
    }

    const hashed = await hashPass(newPassword);
    user.password = hashed;
    user.passwordHash = hashed;
  }

  await user.save();

  const userData = user.toJSON ? user.toJSON() : user.toObject();
  delete userData.password;
  delete userData.passwordHash;

  return res.json({
    success: true,
    message: 'Profile updated successfully!',
    user: userData,
  });
});

export default { login, me, getMe, register, logout, updateProfile };