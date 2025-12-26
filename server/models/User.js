import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6
  },
  role: {
    type: String,
    required: [true, 'Role is required'],
    enum: ['Management', 'HR', 'Director', 'HOD', 'R&D', 'Exam Cell', 'IQAC', 'Employee', 'General Administration']
  },
  subRole: {
    type: String,
    enum: ['', 'VC', 'MD', 'JD', 'GM', 'AGM', 'Associate Director', 'Assistant Director', 'Placement', 'Hostel', 'Security', 'Transport', 'Attender'],
    default: ''
  },
  branch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: function () {
      return ['HOD', 'Employee'].includes(this.role);
    }
  },
  institute: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institute',
    required: function () {
      return ['HOD', 'Employee', 'Director'].includes(this.role);
    }
  },
  isFirstLogin: {
    type: Boolean,
    default: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
