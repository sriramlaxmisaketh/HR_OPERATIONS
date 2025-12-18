import express from 'express';
import { loginUser, getUserProfile } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/login', loginUser);

// Protected routes
router.get('/profile', protect, getUserProfile);

export default router;
