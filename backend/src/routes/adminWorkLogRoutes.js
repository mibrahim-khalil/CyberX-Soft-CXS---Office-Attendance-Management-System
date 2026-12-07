import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import {
  getAdminWorkLogs,
  createAdminWorkLog,
  updateAdminWorkLog,
  deleteAdminWorkLog,
  getOversightStaffList
} from '../controllers/adminWorkLogController.js';

const router = express.Router();

// Strict confidentiality: accessible exclusively by Admin, Incharge, and Manager
router.use(protect);
router.use(authorize('admin', 'incharge', 'manager'));

router.get('/staff', getOversightStaffList);
router.get('/', getAdminWorkLogs);
router.post('/', createAdminWorkLog);
router.put('/:id', updateAdminWorkLog);
router.delete('/:id', deleteAdminWorkLog);

export default router;