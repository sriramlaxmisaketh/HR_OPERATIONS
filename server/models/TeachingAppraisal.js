import mongoose from 'mongoose';

const teachingAppraisalSchema = new mongoose.Schema({
  // Reference to employee profile
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmployeeProfile',
    required: true
  },

  // Reference to user for quick lookups
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Academic Year (e.g., "2024-25")
  academicYear: {
    type: String,
    required: true,
    trim: true
  },

  // ===== SECTION A: ADDITIONAL RESPONSIBILITIES (INSTITUTE LEVEL) =====
  // Max 10 Points total, Max 5 Credit points per semester
  sectionA: [{
    year: { type: String, trim: true, default: '' },
    semester: {
      type: String,
      enum: ['1', '2', ''],
      default: ''
    },
    activity: { type: String, trim: true, default: '' },
    criteria: { type: String, trim: true, default: '' },
    creditPointsFaculty: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    supportingDocIndex: { type: String, trim: true, default: '' },
    supportingDoc: { type: String, trim: true, default: '' },  // Cloudinary URL
    creditPointsAuthority: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    }
  }],

  // Average weightage calculated from Section A
  sectionAAverageWeightage: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  },

  // ===== SECTION B: ADDITIONAL RESPONSIBILITIES (DEPARTMENT LEVEL) =====
  // Max 10 Points total, Max 5 Credit points per semester
  sectionB: [{
    year: { type: String, trim: true, default: '' },
    semester: {
      type: String,
      enum: ['1', '2', ''],
      default: ''
    },
    activity: { type: String, trim: true, default: '' },
    criteria: { type: String, trim: true, default: '' },
    creditPointsFaculty: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    supportingDocIndex: { type: String, trim: true, default: '' },
    supportingDoc: { type: String, trim: true, default: '' },  // Cloudinary URL
    creditPointsAuthority: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    }
  }],

  // Average weightage calculated from Section B
  sectionBAverageWeightage: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  },

  // ===== ADDITIONAL SECTIONS WILL BE ADDED HERE =====
  // Section C, D, etc. to be added in future phases

  // ===== STATUS TRACKING =====
  status: {
    type: String,
    enum: ['draft', 'submitted', 'under_review', 'approved', 'rejected'],
    default: 'draft'
  },

  // Submission tracking
  submittedAt: { type: Date },

  // Review tracking
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: { type: Date },
  reviewComments: { type: String, trim: true, default: '' },

  // HR activation status (determines if form is unlocked)
  isUnlocked: {
    type: Boolean,
    default: false
  },
  unlockedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  unlockedAt: { type: Date }

}, {
  timestamps: true
});

// Compound index for efficient queries
teachingAppraisalSchema.index({ userId: 1, academicYear: 1 }, { unique: true });
teachingAppraisalSchema.index({ employeeId: 1 });
teachingAppraisalSchema.index({ status: 1 });

// Method to calculate Section A average weightage
teachingAppraisalSchema.methods.calculateSectionAAverage = function () {
  if (!this.sectionA || this.sectionA.length === 0) {
    this.sectionAAverageWeightage = 0;
    return 0;
  }

  // Sum up faculty credit points
  const totalPoints = this.sectionA.reduce((sum, entry) => {
    return sum + (entry.creditPointsFaculty || 0);
  }, 0);

  // Cap at max 10 points
  this.sectionAAverageWeightage = Math.min(totalPoints, 10);
  return this.sectionAAverageWeightage;
};

// Method to calculate Section B average weightage
teachingAppraisalSchema.methods.calculateSectionBAverage = function () {
  if (!this.sectionB || this.sectionB.length === 0) {
    this.sectionBAverageWeightage = 0;
    return 0;
  }

  // Sum up faculty credit points
  const totalPoints = this.sectionB.reduce((sum, entry) => {
    return sum + (entry.creditPointsFaculty || 0);
  }, 0);

  // Cap at max 10 points
  this.sectionBAverageWeightage = Math.min(totalPoints, 10);
  return this.sectionBAverageWeightage;
};

// Pre-save hook to calculate averages
teachingAppraisalSchema.pre('save', function (next) {
  this.calculateSectionAAverage();
  this.calculateSectionBAverage();
  next();
});

const TeachingAppraisal = mongoose.model('TeachingAppraisal', teachingAppraisalSchema);
export default TeachingAppraisal;
