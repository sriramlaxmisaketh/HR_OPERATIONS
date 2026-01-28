import mongoose from 'mongoose';

const hierarchyRoleSchema = new mongoose.Schema({
  designationName: {
    type: String,
    required: true,
    trim: true
  },
  reportsTo: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HierarchyRole'
  }],
  institute: {
    type: String,
    required: true,
    enum: ['GNIT', 'GNITC', 'All']
  },
  hierarchyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hierarchy',
    required: true
  },
  level: {
    type: Number,
    default: 0
  },
  // Position data for React Flow visual editor
  positionData: {
    x: {
      type: Number,
      default: 0
    },
    y: {
      type: Number,
      default: 0
    }
  },
  // Additional metadata
  hasMultipleReporting: {
    type: Boolean,
    default: false
  },
  isTopLevel: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Virtual to get roles that report to this role
hierarchyRoleSchema.virtual('subordinates', {
  ref: 'HierarchyRole',
  localField: '_id',
  foreignField: 'reportsTo'
});

// Method to check for circular dependencies
hierarchyRoleSchema.methods.wouldCreateCircularDependency = async function(newReportToIds) {
  const visited = new Set();
  const queue = [...newReportToIds];
  
  while (queue.length > 0) {
    const currentId = queue.shift();
    
    // If we've reached ourselves, it's circular
    if (currentId.toString() === this._id.toString()) {
      return true;
    }
    
    // Skip if already visited
    if (visited.has(currentId.toString())) {
      continue;
    }
    
    visited.add(currentId.toString());
    
    // Get the role and add its reportsTo to the queue
    const role = await this.model('HierarchyRole').findById(currentId);
    if (role && role.reportsTo) {
      queue.push(...role.reportsTo);
    }
  }
  
  return false;
};

export default mongoose.model('HierarchyRole', hierarchyRoleSchema);
