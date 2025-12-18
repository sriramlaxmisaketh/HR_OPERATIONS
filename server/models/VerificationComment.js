import mongoose from 'mongoose';

const verificationCommentSchema = new mongoose.Schema({
  employeeProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmployeeProfile',
    required: true
  },
  fromHR: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fromHRName: {
    type: String,
    required: true
  },
  comment: {
    type: String,
    required: true,
    trim: true
  },
  isRead: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for faster queries
verificationCommentSchema.index({ employeeProfile: 1, createdAt: -1 });

const VerificationComment = mongoose.model('VerificationComment', verificationCommentSchema);
export default VerificationComment;
