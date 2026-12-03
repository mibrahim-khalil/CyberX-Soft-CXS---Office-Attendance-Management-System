import express from 'express';
import { summary } from '../controllers/dashboardController.js';

const router = express.Router();

// Supports /api/dashboard, /api/dashboard/summary, and /api/dashboard/stats
router.get('/summary', summary);
router.get('/stats', summary);
router.get('/', summary);

export default router;