import express from 'express';
import { protect, requireHR } from '../middleware/authMiddleware.js';
import {
  createEmployee,
  getAllEmployees,
  deleteEmployee,
  getPendingVerifications,
  getEmployeeById,
  verifyEmployee,
  sendComment
} from '../controllers/employeeController.js';

const router = express.Router();

// All routes require authentication and HR role
router.use(protect);
router.use(requireHR);

// Employee management routes
router.post('/create', createEmployee);
router.get('/', getAllEmployees);
router.get('/pending', getPendingVerifications);
router.get('/:id', getEmployeeById);
router.delete('/:id', deleteEmployee);
router.post('/:id/verify', verifyEmployee);
router.post('/:id/comment', sendComment);

export default router;
