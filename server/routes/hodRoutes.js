import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getDashboardStats,
  getDepartmentFaculty,
  getFacultyById,
  updateFacultyProfile,
  getAppraisalsForReview,
  getAppraisalById,
  reviewAppraisal,
  getAnalytics
} from '../controllers/hodController.js';

const router = express.Router();

// HOD-only middleware
const requireHOD = (req, res, next) => {
  if (req.user.role !== 'HOD') {
    return res.status(403).json({ message: 'HOD access required' });
  }
  next();
};

// All routes require authentication and HOD role
router.use(protect);
router.use(requireHOD);

// Dashboard
router.get('/dashboard', getDashboardStats);

// Faculty management
router.get('/faculty', getDepartmentFaculty);
router.get('/faculty/:id', getFacultyById);
router.put('/faculty/:id/profile', updateFacultyProfile);

// Appraisal review
router.get('/appraisals', getAppraisalsForReview);
router.get('/appraisals/:id', getAppraisalById);
router.put('/appraisals/:id/review', reviewAppraisal);

// Analytics
router.get('/analytics', getAnalytics);

export default router;
