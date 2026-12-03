import jwt from 'jsonwebtoken';
import User, { hashPass } from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'cyberx_secret_key_2026';

const sign = (id, role) =>
  jwt.sign({ id, role }, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// Safe async handler wrapper
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// LOGIN
export const login = asyncHandler(async (req, res) => {
  const identifier = (req.body.identifier || req.body.username || req.body.email || '').trim();
  const password = req.body.password;

  if (!identifier || !password) {
    return res.status(400).json({ success: false, message: 'Username/email and password are required' });
  }

  // Find user by email or username
  const user = await User.findOne({
    $or: [
      { email: identifier.toLowerCase() },
      { username: identifier.toLowerCase() },
      { username: identifier }
    ],
  });

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  if (user.isActive === false) {
    return res.status(403).json({ success: false, message: 'Account deactivated' });
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  // Populate employee data if linked
  if (user.employeeId) {
    await user.populate('employeeId');
  }

  const userData = user.toJSON ? user.toJSON() : user.toObject();
  delete userData.password;
  delete userData.passwordHash;

  const token = sign(user._id, user.role);

  res.json({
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
  res.json({ success: true, user: req.user });
});

// Export alias for routes that use getMe
export const getMe = me;

// LOGOUT
export const logout = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

// REGISTER (Backup / Admin registration)
export const register = asyncHandler(async (req, res) => {
  const { name, username, email, password, role } = req.body;

  const cleanUsername = (username || '').toLowerCase().trim();
  const cleanEmail = (email || '').toLowerCase().trim();

  const existing = await User.findOne({
    $or: [{ email: cleanEmail }, { username: cleanUsername }]
  });

  if (existing) {
    return res.status(400).json({ success: false, message: 'User already exists' });
  }

  const user = await User.create({
    name,
    username: cleanUsername,
    email: cleanEmail,
    password,
    role: role || 'employee'
  });

  const userData = user.toJSON ? user.toJSON() : user.toObject();
  delete userData.password;
  delete userData.passwordHash;

  const token = sign(user._id, user.role);
  res.status(201).json({ success: true, token, user: userData });
});

// UPDATE PROFILE & CREDENTIALS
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

  res.json({
    success: true,
    message: 'Profile updated successfully!',
    user: userData,
  });
});

export default { login, me, getMe, register, logout, updateProfile };