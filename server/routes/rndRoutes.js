/**
 * R&D Routes
 * API routes for Research & Development portal
 */

import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
    getDashboardStats,
    getResearchFaculty,
    getFacultyResearchById,
    getProjects,
    getAnalytics
} from '../controllers/rndController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Dashboard
router.get('/dashboard', getDashboardStats);

// Research Faculty
router.get('/faculty', getResearchFaculty);
router.get('/faculty/:id', getFacultyResearchById);

// Projects
router.get('/projects', getProjects);

// Analytics
router.get('/analytics', getAnalytics);

export default router;
