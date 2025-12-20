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
    enum: ['GNI', 'GNU'],
    required: [true, 'Institute type is required'],
    uppercase: true,
    trim: true
  }
}, {
  timestamps: true
});

const Institute = mongoose.model('Institute', instituteSchema);
export default Institute;
