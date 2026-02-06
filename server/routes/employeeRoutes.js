import express from 'express';
import { protect, requireHR } from '../middleware/authMiddleware.js';
import {
  createEmployee,
  getAllEmployees,
  hardDeleteEmployee,
  deactivateEmployee,
  getPendingVerifications,
  getEmployeeById,
  verifyEmployee,
  sendComment,
  updateCredentials,
  toggleAppraisal,
  reactivateEmployee,
  unlockProfile,
  updateEmployeeProfile,
  getAllCreationLogs,
  getCSVTemplate,
  bulkCreateEmployees,
  validateBulkData,
  validateBulkData,
  validateBulkDataEnhanced,
  getManagers
} from '../controllers/employeeController.js';

const router = express.Router();

// All routes require authentication and HR role
router.use(protect);
router.use(requireHR);

// Bulk upload routes (must be before /:id routes)
router.get('/template', getCSVTemplate);
router.post('/bulk-validate', validateBulkData);
router.post('/bulk-validate-enhanced', validateBulkDataEnhanced);
router.post('/bulk-create', bulkCreateEmployees);
router.get('/managers', getManagers);

// Employee management routes
router.post('/create', createEmployee);
router.get('/', getAllEmployees);
router.get('/pending', getPendingVerifications);
router.get('/logs', getAllCreationLogs); // Must be before /:id
router.get('/:id', getEmployeeById);
router.delete('/:id', hardDeleteEmployee); // Hard Delete
router.post('/:id/deactivate', deactivateEmployee); // Soft Delete
router.post('/:id/verify', verifyEmployee);
router.post('/:id/comment', sendComment);
router.put('/:id/credentials', updateCredentials);
router.put('/:id/profile', updateEmployeeProfile); // HR edit employee profile
router.post('/:id/toggle-appraisal', toggleAppraisal);
router.post('/:id/reactivate', reactivateEmployee);
router.post('/:id/unlock', unlockProfile);

export default router;
