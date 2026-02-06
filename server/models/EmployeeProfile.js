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
    caste: { type: String, trim: true, default: '' },
    religion: { type: String, trim: true, default: '' },
    nationality: { type: String, trim: true, default: 'Indian' },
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
    reportingTo: {
      type: String,
      trim: true,
      default: ''
    },
    reportingToPosition: {
      type: String,
      trim: true,
      default: ''
    },
    reportingToName: { type: String, trim: true, default: '' },
    employmentStatus: { type: String, enum: ['Active', 'Inactive', ''], default: 'Active' },
    expectedAppraisalDate: { type: Date }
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

  // ===== SECTION 7.1: PROFESSIONAL EXPERIENCE (New) =====
  professionalExperience: [{
    organizationName: { type: String, trim: true, default: '' },
    designation: { type: String, trim: true, default: '' },
    fromDate: { type: Date },
    toDate: { type: Date },
    totalYears: { type: Number, default: 0 },
    experienceType: { type: String, enum: ['Industry', 'Teaching', 'Research', ''], default: '' },
    responsibilities: { type: String, trim: true, default: '' },
    experienceCertificate: { type: String, default: '' }
  }],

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

  // ===== SECTION 12.5: EDUCATION - POST-DOCTORAL =====
  educationPostDoc: [{
    university: { type: String, trim: true, default: '' },
    researchArea: { type: String, trim: true, default: '' },
    yearOfCompletion: { type: String, trim: true, default: '' },
    postDocMentor: { type: String, trim: true, default: '' },
    postDocCertificate: { type: String, default: '' },
    researchDocument: { type: String, default: '' }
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
      credits: { type: Number, default: 0 },
      certificate: { type: String, default: '' }
    }],
    additionalCourses: [{
      name: { type: String, trim: true, default: '' },
      credits: { type: Number, default: 0 },
      certificate: { type: String, default: '' }
    }],
    highestQualification: { type: String, trim: true, default: '' }
  },


  // ===== SECTION 14: R&D CONTRIBUTIONS (New) =====

  // 1. Journal Articles
  journalArticles: [{
    typeOfPublication: { type: String, enum: ['Journal Article', 'Conference Proceeding', 'Book Chapter', ''], default: '' },
    articleType: { type: String, enum: ['National', 'International', ''], default: '' },
    numberOfAuthors: { type: Number },
    authorNames: [{ type: String, trim: true }],
    authorPosition: { type: String, trim: true, default: '' },
    journalName: { type: String, trim: true, default: '' },
    indexing: { type: String, enum: ['SCI', 'SCIE', 'ESCI', 'WOS', 'Scopus', 'Peer Reviewed', 'Other', ''], default: '' },
    publicationYear: { type: String, trim: true, default: '' },
    issnNo: { type: String, trim: true, default: '' },
    volumeNumber: { type: String, trim: true, default: '' },
    issueNumber: { type: String, trim: true, default: '' },
    pagesFrom: { type: Number },
    pagesTo: { type: Number },
    articleLink: { type: String, trim: true, default: '' },
    proofOfPublication: { type: String, default: '' },
    additionalInfo: { type: String, trim: true, default: '' },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' }
  }],

  // 2. Patents
  patents: [{
    patentTitle: { type: String, trim: true, default: '' },
    patentType: { type: String, enum: ['National', 'International', ''], default: '' },
    countryName: { type: String, trim: true, default: '' },
    applicationNumber: { type: String, trim: true, default: '' },
    filingDate: { type: Date },
    publicationDate: { type: Date },
    publishedJournalNumber: { type: String, trim: true, default: '' },
    patentWebLink: { type: String, trim: true, default: '' },
    additionalInfo: { type: String, trim: true, default: '' },
    proofDocument: { type: String, default: '' },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' }
  }],

  // 3. Books
  books: [{
    bookTitle: { type: String, trim: true, default: '' },
    isCorrespondingAuthor: { type: String, enum: ['Yes', 'No', ''], default: '' },
    numberOfAuthors: { type: Number },
    authorNames: [{ type: String, trim: true }],
    publishType: { type: String, enum: ['National', 'International', ''], default: '' },
    publisherName: { type: String, trim: true, default: '' },
    isbnNumber: { type: String, trim: true, default: '' },
    publicationYear: { type: String, trim: true, default: '' },
    bookLink: { type: String, trim: true, default: '' },
    proofDocument: { type: String, default: '' },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' }
  }],

  // 4. Grants & Funded Projects
  grants: [{
    projectTitle: { type: String, trim: true, default: '' },
    grantType: { type: String, enum: ['Government', 'Industry', 'Internal', 'Other', ''], default: '' },
    fundingAgency: { type: String, trim: true, default: '' },
    sanctionedAmount: { type: Number, default: 0 },
    projectDurationFrom: { type: Date },
    projectDurationTo: { type: Date },
    role: { type: String, enum: ['Principal Investigator', 'Co-Investigator', 'Other', ''], default: '' },
    projectStatus: { type: String, enum: ['Ongoing', 'Completed', ''], default: '' },
    proofDocument: { type: String, default: '' },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' }
  }],

  // 5. Consultancy
  consultancy: [{
    projectTitle: { type: String, trim: true, default: '' },
    organizationName: { type: String, trim: true, default: '' },
    consultancyAmount: { type: Number, default: 0 },
    durationFrom: { type: Date },
    durationTo: { type: Date },
    proofDocument: { type: String, default: '' },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' }
  }],

  // 6. MOOCs/Certifications
  moocsCertifications: [{
    courseName: { type: String, trim: true, default: '' },
    platform: { type: String, trim: true, default: '' },
    completionDate: { type: Date },
    certificateLink: { type: String, trim: true, default: '' },
    certificate: { type: String, default: '' },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' }
  }],

  // 7. Participations (Conferences, Workshops, FDPs)
  participations: [{
    eventType: { type: String, enum: ['Conference', 'Workshop', 'FDP', 'Seminar', 'Webinar', ''], default: '' },
    eventScope: { type: String, enum: ['National', 'International', ''], default: '' },
    eventTitle: { type: String, trim: true, default: '' },
    organizerName: { type: String, trim: true, default: '' },
    eventDate: { type: Date },
    attendanceType: { type: String, enum: ['Online', 'Offline', ''], default: '' },
    location: { type: String, trim: true, default: '' },
    roleInEvent: { type: String, enum: ['Presenter', 'Participant', 'Organizer', ''], default: '' },
    certificate: { type: String, default: '' },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' }
  }],


  // ===== SECTION 15 (Old 14): ACADEMIC OUTPUT (Legacy - Keeping for compatibility but deprecated) =====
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

  // ===== SECTION 16 (Old 15): STATUTORY INFO =====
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

  // ===== APPRAISAL STATUS =====
  appraisalStatus: {
    isActive: { type: Boolean, default: false },
    activatedAt: { type: Date },
    activatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    deadline: { type: Date }, // 15 days from activation
    status: {
      type: String,
      enum: ['pending', 'active', 'submitted', 'in_review', 'completed', 'closed_missed'],
      default: 'pending'
    },
    submittedAt: { type: Date },
    completedAt: { type: Date },
    closedAt: { type: Date },
    earlyActivationReason: { type: String },
    autoActivated: { type: Boolean, default: false }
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
