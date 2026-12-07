import express from 'express';
import {
  getTasks,
  getTaskById,
  createTask,
  addWorkLog,
  requestTaskUpdate,
  deleteTask,
  getAssignees
} from '../controllers/taskController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/assignees', protect, authorize('admin', 'incharge', 'manager'), getAssignees);

router.route('/')
  .get(protect, getTasks)
  .post(protect, createTask);

router.route('/:id')
  .get(protect, getTaskById)
  .delete(protect, authorize('admin', 'incharge', 'manager'), deleteTask);

router.route('/:id/request-update')
  .post(protect, authorize('admin', 'incharge', 'manager'), requestTaskUpdate);

router.route('/:id/logs')
  .post(protect, addWorkLog);

export default router;