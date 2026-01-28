import Hierarchy from '../models/Hierarchy.js';
import HierarchyRole from '../models/HierarchyRole.js';

// Get active hierarchy for a specific purpose
export const getActiveHierarchy = async (req, res) => {
  try {
    const { purpose } = req.query;
    
    if (!purpose || !['appraisal', 'reporting'].includes(purpose)) {
      return res.status(400).json({ error: 'Valid purpose (appraisal or reporting) is required' });
    }
    
    const hierarchy = await Hierarchy.findOne({ purpose, isActive: true })
      .populate('createdBy', 'username');
    
    if (!hierarchy) {
      return res.json({ hierarchy: null, roles: [] });
    }
    
    const roles = await HierarchyRole.find({ hierarchyId: hierarchy._id })
      .populate('reportsTo', 'designationName');
    
    res.json({ hierarchy, roles });
  } catch (error) {
    console.error('Error fetching active hierarchy:', error);
    res.status(500).json({ error: 'Failed to fetch hierarchy' });
  }
};

// Get reporting roles for dropdown (from active reporting hierarchy)
export const getReportingRoles = async (req, res) => {
  try {
    const hierarchy = await Hierarchy.findOne({ purpose: 'reporting', isActive: true });
    
    if (!hierarchy) {
      return res.json({ roles: [], message: 'No active reporting hierarchy found' });
    }
    
    const roles = await HierarchyRole.find({ hierarchyId: hierarchy._id })
      .select('designationName institute level')
      .sort({ level: 1, designationName: 1 });
    
    res.json({ roles });
  } catch (error) {
    console.error('Error fetching reporting roles:', error);
    res.status(500).json({ error: 'Failed to fetch reporting roles' });
  }
};

// Get all hierarchies (including versions)
export const getAllHierarchies = async (req, res) => {
  try {
    const { purpose } = req.query;
    
    const query = purpose ? { purpose, isTemplate: false } : { isTemplate: false };
    
    const hierarchies = await Hierarchy.find(query)
      .populate('createdBy', 'username')
      .sort({ createdAt: -1 });
    
    res.json({ hierarchies });
  } catch (error) {
    console.error('Error fetching hierarchies:', error);
    res.status(500).json({ error: 'Failed to fetch hierarchies' });
  }
};

// Get hierarchy by ID with all roles
export const getHierarchyById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const hierarchy = await Hierarchy.findById(id)
      .populate('createdBy', 'username')
      .populate('previousVersion', 'name version');
    
    if (!hierarchy) {
      return res.status(404).json({ error: 'Hierarchy not found' });
    }
    
    const roles = await HierarchyRole.find({ hierarchyId: id })
      .populate('reportsTo', 'designationName');
    
    res.json({ hierarchy, roles });
  } catch (error) {
    console.error('Error fetching hierarchy:', error);
    res.status(500).json({ error: 'Failed to fetch hierarchy' });
  }
};

// Create new hierarchy (blank or from template)
export const createHierarchy = async (req, res) => {
  try {
    const { name, purpose, fromTemplate } = req.body;
    const userId = req.user.id;
    
    if (!name || !purpose) {
      return res.status(400).json({ error: 'Name and purpose are required' });
    }
    
    if (!['appraisal', 'reporting'].includes(purpose)) {
      return res.status(400).json({ error: 'Purpose must be appraisal or reporting' });
    }
    
    // Create new hierarchy
    const hierarchy = new Hierarchy({
      name,
      purpose,
      createdBy: userId,
      isActive: false,
      version: 1
    });
    
    await hierarchy.save();
    
    // If creating from template, copy template roles
    if (fromTemplate) {
      const template = await Hierarchy.findOne({ isTemplate: true, purpose });
      
      if (template) {
        const templateRoles = await HierarchyRole.find({ hierarchyId: template._id });
        const roleIdMap = new Map();
        
        // First pass: create roles
        for (const templateRole of templateRoles) {
          const newRole = new HierarchyRole({
            designationName: templateRole.designationName,
            institute: templateRole.institute,
            hierarchyId: hierarchy._id,
            level: templateRole.level,
            positionData: templateRole.positionData,
            hasMultipleReporting: templateRole.hasMultipleReporting,
            isTopLevel: templateRole.isTopLevel
          });
          
          await newRole.save();
          roleIdMap.set(templateRole._id.toString(), newRole._id);
        }
        
        // Second pass: update reportsTo
        for (const templateRole of templateRoles) {
          const newRoleId = roleIdMap.get(templateRole._id.toString());
          const newRole = await HierarchyRole.findById(newRoleId);
          
          if (templateRole.reportsTo && templateRole.reportsTo.length > 0) {
            newRole.reportsTo = templateRole.reportsTo
              .map(id => roleIdMap.get(id.toString()))
              .filter(id => id);
            await newRole.save();
          }
        }
        
        hierarchy.roleCount = templateRoles.length;
        await hierarchy.save();
      }
    }
    
    const roles = await HierarchyRole.find({ hierarchyId: hierarchy._id });
    res.status(201).json({ hierarchy, roles });
  } catch (error) {
    console.error('Error creating hierarchy:', error);
    res.status(500).json({ error: 'Failed to create hierarchy' });
  }
};

// Update hierarchy metadata
export const updateHierarchy = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    
    const hierarchy = await Hierarchy.findById(id);
    
    if (!hierarchy) {
      return res.status(404).json({ error: 'Hierarchy not found' });
    }
    
    if (name) hierarchy.name = name;
    if (description !== undefined) hierarchy.description = description;
    
    await hierarchy.save();
    
    res.json({ hierarchy });
  } catch (error) {
    console.error('Error updating hierarchy:', error);
    res.status(500).json({ error: 'Failed to update hierarchy' });
  }
};

// Activate hierarchy
export const activateHierarchy = async (req, res) => {
  try {
    const { id } = req.params;
    
    const hierarchy = await Hierarchy.findById(id);
    
    if (!hierarchy) {
      return res.status(404).json({ error: 'Hierarchy not found' });
    }
    
    await hierarchy.activate();
    
    res.json({ message: 'Hierarchy activated successfully', hierarchy });
  } catch (error) {
    console.error('Error activating hierarchy:', error);
    res.status(500).json({ error: 'Failed to activate hierarchy' });
  }
};

// Create new version
export const createNewVersion = async (req, res) => {
  try {
    const { id } = req.params;
    
    const hierarchy = await Hierarchy.findById(id);
    
    if (!hierarchy) {
      return res.status(404).json({ error: 'Hierarchy not found' });
    }
    
    const newHierarchy = await hierarchy.createNewVersion();
    const roles = await HierarchyRole.find({ hierarchyId: newHierarchy._id });
    
    res.status(201).json({ hierarchy: newHierarchy, roles });
  } catch (error) {
    console.error('Error creating new version:', error);
    res.status(500).json({ error: 'Failed to create new version' });
  }
};

// Delete hierarchy
export const deleteHierarchy = async (req, res) => {
  try {
    const { id } = req.params;
    
    const hierarchy = await Hierarchy.findById(id);
    
    if (!hierarchy) {
      return res.status(404).json({ error: 'Hierarchy not found' });
    }
    
    // Don't allow deleting active hierarchy
    if (hierarchy.isActive) {
      return res.status(400).json({ error: 'Cannot delete active hierarchy. Please activate another hierarchy first.' });
    }
    
    // Delete all associated roles
    await HierarchyRole.deleteMany({ hierarchyId: id });
    
    // Delete hierarchy
    await hierarchy.deleteOne();
    
    res.json({ message: 'Hierarchy deleted successfully' });
  } catch (error) {
    console.error('Error deleting hierarchy:', error);
    res.status(500).json({ error: 'Failed to delete hierarchy' });
  }
};

// Add role to hierarchy
export const addRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { designationName, reportsTo, institute, positionData, hasMultipleReporting } = req.body;
    
    const hierarchy = await Hierarchy.findById(id);
    
    if (!hierarchy) {
      return res.status(404).json({ error: 'Hierarchy not found' });
    }
    
    // Validate required fields
    if (!designationName || !institute) {
      return res.status(400).json({ error: 'Designation name and institute are required' });
    }
    
    // Determine if this is a top-level role
    const isTopLevel = !reportsTo || reportsTo.length === 0;
    
    // Calculate level
    let level = 0;
    if (!isTopLevel && reportsTo.length > 0) {
      const parentRoles = await HierarchyRole.find({ _id: { $in: reportsTo } });
      level = Math.max(...parentRoles.map(r => r.level)) + 1;
    }
    
    // Create role
    const role = new HierarchyRole({
      designationName,
      reportsTo: reportsTo || [],
      institute,
      hierarchyId: id,
      level,
      positionData: positionData || { x: 0, y: level * 150 },
      hasMultipleReporting: hasMultipleReporting || false,
      isTopLevel
    });
    
    // Check for circular dependencies
    if (!isTopLevel) {
      const wouldBeCircular = await role.wouldCreateCircularDependency(reportsTo);
      if (wouldBeCircular) {
        return res.status(400).json({ error: 'This would create a circular reporting structure' });
      }
    }
    
    await role.save();
    
    // Update hierarchy role count
    hierarchy.roleCount = await HierarchyRole.countDocuments({ hierarchyId: id });
    await hierarchy.save();
    
    const populatedRole = await HierarchyRole.findById(role._id)
      .populate('reportsTo', 'designationName');
    
    res.status(201).json({ role: populatedRole });
  } catch (error) {
    console.error('Error adding role:', error);
    res.status(500).json({ error: 'Failed to add role' });
  }
};

// Update role
export const updateRole = async (req, res) => {
  try {
    const { id, roleId } = req.params;
    const { designationName, reportsTo, institute, positionData, hasMultipleReporting } = req.body;
    
    const role = await HierarchyRole.findOne({ _id: roleId, hierarchyId: id });
    
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }
    
    // Check for circular dependencies if updating reportsTo
    if (reportsTo !== undefined && reportsTo.length > 0) {
      const wouldBeCircular = await role.wouldCreateCircularDependency(reportsTo);
      if (wouldBeCircular) {
        return res.status(400).json({ error: 'This would create a circular reporting structure' });
      }
    }
    
    // Update fields
    if (designationName) role.designationName = designationName;
    if (reportsTo !== undefined) {
      role.reportsTo = reportsTo;
      role.isTopLevel = reportsTo.length === 0;
      
      // Recalculate level
      if (reportsTo.length > 0) {
        const parentRoles = await HierarchyRole.find({ _id: { $in: reportsTo } });
        role.level = Math.max(...parentRoles.map(r => r.level)) + 1;
      } else {
        role.level = 0;
      }
    }
    if (institute) role.institute = institute;
    if (positionData) role.positionData = positionData;
    if (hasMultipleReporting !== undefined) role.hasMultipleReporting = hasMultipleReporting;
    
    await role.save();
    
    const populatedRole = await HierarchyRole.findById(role._id)
      .populate('reportsTo', 'designationName');
    
    res.json({ role: populatedRole });
  } catch (error) {
    console.error('Error updating role:', error);
    res.status(500).json({ error: 'Failed to update role' });
  }
};

// Delete role
export const deleteRole = async (req, res) => {
  try {
    const { id, roleId } = req.params;
    
    const role = await HierarchyRole.findOne({ _id: roleId, hierarchyId: id });
    
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }
    
    // Check if any roles report to this one
    const dependentRoles = await HierarchyRole.find({ reportsTo: roleId });
    
    if (dependentRoles.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete this role as other roles report to it',
        dependentRoles: dependentRoles.map(r => r.designationName)
      });
    }
    
    await role.deleteOne();
    
    // Update hierarchy role count
    const hierarchy = await Hierarchy.findById(id);
    hierarchy.roleCount = await HierarchyRole.countDocuments({ hierarchyId: id });
    await hierarchy.save();
    
    res.json({ message: 'Role deleted successfully' });
  } catch (error) {
    console.error('Error deleting role:', error);
    res.status(500).json({ error: 'Failed to delete role' });
  }
};

// Get default template
export const getDefaultTemplate = async (req, res) => {
  try {
    const { purpose } = req.query;
    
    // Return default template structure (VC, MD)
    const defaultTemplate = {
      purpose,
      roles: [
        {
          id: 'vc',
          designationName: 'Vice Chancellor',
          institute: 'GNIT',
          level: 0,
          reportsTo: [],
          isTopLevel: true,
          positionData: { x: 400, y: 50 }
        },
        {
          id: 'md',
          designationName: 'Managing Director',
          institute: 'GNIT',
          level: 1,
          reportsTo: ['vc'],
          isTopLevel: false,
          positionData: { x: 400, y: 200 }
        }
      ]
    };
    
    res.json({ template: defaultTemplate });
  } catch (error) {
    console.error('Error fetching template:', error);
    res.status(500).json({ error: 'Failed to fetch template' });
  }
};

// Save hierarchy as template
export const saveAsTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const { templateName } = req.body;
    
    const hierarchy = await Hierarchy.findById(id);
    
    if (!hierarchy) {
      return res.status(404).json({ error: 'Hierarchy not found' });
    }
    
    hierarchy.isTemplate = true;
    hierarchy.templateName = templateName || `${hierarchy.name} Template`;
    await hierarchy.save();
    
    res.json({ message: 'Hierarchy saved as template successfully', hierarchy });
  } catch (error) {
    console.error('Error saving as template:', error);
    res.status(500).json({ error: 'Failed to save as template' });
  }
};
