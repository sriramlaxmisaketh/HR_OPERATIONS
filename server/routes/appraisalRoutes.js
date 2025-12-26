import express from 'express';
import { protect, requireHR, requireEmployee } from '../middleware/authMiddleware.js';
import {
  getMyAppraisal,
  saveAppraisal,
  submitAppraisal,
  activateAppraisal,
  deactivateAppraisal,
  getAllAppraisals
} from '../controllers/appraisalController.js';

const router = express.Router();

// Employee routes
router.get('/me', protect, requireEmployee, getMyAppraisal);
router.post('/save', protect, requireEmployee, saveAppraisal);
router.post('/submit', protect, requireEmployee, submitAppraisal);

// HR routes
router.post('/activate/:employeeProfileId', protect, requireHR, activateAppraisal);
router.post('/deactivate/:employeeProfileId', protect, requireHR, deactivateAppraisal);
router.get('/all', protect, requireHR, getAllAppraisals);

export default router;
