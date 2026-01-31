import express from 'express';
import { protect, requireHR } from '../middleware/authMiddleware.js';
import { uploadProfilePicture } from '../config/cloudinary.js';
import { getHRProfile, updateHRProfile, uploadAvatar } from '../controllers/hrController.js';

const router = express.Router();

// All routes require authentication and HR role
router.use(protect);
router.use(requireHR);

// Profile routes
router.get('/profile', getHRProfile);
router.put('/profile', updateHRProfile);
router.post('/profile/avatar', uploadProfilePicture.single('avatar'), uploadAvatar);

export default router;
