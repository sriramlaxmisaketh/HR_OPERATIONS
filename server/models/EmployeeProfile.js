import mongoose from 'mongoose';

const employeeProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // ===== SECTION 1: BASIC INFO =====
  basicInfo: {
    empId: { type: String, trim: true, default: '' },
    salutation: { type: String, enum: ['Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Prof.', ''], default: '' },
    name: { type: String, trim: true, default: '' },
    surname: { type: String, trim: true, default: '' },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
    profilePicture: { type: String, default: '' }
  },

  // ===== SECTION 2: FAMILY DETAILS =====
  familyInfo: {
    fatherName: { type: String, trim: true, default: '' },
    motherName: { type: String, trim: true, default: '' },
    maritalStatus: { type: String, enum: ['Single', 'Married', 'Divorced', 'Widowed', ''], default: '' },
    spouseName: { type: String, trim: true, default: '' },
    weddingDate: { type: Date }
  },

  // ===== SECTION 3: HEALTH & IDENTITY =====
  identityInfo: {
    bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''], default: '' },
    aadhar: { type: String, trim: true, default: '' },
    pan: { type: String, trim: true, default: '' },
    voterId: { type: String, trim: true, default: '' },
    passport: { type: String, trim: true, default: '' },
    passportExpiry: { type: Date }
  },

  // ===== SECTION 4: CONTACT INFO =====
  contactInfo: {
    mobile: { type: String, trim: true, default: '' },
    alternateMobile: { type: String, trim: true, default: '' },
    personalEmail: { type: String, trim: true, lowercase: true, default: '' },
    officialEmail: { type: String, trim: true, lowercase: true, default: '' },
    emergencyContact: { type: String, trim: true, default: '' },
    emergencyContactName: { type: String, trim: true, default: '' },
    emergencyContactRelation: { type: String, trim: true, default: '' }
  },

  // ===== SECTION 5: ADDRESS =====
  addressInfo: {
    presentAddress: { type: String, trim: true, default: '' },
    presentCity: { type: String, trim: true, default: '' },
    presentState: { type: String, trim: true, default: '' },
    presentPincode: { type: String, trim: true, default: '' },
    permanentAddress: { type: String, trim: true, default: '' },
    permanentCity: { type: String, trim: true, default: '' },
    permanentState: { type: String, trim: true, default: '' },
    permanentPincode: { type: String, trim: true, default: '' },
    isSameAsPresent: { type: Boolean, default: false }
  },

  // ===== SECTION 6: PROFESSIONAL INFO =====
  professionalInfo: {
    doj: { type: Date },
    physicalDoj: { type: Date },
    departmentName: { type: String, trim: true, default: '' },
    workingDepartment: { type: String, trim: true, default: '' },
    teachingFor: { type: String, enum: ['UG', 'PG', 'Both', ''], default: '' },
    designation: { type: String, trim: true, default: '' },
    workingDesignation: { type: String, trim: true, default: '' },
    scmRatification: { type: String, trim: true, default: '' },
    employeeCategory: { type: String, enum: ['Teaching', 'Technical', 'IT Services', 'Non Teaching', ''], default: '' },
    yearsOfExperience: { type: Number, default: 0 },
    serviceBreakYears: { type: Number, default: 0 },
    reportingToPosition: { type: String, trim: true, default: '' },
    reportingToName: { type: String, trim: true, default: '' },
    employmentStatus: { type: String, enum: ['Active', 'Inactive', ''], default: 'Active' }
  },

  // ===== SECTION 7: SALARY & BENEFITS =====
  salaryInfo: {
    grossSalary: { type: Number, default: 0 },
    otherAllowances: { type: Number, default: 0 },
    hasTransport: { type: Boolean, default: false },
    transportDetails: { type: String, trim: true, default: '' },
    hasAccommodation: { type: Boolean, default: false },
    accommodationDetails: { type: String, trim: true, default: '' }
  },

  // ===== SECTION 8: EDUCATION - MATRICULATION =====
  educationMatriculation: {
    schoolName: { type: String, trim: true, default: '' },
    board: { type: String, trim: true, default: '' },
    yearOfPassing: { type: String, trim: true, default: '' },
    gradingType: { type: String, enum: ['', 'Percentage', 'CGPA'], default: '' },
    maxPercentage: { type: Number },
    obtainedPercentage: { type: Number },
    maxCgpa: { type: Number },
    obtainedCgpa: { type: Number },
    hallTicketNo: { type: String, trim: true, default: '' },
    subjects: { type: String, trim: true, default: '' }
  },

  // ===== SECTION 9: EDUCATION - INTERMEDIATE =====
  educationIntermediate: {
    educationType: { type: String, trim: true, default: '' },
    collegeName: { type: String, trim: true, default: '' },
    board: { type: String, trim: true, default: '' },
    stream: { type: String, trim: true, default: '' },
    yearOfPassing: { type: String, trim: true, default: '' },
    gradingType: { type: String, enum: ['', 'Percentage', 'CGPA'], default: '' },
    maxPercentage: { type: Number },
    obtainedPercentage: { type: Number },
    maxCgpa: { type: Number },
    obtainedCgpa: { type: Number },
    hallTicketNo: { type: String, trim: true, default: '' }
  },

  // ===== SECTION 10: EDUCATION - UG (Array for multiple qualifications) =====
  educationUG: [{
    collegeName: { type: String, trim: true, default: '' },
    university: { type: String, trim: true, default: '' },
    degree: { type: String, trim: true, default: '' },
    specialization: { type: String, trim: true, default: '' },
    yearOfPassing: { type: String, trim: true, default: '' },
    gradingType: { type: String, enum: ['', 'Percentage', 'CGPA'], default: '' },
    maxPercentage: { type: Number },
    obtainedPercentage: { type: Number },
    maxCgpa: { type: Number },
    obtainedCgpa: { type: Number },
    hallTicketNo: { type: String, trim: true, default: '' },
    degreeCertificate: { type: String, default: '' },
    consolidatedMarks: { type: String, default: '' }
  }],

  // ===== SECTION 11: EDUCATION - PG (Array for multiple qualifications) =====
  educationPG: [{
    collegeName: { type: String, trim: true, default: '' },
    university: { type: String, trim: true, default: '' },
    degree: { type: String, trim: true, default: '' },
    specialization: { type: String, trim: true, default: '' },
    yearOfPassing: { type: String, trim: true, default: '' },
    gradingType: { type: String, enum: ['', 'Percentage', 'CGPA'], default: '' },
    maxPercentage: { type: Number },
    obtainedPercentage: { type: Number },
    maxCgpa: { type: Number },
    obtainedCgpa: { type: Number },
    hallTicketNo: { type: String, trim: true, default: '' },
    degreeCertificate: { type: String, default: '' },
    consolidatedMarks: { type: String, default: '' }
  }],

  // ===== SECTION 12: EDUCATION - PHD (Array for multiple qualifications) =====
  educationPhD: [{
    university: { type: String, trim: true, default: '' },
    topic: { type: String, trim: true, default: '' },
    yearOfCompletion: { type: String, trim: true, default: '' },
    guideName: { type: String, trim: true, default: '' },
    phdCertificate: { type: String, default: '' },
    thesis: { type: String, default: '' }
  }],

  // ===== SECTION 13: CERTIFICATIONS =====
  certifications: {
    netSetSlet: { type: String, trim: true, default: '' },
    netSetSletYear: { type: String, trim: true, default: '' },
    netSetCertificate: { type: String, default: '' },
    gate: { type: String, trim: true, default: '' },
    gateYear: { type: String, trim: true, default: '' },
    gateCertificate: { type: String, default: '' },
    nptelCourses: [{
      name: { type: String, trim: true, default: '' },
      certificate: { type: String, default: '' }
    }],
    additionalCourses: [{
      name: { type: String, trim: true, default: '' },
      certificate: { type: String, default: '' }
    }],
    highestQualification: { type: String, trim: true, default: '' }
  },


  // ===== SECTION 14: ACADEMIC OUTPUT =====
  academicOutput: {
    noOfPublications: { type: Number, default: 0 },
    publicationDetails: { type: String, trim: true, default: '' },
    noOfBooksPublished: { type: Number, default: 0 },
    bookDetails: { type: String, trim: true, default: '' },
    noOfPatents: { type: Number, default: 0 },
    patentDetails: { type: String, trim: true, default: '' },
    noOfUGProjectsGuided: { type: Number, default: 0 },
    noOfPGProjectsGuided: { type: Number, default: 0 },
    noOfPhDScholars: { type: Number, default: 0 }
  },

  // ===== SECTION 15: STATUTORY INFO =====
  statutoryInfo: {
    pfNo: { type: String, trim: true, default: '' },
    pfUanNo: { type: String, trim: true, default: '' },
    esiNo: { type: String, trim: true, default: '' }
  },

  // ===== SECTION 16: BANK DETAILS =====
  bankInfo: {
    bankName: { type: String, trim: true, default: '' },
    branchName: { type: String, trim: true, default: '' },
    accountNo: { type: String, trim: true, default: '' },
    ifscCode: { type: String, trim: true, default: '' }
  },

  // ===== SECTION 17: REGISTRATION IDs =====
  registrationIds: {
    showJntuh: { type: Boolean, default: false },
    jntuhRegId: { type: String, trim: true, default: '' },
    jntuhProof: { type: String, default: '' },
    showAicte: { type: Boolean, default: false },
    aicteRegId: { type: String, trim: true, default: '' },
    aicteProof: { type: String, default: '' }
  },

  // ===== SECTION 18: NOMINEE & DEPENDENTS =====
  nomineeInfo: {
    nomineeName: { type: String, trim: true, default: '' },
    nomineeRelationship: { type: String, trim: true, default: '' },
    nomineeContact: { type: String, trim: true, default: '' },
    dependentsData: { type: String, trim: true, default: '' }
  },

  // ===== VERIFICATION STATUS (Keep existing) =====
  verificationStatus: {
    status: {
      type: String,
      enum: ['pending_details', 'submitted', 'verified', 'needs_revision'],
      default: 'pending_details'
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    verifiedAt: { type: Date },
    lastSubmittedAt: { type: Date }
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // ===== UPLOADED DOCUMENTS (Cloudinary URLs) =====
  documents: {
    aadhar: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    },
    pan: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    },
    voterId: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    },
    passport: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    }
  },

  // ===== UPLOADED CERTIFICATES (Cloudinary URLs) =====
  certificates: {
    matriculation: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    },
    intermediate: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    },
    ug: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    },
    pg: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    },
    phd: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    },
    experience: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    },
    other: {
      url: { type: String, default: '' },
      uploadedAt: { type: Date }
    }
  },

  // Legacy fields for backward compatibility
  personalInfo: {
    fullName: { type: String, trim: true, default: '' },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    address: { type: String, trim: true, default: '' },
    emergencyContact: { type: String, trim: true, default: '' },
    profilePicture: { type: String, default: '' }
  }
}, {
  timestamps: true
});

// Index for faster queries
employeeProfileSchema.index({ 'verificationStatus.status': 1 });
employeeProfileSchema.index({ createdBy: 1 });
employeeProfileSchema.index({ 'basicInfo.empId': 1 });

const EmployeeProfile = mongoose.model('EmployeeProfile', employeeProfileSchema);
export default EmployeeProfile;
