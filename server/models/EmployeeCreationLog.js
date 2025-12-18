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
  action: {
    type: String,
    enum: ['created', 'deleted'],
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
