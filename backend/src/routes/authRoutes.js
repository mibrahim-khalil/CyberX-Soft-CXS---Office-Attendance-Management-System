import express from 'express';
import { login, me, getMe, logout, register, updateProfile } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', login);
router.post('/register', register);
router.post('/logout', protect, logout);
router.get('/me', protect, me);
router.put('/profile', protect, updateProfile);

export default router;