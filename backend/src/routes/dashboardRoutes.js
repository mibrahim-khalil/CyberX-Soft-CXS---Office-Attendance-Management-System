import express from 'express';
import { protect } from '../middleware/auth.js';
import { summary } from '../controllers/dashboardController.js';

const router = express.Router();

// Mount protect middleware
router.use(protect);

// Supports both /api/dashboard/summary and /api/dashboard
router.get('/summary', summary);
router.get('/stats', summary);
router.get('/', summary);

export default router;