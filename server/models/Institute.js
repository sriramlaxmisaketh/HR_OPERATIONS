import mongoose from 'mongoose';

const instituteSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Institute name is required'],
    unique: true,
    trim: true
  },
  code: {
    type: String,
    required: [true, 'Institute code is required'],
    unique: true,
    uppercase: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['GNI', 'GNU', 'GNITC', 'GNIT', 'GNHMMCH'],
    required: [true, 'Institute type is required'],
    uppercase: true,
    trim: true
  },
  category: {
    type: String,
    enum: ['Teaching', 'Labs', 'Non-Teaching', 'Hospital', 'Support'],
    default: 'Teaching'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

const Institute = mongoose.model('Institute', instituteSchema);
export default Institute;
