import express from 'express';
import { login, me, logout, updateProfile } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const r = express.Router();

r.post('/login', login);
r.post('/logout', protect, logout);
r.get('/me', protect, me);
r.put('/profile', protect, updateProfile); // Allow user to change username/password

export default r;