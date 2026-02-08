import express from 'express';
import { 
  getBranches, 
  getInstitutes, 
  createInstitute, 
  updateInstitute, 
  deleteInstitute,
  createBranch,
  updateBranch,
  deleteBranch
} from '../controllers/dataController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get all branches (public)
router.get('/branches', getBranches);

// Get all institutes (public)
router.get('/institutes', getInstitutes);

// Institute CRUD (HR only)
router.post('/institutes', protect, createInstitute);
router.put('/institutes/:id', protect, updateInstitute);
router.delete('/institutes/:id', protect, deleteInstitute);

// Branch CRUD (HR only)
router.post('/branches', protect, createBranch);
router.put('/branches/:id', protect, updateBranch);
router.delete('/branches/:id', protect, deleteBranch);

export default router;

