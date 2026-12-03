import express from 'express';
import { protect } from '../middleware/auth.js'; // or authMiddleware.js
import {
  getPunchStatus,
  getMyHistory,
  getMonthlyCalendar,
  punchIn,
  startBreak,
  endBreak,
  punchOut
} from '../controllers/punchController.js';

const router = express.Router();

router.use(protect);

router.get('/status', getPunchStatus);
router.get('/history', getMyHistory);
router.get('/calendar', getMonthlyCalendar); // <--- Added Calendar route
router.post('/in', punchIn);
router.post('/break/start', startBreak);
router.post('/break/end', endBreak);
router.post('/out', punchOut);

export default router;