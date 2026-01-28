import mongoose from 'mongoose';

const hierarchySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  purpose: {
    type: String,
    required: true,
    enum: ['appraisal', 'reporting']
  },
  version: {
    type: Number,
    default: 1
  },
  // Reference to previous version if this is a new version
  previousVersion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hierarchy',
    default: null
  },
  isActive: {
    type: Boolean,
    default: false
  },
  isTemplate: {
    type: Boolean,
    default: false
  },
  // Template metadata
  templateName: {
    type: String,
    default: null
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Store role count for quick reference
  roleCount: {
    type: Number,
    default: 0
  },
  // Metadata
  description: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Index for quick lookup of active hierarchies by purpose
hierarchySchema.index({ purpose: 1, isActive: 1 });
hierarchySchema.index({ isTemplate: 1 });

// Virtual to get all roles in this hierarchy
hierarchySchema.virtual('roles', {
  ref: 'HierarchyRole',
  localField: '_id',
  foreignField: 'hierarchyId'
});

// Method to activate this hierarchy (deactivate others with same purpose)
hierarchySchema.methods.activate = async function() {
  // Deactivate all other hierarchies with the same purpose
  await this.model('Hierarchy').updateMany(
    { purpose: this.purpose, _id: { $ne: this._id } },
    { isActive: false }
  );
  
  // Activate this one
  this.isActive = true;
  await this.save();
};

// Method to create a new version
hierarchySchema.methods.createNewVersion = async function() {
  // Use mongoose.model instead of require to avoid circular dependency
  const HierarchyRole = mongoose.model('HierarchyRole');
  
  // Create new hierarchy document
  const newHierarchy = new this.constructor({
    name: this.name,
    purpose: this.purpose,
    version: this.version + 1,
    previousVersion: this._id,
    isActive: false,
    createdBy: this.createdBy,
    description: this.description
  });
  
  await newHierarchy.save();
  
  // Copy all roles
  const oldRoles = await HierarchyRole.find({ hierarchyId: this._id });
  const roleIdMap = new Map(); // Map old role IDs to new role IDs
  
  // First pass: create all roles
  for (const oldRole of oldRoles) {
    const newRole = new HierarchyRole({
      designationName: oldRole.designationName,
      institute: oldRole.institute,
      hierarchyId: newHierarchy._id,
      level: oldRole.level,
      positionData: oldRole.positionData,
      hasMultipleReporting: oldRole.hasMultipleReporting,
      isTopLevel: oldRole.isTopLevel,
      reportsTo: [] // Will be set in second pass
    });
    
    await newRole.save();
    roleIdMap.set(oldRole._id.toString(), newRole._id);
  }
  
  // Second pass: update reportsTo references
  for (const oldRole of oldRoles) {
    const newRoleId = roleIdMap.get(oldRole._id.toString());
    const newRole = await HierarchyRole.findById(newRoleId);
    
    if (oldRole.reportsTo && oldRole.reportsTo.length > 0) {
      newRole.reportsTo = oldRole.reportsTo.map(oldReportId => 
        roleIdMap.get(oldReportId.toString())
      ).filter(id => id); // Filter out any undefined mappings
      
      await newRole.save();
    }
  }
  
  // Update role count
  newHierarchy.roleCount = oldRoles.length;
  await newHierarchy.save();
  
  return newHierarchy;
};

export default mongoose.model('Hierarchy', hierarchySchema);
