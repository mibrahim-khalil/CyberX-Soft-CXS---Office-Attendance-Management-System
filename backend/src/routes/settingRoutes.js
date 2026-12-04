import express from 'express';
import { getSettings, updateSettings } from '../controllers/settingController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Settings routes require authentication
router.get('/', protect, getSettings);
router.put('/', protect, authorize('admin', 'incharge'), updateSettings);
router.post('/', protect, authorize('admin', 'incharge'), updateSettings);

export default router;