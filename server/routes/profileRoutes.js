import express from 'express';
import { protect, requireEmployee } from '../middleware/authMiddleware.js';
import {
  getMyProfile,
  updateProfile,
  submitForVerification,
  getMyComments,
  getUnreadCommentsCount
} from '../controllers/profileController.js';

const router = express.Router();

// All routes require authentication and Employee role
router.use(protect);
router.use(requireEmployee);

// Profile routes
router.get('/me', getMyProfile);
router.put('/me', updateProfile);
router.post('/submit', submitForVerification);
router.get('/comments', getMyComments);
router.get('/comments/unread', getUnreadCommentsCount);

export default router;
