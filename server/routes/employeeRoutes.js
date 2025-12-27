import express from 'express';
import { protect, requireHR } from '../middleware/authMiddleware.js';
import {
  createEmployee,
  getAllEmployees,
  deleteEmployee,
  getPendingVerifications,
  getEmployeeById,
  verifyEmployee,
  sendComment,
  updateCredentials,
  toggleAppraisal,
  reactivateEmployee,
  unlockProfile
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
router.put('/:id/credentials', updateCredentials);
router.post('/:id/toggle-appraisal', toggleAppraisal);
router.post('/:id/reactivate', reactivateEmployee);
router.post('/:id/unlock', unlockProfile);

export default router;
