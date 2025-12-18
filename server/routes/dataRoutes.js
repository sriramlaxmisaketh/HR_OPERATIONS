import express from 'express';
import { getBranches, getInstitutes } from '../controllers/dataController.js';

const router = express.Router();

// Get all branches
router.get('/branches', getBranches);

// Get all institutes
router.get('/institutes', getInstitutes);

export default router;
