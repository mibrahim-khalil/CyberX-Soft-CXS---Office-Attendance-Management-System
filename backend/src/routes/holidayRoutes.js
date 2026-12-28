import express from 'express';
import { listHolidays, createHoliday, deleteHoliday } from '../controllers/holidayController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', listHolidays);
router.post('/', authorize('admin'), createHoliday);
router.delete('/:id', authorize('admin'), deleteHoliday);

export default router;