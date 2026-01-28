import express from 'express';
import * as hierarchyController from '../controllers/hierarchyController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Get active hierarchy
router.get('/active', hierarchyController.getActiveHierarchy);

// Get reporting roles for dropdown
router.get('/reporting-roles', hierarchyController.getReportingRoles);

// Get all hierarchies
router.get('/all', hierarchyController.getAllHierarchies);

// Get hierarchy by ID
router.get('/:id', hierarchyController.getHierarchyById);

// Create new hierarchy
router.post('/create', hierarchyController.createHierarchy);

// Update hierarchy metadata
router.put('/:id', hierarchyController.updateHierarchy);

// Activate hierarchy
router.post('/:id/activate', hierarchyController.activateHierarchy);

// Create new version
router.post('/:id/new-version', hierarchyController.createNewVersion);

// Delete hierarchy
router.delete('/:id', hierarchyController.deleteHierarchy);

// Role management
router.post('/:id/role', hierarchyController.addRole);
router.put('/:id/role/:roleId', hierarchyController.updateRole);
router.delete('/:id/role/:roleId', hierarchyController.deleteRole);

// Template management
router.get('/template/default', hierarchyController.getDefaultTemplate);
router.post('/:id/save-template', hierarchyController.saveAsTemplate);

export default router;
