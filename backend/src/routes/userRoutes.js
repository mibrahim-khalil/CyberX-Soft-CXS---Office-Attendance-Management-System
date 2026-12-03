import express from 'express';
import {
  getUsers,
  createUser,
  updateUser,
  resetPassword,
  toggleUserStatus,
  deleteUser
} from '../controllers/userController.js';

const router = express.Router();

router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.put('/:id/reset-password', resetPassword);
router.patch('/:id/toggle-status', toggleUserStatus);
router.delete('/:id', deleteUser);

export default router;