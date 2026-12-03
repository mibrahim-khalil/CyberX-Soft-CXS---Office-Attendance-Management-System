import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { list, create, update, setStatus } from '../controllers/userController.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', list);
router.post('/', create);
router.put('/:id', update);
router.patch('/:id/status', setStatus);

export default router;