import jwt from 'jsonwebtoken';
import User, { hashPass } from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { logAct } from '../utils/logger.js';

const sign = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

export const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !password)
    return res.status(400).json({ message: 'Identifier and password required' });

  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { username: identifier }],
  });
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });
  if (!user.isActive) return res.status(403).json({ message: 'Account deactivated' });

  if (!(await user.matchPassword(password)))
    return res.status(401).json({ message: 'Invalid credentials' });

  await logAct(user._id, 'LOGIN', user.username, 'User logged in');
  res.json({ token: sign(user._id, user.role), user: user.toJSON() });
});

export const me = asyncHandler(async (req, res) => {
  res.json(req.user);
});

export const logout = asyncHandler(async (req, res) => {
  await logAct(req.user._id, 'LOGOUT', req.user.username, 'Logged out');
  res.json({ message: 'Logged out' });
});

// Update Profile & Credentials (Username, Password, Name)
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'User not found' });

  const { name, username, currentPassword, newPassword } = req.body;

  // 1. Check if username is being changed and ensure it's not taken
  if (username && username !== user.username) {
    const existing = await User.findOne({ username, _id: { $ne: user._id } });
    if (existing) {
      return res.status(400).json({ message: 'This username is already taken. Please choose another.' });
    }
    user.username = username.trim();
  }

  if (name) user.name = name.trim();

  // 2. If changing password, verify the current password first
  if (newPassword) {
    if (!currentPassword) {
      return res.status(400).json({ message: 'Please enter your current password to set a new password.' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    user.passwordHash = await hashPass(newPassword);
  }

  await user.save();
  await logAct(user._id, 'USER_UPDATE', user.username, 'Updated credentials / profile');

  res.json({
    message: 'Profile updated successfully!',
    user: user.toJSON(),
  });
});