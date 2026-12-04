import express from 'express';
import { login, me, getMe, logout, register, updateProfile } from '../controllers/authController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public route
router.post('/login', login);

// Authenticated user routes
router.get('/me', protect, me);
router.post('/logout', protect, logout);
router.put('/profile', protect, updateProfile);
router.put('/update-password', protect, updateProfile);

// Admin-only route: Only logged-in Admins can register new users
router.post('/register', protect, authorize('admin'), register);

export default router;