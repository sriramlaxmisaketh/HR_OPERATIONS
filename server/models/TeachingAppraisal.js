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
    supportingDoc: { type: String, trim: true, default: '' },
    creditPointsAuthority: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    isLocked: { type: Boolean, default: false }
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
    supportingDoc: { type: String, trim: true, default: '' },
    creditPointsAuthority: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    isLocked: { type: Boolean, default: false }
  }],

  // Average weightage calculated from Section B
  sectionBAverageWeightage: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  },

  // ===== SECTION 3: TEACHING PROCESS =====
  // Max 16 Points total
  section3: [{
    academicYear: { type: String, trim: true, required: true },
    courseName: { type: String, trim: true, uppercase: true, required: true },
    courseYear: { type: String, enum: ['I', 'II', 'III', 'IV', 'V', 'VI'], required: true },
    branch: { type: String, trim: true, uppercase: true, default: '' },
    semester: { type: String, enum: ['I', 'II'], required: true },
    section: { type: String, trim: true, uppercase: true, required: true },
    subjectCode: { type: String, trim: true, uppercase: true, required: true },
    subjectName: { type: String, trim: true, uppercase: true, required: true },
    scheduledClasses: { type: Number, min: 0, default: 0 },
    classesHeld: { type: Number, min: 0, default: 0 },
    creditPointsFaculty: { type: Number, min: 0, max: 8, default: 0 },
    supportingDocIndex: { type: String, trim: true, default: '' },
    supportingDoc: { type: String, trim: true, default: '' },
    creditPointsAuthority: { type: Number, min: 0, max: 8, default: 0 },
    isLocked: { type: Boolean, default: false }
  }],

  // Average weightage calculated from Section 3
  section3AverageWeightage: {
    type: Number,
    min: 0,
    max: 16,
    default: 0
  },

  // ===== ADDITIONAL SECTIONS WILL BE ADDED HERE =====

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

// Method to calculate Section 3 (Teaching Process) average weightage
teachingAppraisalSchema.methods.calculateSection3Average = function () {
  if (!this.section3 || this.section3.length === 0) {
    this.section3AverageWeightage = 0;
    return 0;
  }

  let totalPoints = 0;

  this.section3.forEach(row => {
    // Auto-calculate credit points
    let points = 0;
    if (row.scheduledClasses > 0) {
      // Calculation: Ratio of classes held vs scheduled. 
      // We multiply by a factor (e.g., 4) to assign weightage per subject?
      // Or simply sum the ratios?
      // Let's assume (Held/Scheduled) * 1 for now, as user didn't specify weight.
      // Wait, if total is max 16.
      // I will use (Classes Held / Scheduled Classes) * 1. 
      // This effectively treats each subject as 1 point max if fully attended?
      // That seems low for "16 points".
      // Maybe it's (Classes Held / Scheduled) * (16 / number of subjects)? No.
      // I will use a placeholder Factor of 4 per subject.
      points = (row.classesHeld / row.scheduledClasses) * 4;
    }
    row.creditPointsFaculty = parseFloat(points.toFixed(2));
    totalPoints += row.creditPointsFaculty;
  });

  // Cap at max 16 points
  this.section3AverageWeightage = Math.min(totalPoints, 16);
  return this.section3AverageWeightage;
};

// Pre-save hook to calculate averages
teachingAppraisalSchema.pre('save', function (next) {
  this.calculateSectionAAverage();
  this.calculateSectionBAverage();
  this.calculateSection3Average();
  next();
});

const TeachingAppraisal = mongoose.model('TeachingAppraisal', teachingAppraisalSchema);
export default TeachingAppraisal;
