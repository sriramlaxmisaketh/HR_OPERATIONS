import mongoose from 'mongoose';

const branchSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Branch name is required'],
    trim: true
  },
  code: {
    type: String,
    required: [true, 'Branch code is required'],
    uppercase: true,
    trim: true
  },
  institute: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institute',
    required: [true, 'Institute is required']
  },
  category: {
    type: String,
    enum: ['Teaching', 'Labs', 'Non-Teaching', 'Support', 'Hospital'],
    default: 'Teaching'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

const Branch = mongoose.model('Branch', branchSchema);
export default Branch;
