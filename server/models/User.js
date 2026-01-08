import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    // Note: No lowercase transformation - preserve original case
    // No unique constraint - we now use Employee ID for login
    validate: {
      validator: function (v) {
        // Allow only letters (including accented), spaces, and common name characters 
        // like hyphens, apostrophes, and periods (for titles like Mr., Mrs., Ms., Dr.)
        // Reject numbers and special symbols
        return /^[A-Za-zÀ-ÖØ-öø-ÿ\s'.-]+$/.test(v);
      },
      message: 'Name can only contain letters, spaces, and common punctuation (hyphens, periods), no numbers or special symbols'
    }
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6
  },
  role: {
    type: String,
    required: [true, 'Role is required'],
    trim: true
    // Note: Enum removed to allow dynamic custom roles created by HR
    // Validation happens at application level against RolePriority collection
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
