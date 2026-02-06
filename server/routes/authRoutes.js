import express from 'express';
import { 
  loginUser, 
  getUserProfile, 
  updatePassword, 
  forgotPassword, 
  verifyOtp, 
  resetPassword,
  sendEmailChangeOTP,
  verifyEmailChange
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/login', loginUser);
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp', verifyOtp);
router.post('/reset-password', resetPassword);

// Protected routes
router.get('/profile', protect, getUserProfile);
router.put('/update-password', protect, updatePassword);
router.post('/send-email-otp', protect, sendEmailChangeOTP);
router.post('/verify-email-change', protect, verifyEmailChange);

export default router;

