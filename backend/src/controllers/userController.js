import User from '../models/User.js';
import bcrypt from 'bcryptjs';

// GET all users
export const getUsers = async (req, res) => {
  try {
    const users = await User.find()
      .populate('employeeId', 'fullName name employeeCode department designation email phone')
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({ success: true, users });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve users' });
  }
};

// CREATE a new user (Admin, In-charge, or Employee)
export const createUser = async (req, res) => {
  try {
    const { name, username, email, password, role, employeeId } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, username, email, and password are required'
      });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    // Check duplicate username or email
    const existing = await User.findOne({
      $or: [{ username: cleanUsername }, { email: cleanEmail }]
    });

    if (existing) {
      const duplicateField = existing.username === cleanUsername ? 'Username' : 'Email';
      return res.status(400).json({
        success: false,
        message: `${duplicateField} is already registered`
      });
    }

    const newUser = new User({
      name: name.trim(),
      username: cleanUsername,
      email: cleanEmail,
      password,
      role: role || 'employee',
      employeeId: employeeId || null,
      isActive: true
    });

    await newUser.save();

    const created = await User.findById(newUser._id)
      .populate('employeeId', 'fullName name employeeCode department designation')
      .select('-password');

    res.status(201).json({
      success: true,
      message: 'User account created successfully',
      user: created
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to create user' });
  }
};

// UPDATE user details
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, username, email, role, employeeId, isActive } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name.trim();
    if (role) user.role = role;
    if (employeeId !== undefined) user.employeeId = employeeId || null;
    if (isActive !== undefined) user.isActive = Boolean(isActive);

    if (username && username.trim().toLowerCase() !== user.username) {
      const exists = await User.findOne({ username: username.trim().toLowerCase(), _id: { $ne: id } });
      if (exists) return res.status(400).json({ success: false, message: 'Username already in use' });
      user.username = username.trim().toLowerCase();
    }

    if (email && email.trim().toLowerCase() !== user.email) {
      const exists = await User.findOne({ email: email.trim().toLowerCase(), _id: { $ne: id } });
      if (exists) return res.status(400).json({ success: false, message: 'Email already in use' });
      user.email = email.trim().toLowerCase();
    }

    await user.save();

    const updated = await User.findById(id)
      .populate('employeeId', 'fullName name employeeCode department designation')
      .select('-password');

    res.json({ success: true, message: 'User updated successfully', user: updated });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ success: false, message: 'Failed to update user' });
  }
};

// RESET user password
export const resetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.password = password;
    await user.save();

    res.json({ success: true, message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
};

// TOGGLE active status
export const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      isActive: user.isActive
    });
  } catch (error) {
    console.error('Error toggling status:', error);
    res.status(500).json({ success: false, message: 'Failed to toggle status' });
  }
};

// DELETE user
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user && req.user._id && req.user._id.toString() === id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, message: 'User account removed successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
};