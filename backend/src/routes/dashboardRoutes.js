import express from 'express';
import { protect } from '../middleware/auth.js';
import { summary } from '../controllers/dashboardController.js';

const router = express.Router();

router.use(protect);
router.get('/summary', summary);

export default router;