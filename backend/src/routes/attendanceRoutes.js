import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import {
  list,
  daily,
  monthly,
  empHistory,
  createOne,
  bulk,
  updateOne,
} from '../controllers/attendanceController.js';

const router = express.Router();

router.use(protect);

router.get('/', list);
router.get('/daily', daily);
router.get('/monthly', monthly);
router.get('/employee/:id', empHistory);
router.post('/', authorize('admin'), createOne);
router.post('/bulk', authorize('admin'), bulk);
router.put('/:id', authorize('admin'), updateOne);

export default router;