import mongoose from 'mongoose';

const employeeCreationLogSchema = new mongoose.Schema({
  employeeUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdByName: {
    type: String,
    required: true
  },
  username: {
    type: String,
    required: true
  },
  employeeId: {
    type: String,
    default: ''
  },
  role: {
    type: String,
    default: ''
  },
  institute: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institute'
  },
  branch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  },
  action: {
    type: String,
    enum: ['created', 'updated', 'deleted', 'reactivated'],
    default: 'created'
  }
}, {
  timestamps: true
});

// Index for faster queries
employeeCreationLogSchema.index({ createdBy: 1 });
employeeCreationLogSchema.index({ createdAt: -1 });

const EmployeeCreationLog = mongoose.model('EmployeeCreationLog', employeeCreationLogSchema);
export default EmployeeCreationLog;
