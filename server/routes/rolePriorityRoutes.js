import express from 'express';
import { protect, requireHR } from '../middleware/authMiddleware.js';
import {
    getRolePriorities,
    updateRolePriorities,
    resetRolePriorities,
    createRole,
    deleteRole,
    getRolesList
} from '../controllers/rolePriorityController.js';

const router = express.Router();

// Public route for getting roles list (for dropdowns)
router.get('/list', protect, getRolesList);

// All other routes require HR role
router.get('/priorities', protect, requireHR, getRolePriorities);
router.put('/priorities', protect, requireHR, updateRolePriorities);
router.post('/priorities/reset', protect, requireHR, resetRolePriorities);
router.post('/create', protect, requireHR, createRole);
router.delete('/:id', protect, requireHR, deleteRole);

export default router;
