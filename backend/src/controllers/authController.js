import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Employee from '../models/Employee.js';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('FATAL SECURITY ERROR: JWT_SECRET is not defined in .env');
  }
  return secret;
};

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      _id: user._id,
      email: user.email,
      role: (user.role || 'employee').toLowerCase(),
      employeeId: user.employeeId || null
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '30d' }
  );
};

// Helper: Build safe user profile payload with linked employee details
const buildSafeUserPayload = async (userDoc) => {
  if (!userDoc) return null;

  const rawUser = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete rawUser.password;
  delete rawUser.passwordHash;

  let employee = null;

  // 1. Check employeeRef or employeeId
  const empRef = rawUser.employeeRef || rawUser.employeeId;
  if (empRef) {
    if (mongoose.Types.ObjectId.isValid(empRef)) {
      employee = await Employee.findById(empRef).lean();
    }
    if (!employee) {
      employee = await Employee.findOne({ employeeId: String(empRef) }).lean();
    }
  }

  // 2. Fallback check by email
  if (!employee && rawUser.email) {
    employee = await Employee.findOne({
      email: { $regex: new RegExp(`^${rawUser.email.trim()}$`, 'i') }
    }).lean();
  }

  // 3. Resolve display Employee Code (never display a raw 24-character hex ObjectId)
  let cleanCode = 'MBG-001';
  if (employee?.employeeId && !employee.employeeId.match(/^[0-9a-fA-F]{24}$/)) {
    cleanCode = employee.employeeId;
  } else if (employee?.employeeCode && !employee.employeeCode.match(/^[0-9a-fA-F]{24}$/)) {
    cleanCode = employee.employeeCode;
  } else if (rawUser.employeeId && typeof rawUser.employeeId === 'string' && !rawUser.employeeId.match(/^[0-9a-fA-F]{24}$/)) {
    cleanCode = rawUser.employeeId;
  } else if (employee?._id) {
    cleanCode = `MBG-${String(employee._id).slice(-4).toUpperCase()}`;
  } else if (rawUser._id) {
    cleanCode = `MBG-${String(rawUser._id).slice(-4).toUpperCase()}`;
  }

  return {
    _id: rawUser._id,
    id: rawUser._id,
    name: employee?.fullName || rawUser.name || rawUser.fullName || 'User',
    fullName: employee?.fullName || rawUser.fullName || rawUser.name || 'User',
    username: rawUser.username,
    email: employee?.email || rawUser.email,
    role: (rawUser.role || 'employee').toLowerCase(),
    employeeRef: employee?._id || rawUser.employeeRef || null,
    employeeId: cleanCode,
    employeeCode: cleanCode,
    department: employee?.department || rawUser.department || 'General',
    designation: employee?.designation || rawUser.designation || 'Staff Member',
    phone: employee?.contactNumber || employee?.phone || rawUser.phone || '',
    isActive: employee?.isActive !== undefined ? employee.isActive : (rawUser.isActive !== false)
  };
};

// @desc    Secure Login
// @route   POST /api/auth/login
export const login = async (req, res) => {
  try {
    const identifier = (req.body.identifier || req.body.username || req.body.email || '').trim();
    const password = req.body.password;

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username/email and password are required'
      });
    }

    const cleanId = identifier.toLowerCase();

    const user = await User.findOne({
      $or: [
        { email: cleanId },
        { username: cleanId },
        { email: { $regex: new RegExp(`^${cleanId}$`, 'i') } },
        { username: { $regex: new RegExp(`^${cleanId}$`, 'i') } }
      ]
    }).select('+password +passwordHash');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User not found.'
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Account deactivated. Please contact your administrator.'
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Incorrect password.'
      });
    }

    const token = generateToken(user);
    const safeUser = await buildSafeUserPayload(user);

    return res.status(200).json({
      success: true,
      token,
      data: safeUser,
      user: safeUser
    });
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during login authentication'
    });
  }
};

// @desc    Get Current User Profile
// @route   GET /api/auth/me
export const getMe = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const safeUser = await buildSafeUserPayload(user);
    return res.status(200).json({
      success: true,
      data: safeUser,
      user: safeUser
    });
  } catch (error) {
    console.error('GetMe Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve profile'
    });
  }
};

export const me = getMe;

// @desc    Admin-Only Registration
// @route   POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { name, fullName, username, email, password, role, employeeId } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username, email, and password are required'
      });
    }

    const cleanUsername = username.toLowerCase().trim();
    const cleanEmail = email.toLowerCase().trim();

    const existing = await User.findOne({
      $or: [{ email: cleanEmail }, { username: cleanUsername }]
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email or username already exists'
      });
    }

    const requesterRole = req.user?.role?.toLowerCase();
    let assignedRole = 'employee';
    if (requesterRole === 'admin' && role) {
      const allowedRoles = ['admin', 'incharge', 'manager', 'hr', 'employee'];
      assignedRole = allowedRoles.includes(role.toLowerCase()) ? role.toLowerCase() : 'employee';
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      name: name || fullName || username,
      fullName: fullName || name || username,
      username: cleanUsername,
      email: cleanEmail,
      password: hashedPassword,
      passwordHash: hashedPassword,
      role: assignedRole,
      employeeId: employeeId || null,
      isActive: true
    });

    const safeUser = await buildSafeUserPayload(newUser);
    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: safeUser
    });
  } catch (error) {
    console.error('Register Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
};

// @desc    Update Password / Profile
// @route   PUT /api/auth/profile
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const user = await User.findById(userId).select('+password +passwordHash');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const { name, currentPassword, newPassword } = req.body;

    if (name) user.name = name.trim();

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: 'Please enter your current password' });
      }

      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashed = await bcrypt.hash(newPassword, salt);
      user.password = hashed;
      user.passwordHash = hashed;
    }

    await user.save();

    const safeUser = await buildSafeUserPayload(user);
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: safeUser,
      data: safeUser
    });
  } catch (error) {
    console.error('UpdateProfile Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

export const logout = async (req, res) => {
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
};

export default { login, me, getMe, register, logout, updateProfile };