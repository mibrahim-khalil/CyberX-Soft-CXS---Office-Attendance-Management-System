import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  updateStatus,
  setEmployeeCredentials,
} from '../controllers/employeeController.js';

const r = express.Router();
r.use(protect);

r.get('/', getEmployees);
r.post('/', authorize('admin'), createEmployee);
r.put('/:id', authorize('admin'), updateEmployee);
r.patch('/:id/status', authorize('admin'), updateStatus);
r.post('/:id/credentials', authorize('admin'), setEmployeeCredentials); // <-- 1-Click Password Setting

export default r;