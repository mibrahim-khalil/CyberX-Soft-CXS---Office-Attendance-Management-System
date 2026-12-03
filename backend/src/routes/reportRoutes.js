import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  dailyReport,
  monthlyReport,
  exportExcel,
  exportPdf,
} from '../controllers/reportController.js';

const router = express.Router();

router.use(protect);

router.get('/daily', dailyReport);
router.get('/monthly', monthlyReport);
router.get('/export/excel', exportExcel);
router.get('/export/pdf', exportPdf);

export default router;