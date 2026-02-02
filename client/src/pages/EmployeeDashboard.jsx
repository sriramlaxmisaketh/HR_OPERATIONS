import { useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { useNavigate, useLocation } from 'react-router-dom';
import { profileAPI, uploadAPI, validators, appraisalAPI } from '../services/api';
import TeachingAppraisal from '../components/TeachingAppraisal';
import CustomDatePicker from '../components/CustomDatePicker';
import EmployeeLayout from '../components/EmployeeLayout';
import HODLayout from '../components/HODLayout';
import { UserIcon, GraduationIcon, BriefcaseIcon, ResearchIcon, BankIcon, HomeIcon, LogoutIcon, ChevronDownIcon, SaveIcon, SendIcon, EyeIcon, UploadIcon, PlusIcon, TrashIcon, HelpIcon, CheckCircleIcon, DocumentIcon, ClipboardIcon, AlertIcon, CheckIcon } from '../components/icons/Icons';
import './EmployeeDashboard.css';

// Define FormSection outside main component to prevent recreation on every render
// This is CRITICAL for input focus stability
const FormSection = ({ id, title, icon, children, expandedSections, toggleSection, visible = true }) => {
  if (!visible) return null;
  return (
    <section className="form-section">
      <div className="section-header" onClick={(e) => { e.preventDefault(); toggleSection(id); }}>
        <h2><span className="section-icon">{icon}</span> {title}</h2>
        <button type="button" className={`section-toggle ${expandedSections[id] ? 'open' : ''}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>
      <div className={`section-content ${expandedSections[id] ? '' : 'collapsed'}`}>
        {expandedSections[id] && <div className="form-grid">{children}</div>}
      </div>
    </section>
  );
};

const FileUploadFieldComponent = ({ id, label, currentUrl, onUpload, onView, isUploading, disabled, helperText, accept }) => (
  <div className="form-group">
    <label>{label}</label>
    <div className="file-upload-container">
      <input
        type="file"
        id={id}
        accept={accept || "image/*,.pdf"}
        onChange={(e) => onUpload(e.target.files[0])}
        disabled={disabled}
        style={{ display: 'none' }}
      />
      <label htmlFor={id} className={`file-upload-btn ${currentUrl ? 'has-file' : ''}`}>
        {isUploading ? '⏳ Uploading...' : currentUrl ? '✅ Re-upload' : '📤 Upload'}
      </label>
      {currentUrl && (
        <button
          type="button"
          onClick={() => onView(currentUrl)}
          className="view-file-btn"
        >
          👁️ View
        </button>
      )}
    </div>
    {helperText && <small className="file-helper-text" style={{ display: 'block', marginTop: '4px', color: '#6b7280', fontSize: '0.75rem' }}>{helperText}</small>}
  </div>
);

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('profile');
  const [showAppraisal, setShowAppraisal] = useState(false);
  const [appraisalInfo, setAppraisalInfo] = useState({ isActive: false, employeeInfo: null });
  const [validationErrors, setValidationErrors] = useState({});
  const [autoSaveStatus, setAutoSaveStatus] = useState(''); // 'saving', 'saved', 'error'
  const autoSaveTimeoutRef = useRef(null);
  const isInitialLoad = useRef(true);

  // Profile state
  const [profile, setProfile] = useState(null);
  const [comments, setComments] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Documents and certificates state
  const [documents, setDocuments] = useState({ aadhar: null, pan: null, voterId: null, passport: null, passbook: null });
  const [certificates, setCertificates] = useState({
    matriculation: null,
    intermediate: null,
    // UG semester-wise + degree
    ugSem1: null, ugSem2: null, ugSem3: null, ugSem4: null, ugSem5: null, ugSem6: null, ugSem7: null, ugSem8: null,
    ugDegree: null, ugConsolidated: null,
    // PG semester-wise + degree
    pgSem1: null, pgSem2: null, pgSem3: null, pgSem4: null,
    pgDegree: null, pgConsolidated: null,
    // PhD
    phdCertificate: null, phdThesis: null,
    // Certifications
    netSet: null, gate: null, otherCert: null,
    experience: null
  });

  // Preview modal state
  const [showPreview, setShowPreview] = useState(false);
  const [viewingFile, setViewingFile] = useState(null); // State for file viewer
  const [formErrors, setFormErrors] = useState([]);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);



  // File Upload Component Wrapper
  const FileUploadField = ({ type, fileType, label, currentUrl, disabled }) => {
    // Use passed disabled prop if available, otherwise default to strict isEditable check
    const isDisabled = disabled !== undefined ? disabled : !isEditable();
    
    // Determine accepted types and helper text based on file type
    const isProfilePic = fileType === 'profilePicture';
    const accept = isProfilePic ? "image/jpeg, image/png, image/jpg" : "application/pdf, image/jpeg, image/png, image/jpg";
    const helperText = isProfilePic 
      ? "Accepted formats: JPEG, JPG, PNG only." 
      : "Accepted formats: PDF, JPEG, JPG, PNG.";

    return (
      <FileUploadFieldComponent
        id={`${type}_${fileType}`}
        label={label}
        currentUrl={currentUrl}
        onUpload={(file) => handleFileUpload(type, fileType, file)}
        onView={setViewingFile}
        isUploading={uploading[`${type}_${fileType}`]}
        disabled={isDisabled || uploading[`${type}_${fileType}`]}
        helperText={helperText}
        accept={accept}
      />
    );
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    basicInfo: true,
    familyInfo: true,
    identityInfo: false,
    contactInfo: true,
    addressInfo: false,
    educationMatriculation: false,
    educationIntermediate: false,
    educationUG: false,
    educationPG: false,
    educationPhD: false,
    educationPostDoc: false,
    certifications: false,
    professionalInfo: false,
    salaryInfo: false,
    professionalExperience: false,
    journalArticles: false,
    patents: false,
    books: false,
    grants: false,
    consultancy: false,
    moocsCertifications: false,
    participations: false,
    statutoryInfo: false,
    bankInfo: false,
    nomineeInfo: false
  });

  // Wizard Step Configuration
  const [currentStep, setCurrentStep] = useState(1);
  const wizardSteps = [
    { step: 1, title: 'Personal Info', icon: UserIcon, sections: ['basicInfo', 'familyInfo', 'identityInfo', 'contactInfo', 'addressInfo'] },
    { step: 2, title: 'Education', icon: GraduationIcon, sections: ['educationMatriculation', 'educationIntermediate', 'educationUG', 'educationPG', 'educationPhD', 'educationPostDoc', 'certifications'] },
    { step: 3, title: 'Professional & Experience', icon: BriefcaseIcon, sections: ['professionalInfo', 'salaryInfo', 'professionalExperience'] },
    { step: 4, title: 'R&D Contributions', icon: ResearchIcon, sections: ['journalArticles', 'patents', 'books', 'grants', 'consultancy', 'participations'] },
    { step: 5, title: 'Bank & Nominee', icon: BankIcon, sections: ['statutoryInfo', 'bankInfo', 'nomineeInfo'] }
  ];
  const totalSteps = wizardSteps.length;

  const goToStep = (step) => {
    if (step >= 1 && step <= totalSteps) {
      setCurrentStep(step);
      // Expand sections for current step
      const currentStepSections = wizardSteps.find(s => s.step === step)?.sections || [];
      setExpandedSections(prev => {
        const newState = {};
        Object.keys(prev).forEach(key => { newState[key] = currentStepSections.includes(key); });
        return newState;
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const nextStep = () => goToStep(currentStep + 1);
  const prevStep = () => goToStep(currentStep - 1);
  const getStepProgress = () => Math.round((currentStep / totalSteps) * 100);

  // Check if a section should be shown based on current step
  const shouldShowSection = (sectionId) => {
    const currentStepConfig = wizardSteps.find(s => s.step === currentStep);
    return currentStepConfig?.sections.includes(sectionId) || false;
  };

  // Form state - all 18 sections
  const [formData, setFormData] = useState({
    basicInfo: {
      empId: '', salutation: '', name: '', surname: '', dateOfBirth: '', gender: '', profilePicture: ''
    },
    familyInfo: {
      fatherName: '', motherName: '', maritalStatus: '', spouseName: '', weddingDate: ''
    },
    identityInfo: {
      bloodGroup: '', caste: '', religion: '', nationality: 'Indian', aadhar: '', pan: '', voterId: '', passport: '', passportExpiry: ''
    },
    contactInfo: {
      mobile: '', alternateMobile: '', personalEmail: '', officialEmail: '',
      emergencyContact: '', emergencyContactName: '', emergencyContactRelation: ''
    },
    addressInfo: {
      presentAddress: '', presentCity: '', presentState: '', presentPincode: '',
      permanentAddress: '', permanentCity: '', permanentState: '', permanentPincode: '', isSameAsPresent: false
    },
    professionalInfo: {
      doj: '', physicalDoj: '', departmentName: '', workingDepartment: '', teachingFor: '',
      designation: '', workingDesignation: '', scmRatification: '', employeeCategory: '',
      yearsOfExperience: '', serviceBreakYears: '', reportingToPosition: '', reportingToName: '', employmentStatus: 'Active'
    },
    salaryInfo: {
      grossSalary: '', otherAllowances: '', hasTransport: false, transportDetails: '',
      hasAccommodation: false, accommodationDetails: ''
    },
    educationMatriculation: {
      schoolName: '', board: '', yearOfPassing: '',
      gradingType: '', maxPercentage: '', obtainedPercentage: '', maxCgpa: '', obtainedCgpa: '',
      hallTicketNo: '', subjects: ''
    },
    educationIntermediate: {
      educationType: '', collegeName: '', board: '', stream: '', yearOfPassing: '',
      gradingType: '', maxPercentage: '', obtainedPercentage: '', maxCgpa: '', obtainedCgpa: '',
      hallTicketNo: ''
    },
    // Array-based education - allows multiple entries
    educationUG: [{
      collegeName: '', university: '', degree: '', specialization: '', yearOfPassing: '',
      gradingType: '', maxPercentage: '', obtainedPercentage: '', maxCgpa: '', obtainedCgpa: '',
      hallTicketNo: '', degreeCertificate: null, consolidatedMarks: null
    }],
    educationPG: [{
      collegeName: '', university: '', degree: '', specialization: '', yearOfPassing: '',
      gradingType: '', maxPercentage: '', obtainedPercentage: '', maxCgpa: '', obtainedCgpa: '',
      hallTicketNo: '', degreeCertificate: null, consolidatedMarks: null
    }],
    educationPhD: [{
      university: '', topic: '', yearOfCompletion: '', guideName: '',
      phdCertificate: null, thesis: null
    }],
    // Post-Doctoral Education
    educationPostDoc: [{
      university: '', researchArea: '', yearOfCompletion: '', postDocMentor: '',
      postDocCertificate: null, researchDocument: null
    }],
    // Dynamic certifications structure
    certifications: {
      netSetSlet: '', netSetSletYear: '', netSetCertificate: null,
      gate: '', gateYear: '', gateCertificate: null,
      nptelCount: '',
      nptelCourses: [],
      additionalCourses: [],
      highestQualification: ''
    },
    // Professional Experience
    professionalExperience: [{
      organizationName: '', designation: '', fromDate: '', toDate: '', totalYears: '',
      experienceType: '', responsibilities: '', experienceCertificate: null
    }],
    // R&D Sections - Start empty, user adds entries via Add button
    journalArticles: [],
    patents: [],
    books: [],
    grants: [],
    consultancy: [],
    moocsCertifications: [],
    participations: [],
    academicOutput: { // Keeping for legacy safety
      noOfPublications: '', publicationDetails: '', noOfBooksPublished: '', bookDetails: '',
      noOfPatents: '', patentDetails: '', noOfUGProjectsGuided: '', noOfPGProjectsGuided: '', noOfPhDScholars: ''
    },
    statutoryInfo: {
      pfNo: '', pfUanNo: '', esiNo: ''
    },
    bankInfo: {
      bankName: '', branchName: '', accountNo: '', ifscCode: ''
    },
    registrationIds: {
      showJntuh: false, jntuhRegId: '', jntuhProof: null,
      showAicte: false, aicteRegId: '', aicteProof: null
    },
    nomineeInfo: {
      nomineeName: '', nomineeRelationship: '', nomineeContact: '', dependentsData: ''
    }
  });

  // Get current user
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // State to hold user account info (institute, branch, role from User model)
  const [userAccountInfo, setUserAccountInfo] = useState(null);

  useEffect(() => {
    // Allow all employee-type roles to access their profile
    const allowedRoles = ['Employee', 'HOD', 'Director', 'R&D', 'Management', 'Exam Cell', 'IQAC', 'General Administration'];
    if (!allowedRoles.includes(user.role)) {
      navigate('/login');
      return;
    }
    fetchProfile();
    fetchComments();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await profileAPI.getMe();
      setProfile(res.data);

      // Store user account info (institute, branch, role from User model)
      if (res.data.userId) {
        setUserAccountInfo({
          institute: res.data.userId.institute,
          branch: res.data.userId.branch,
          role: res.data.userId.role
        });
      }

      // Helper to ensure education fields are arrays (backward compatibility)
      // Returns at least one entry for education sections
      const ensureArray = (data, defaultTemplate) => {
        if (!data) return [defaultTemplate];
        if (Array.isArray(data)) return data.length > 0 ? data : [defaultTemplate];
        // Convert old object format to array
        if (typeof data === 'object' && Object.keys(data).length > 0) {
          return [{ ...defaultTemplate, ...data }];
        }
        return [defaultTemplate];
      };

      // Helper for R&D sections - filters out completely empty entries
      // Keeps entries that have at least ONE non-empty text field
      const ensureRdArray = (data) => {
        if (!data) return [];
        if (!Array.isArray(data)) {
          // Convert old object format to array
          if (typeof data === 'object' && Object.keys(data).length > 0) {
            return [data];
          }
          return [];
        }
        // Filter out entries where ALL user-editable fields are empty
        return data.filter(entry => {
          if (!entry) return false;
          // Check all fields except internal ones
          const userFields = Object.entries(entry).filter(([key]) =>
            !key.startsWith('_') && key !== '__v' &&
            !['proofDocument', 'certificate', 'proofOfPublication', 'experienceCertificate'].includes(key)
          );
          // Keep if ANY field has a real value
          return userFields.some(([, val]) => {
            if (val === null || val === undefined) return false;
            if (typeof val === 'string') return val.trim().length > 0;
            if (typeof val === 'number') return true; // Numbers are considered values
            if (val instanceof Date || (typeof val === 'string' && !isNaN(Date.parse(val)) && val.includes('-'))) return true;
            if (Array.isArray(val)) return val.length > 0 && val.some(v => v && v.toString().trim());
            return !!val;
          });
        });
      };

      // Helper for certifications backward compatibility
      const ensureCertifications = (data, defaultCerts) => {
        if (!data) return defaultCerts;
        return {
          ...defaultCerts,
          ...data,
          nptelCourses: Array.isArray(data.nptelCourses) ? data.nptelCourses : [{ name: '', certificate: null }],
          additionalCourses: Array.isArray(data.additionalCourses) ? data.additionalCourses : [{ name: '', certificate: null }]
        };
      };

      // Map API response to form data
      const data = res.data;
      const ugTemplate = { collegeName: '', university: '', degree: '', specialization: '', yearOfPassing: '', gradingType: '', maxPercentage: '', obtainedPercentage: '', maxCgpa: '', obtainedCgpa: '', hallTicketNo: '', degreeCertificate: null, consolidatedMarks: null };
      const pgTemplate = { collegeName: '', university: '', degree: '', specialization: '', yearOfPassing: '', gradingType: '', maxPercentage: '', obtainedPercentage: '', maxCgpa: '', obtainedCgpa: '', hallTicketNo: '', degreeCertificate: null, consolidatedMarks: null };
      const phdTemplate = { university: '', topic: '', yearOfCompletion: '', guideName: '', phdCertificate: null, thesis: null };

      // Templates for new sections
      const expTemplate = { organizationName: '', designation: '', fromDate: '', toDate: '', totalYears: '', experienceType: '', responsibilities: '', experienceCertificate: null };
      const journalTemplate = { typeOfPublication: '', articleType: '', authorPosition: '', journalName: '', indexing: '', publicationYear: '', issnNo: '', volumeNumber: '', issueNumber: '', pagesFrom: '', pagesTo: '', articleLink: '', proofOfPublication: null, additionalInfo: '' };
      const patentTemplate = { patentTitle: '', patentType: '', countryName: '', applicationNumber: '', filingDate: '', publicationDate: '', publishedJournalNumber: '', patentWebLink: '', additionalInfo: '', proofDocument: null };
      const bookTemplate = { bookTitle: '', publishType: '', publisherName: '', isbnNumber: '', publicationYear: '', bookLink: '', proofDocument: null };
      const grantTemplate = { projectTitle: '', grantType: '', fundingAgency: '', sanctionedAmount: '', projectDurationFrom: '', projectDurationTo: '', role: '', projectStatus: '', proofDocument: null };
      const consultancyTemplate = { projectTitle: '', organizationName: '', consultancyAmount: '', durationFrom: '', durationTo: '', proofDocument: null };
      const moocsTemplate = { courseName: '', platform: '', completionDate: '', certificateLink: '', certificate: null };
      const participationTemplate = { eventType: '', eventScope: '', eventTitle: '', organizerName: '', eventDate: '', roleInEvent: '', certificate: null };

      setFormData(prev => ({
        ...prev,
        basicInfo: { ...prev.basicInfo, ...formatDates(data.basicInfo || {}) },
        familyInfo: { ...prev.familyInfo, ...formatDates(data.familyInfo || {}) },
        identityInfo: { ...prev.identityInfo, ...formatDates(data.identityInfo || {}) },
        contactInfo: { ...prev.contactInfo, ...data.contactInfo },
        addressInfo: { ...prev.addressInfo, ...data.addressInfo },
        professionalInfo: { ...prev.professionalInfo, ...formatDates(data.professionalInfo || {}) },
        salaryInfo: { ...prev.salaryInfo, ...data.salaryInfo },
        educationMatriculation: { ...prev.educationMatriculation, ...data.educationMatriculation },
        educationIntermediate: { ...prev.educationIntermediate, ...data.educationIntermediate },
        educationUG: ensureArray(data.educationUG, ugTemplate),
        educationPG: ensureArray(data.educationPG, pgTemplate),
        educationPhD: ensureArray(data.educationPhD, phdTemplate),
        certifications: ensureCertifications(data.certifications, prev.certifications),

        // New Sections
        professionalExperience: ensureArray(data.professionalExperience, expTemplate).map(item => formatDates(item)),

        // R&D Sections - start empty, user adds via button
        journalArticles: ensureRdArray(data.journalArticles),
        patents: ensureRdArray(data.patents).map(item => formatDates(item)),
        books: ensureRdArray(data.books),
        grants: ensureRdArray(data.grants).map(item => formatDates(item)),
        consultancy: ensureRdArray(data.consultancy).map(item => formatDates(item)),
        moocsCertifications: ensureRdArray(data.moocsCertifications).map(item => formatDates(item)),
        participations: ensureRdArray(data.participations).map(item => formatDates(item)),

        academicOutput: { ...prev.academicOutput, ...data.academicOutput },
        statutoryInfo: { ...prev.statutoryInfo, ...data.statutoryInfo },
        bankInfo: { ...prev.bankInfo, ...data.bankInfo },
        registrationIds: { ...prev.registrationIds, ...data.registrationIds },
        nomineeInfo: { ...prev.nomineeInfo, ...data.nomineeInfo }
      }));

      // Populate local state for Documents and Certificates to ensure "View" works
      if (data.documents) {
        setDocuments(prev => ({
            ...prev,
            aadhar: data.documents.aadhar?.url || null,
            pan: data.documents.pan?.url || null,
            voterId: data.documents.voterId?.url || null,
            passport: data.documents.passport?.url || null,
        }));
      }
      if (data.certificates) {
        setCertificates(prev => ({
            ...prev,
            matriculation: data.certificates.matriculation?.url || null,
            intermediate: data.certificates.intermediate?.url || null,
            ugDegree: data.certificates.ug?.url || null, // Assuming mapping if needed, or check backend model structure
            // If backend stores sem-wise certificates in a different structure, adjust here. 
            // Based on observed model, it seems certificate.ug might be legacy or single file.
            // But EmployeeDashboard.jsx uses array-based uploads for new structure.
            // We just need to ensure the basic ones like failure to show 'View' are fixed.
            // For array items, they are already in formData.
            // For static certificate fields in section 8 & 9:
            matriculation: data.certificates.matriculation?.url || null,
            intermediate: data.certificates.intermediate?.url || null,
        }));
      }

    } catch (err) {
      console.error('Error fetching profile:', err);
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const formatDates = (obj) => {
    const result = { ...obj };
    const dateFields = [
      'dateOfBirth', 'weddingDate', 'passportExpiry', 'doj', 'physicalDoj',
      'fromDate', 'toDate', 'filingDate', 'publicationDate', 'projectDurationFrom',
      'projectDurationTo', 'durationFrom', 'durationTo', 'completionDate', 'eventDate'
    ];
    dateFields.forEach(field => {
      if (result[field]) {
        result[field] = new Date(result[field]).toISOString().split('T')[0];
      }
    });
    return result;
  };

  const fetchComments = async () => {
    try {
      const [commentsRes, unreadRes] = await Promise.all([
        profileAPI.getComments(),
        profileAPI.getUnreadCount()
      ]);
      setComments(commentsRes.data);
      setUnreadCount(unreadRes.data.unreadCount);
    } catch (err) {
      console.error('Error fetching comments:', err);
    }
  };

  // Fetch appraisal info
  const fetchAppraisalInfo = async () => {
    try {
      const response = await appraisalAPI.getMe();
      setAppraisalInfo({
        isActive: response.data.isAppraisalActive,
        employeeInfo: response.data.employeeInfo
      });
    } catch (err) {
      console.error('Error fetching appraisal info:', err);
    }
  };

  // Handle opening appraisal form
  const handleOpenAppraisal = async () => {
    await fetchAppraisalInfo();
    setShowAppraisal(true);
  };

  // Handle closing appraisal form
  const handleCloseAppraisal = () => {
    setShowAppraisal(false);
  };

  // Auto-open appraisal if navigated with state
  useEffect(() => {
    if (location.state?.openAppraisal && !showAppraisal) {
      handleOpenAppraisal();
    }
  }, [location.state]);

  // Auto-save effect - debounced save when formData changes
  useEffect(() => {
    // Skip auto-save on initial load
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }

    // Check status locally since helper is defined below
    const status = profile?.verificationStatus?.status;
    const isEdit = status !== 'verified' && status !== 'submitted' && status !== 'approved';
    const isRnd = status === 'verified' || status === 'approved';

    // Skip if not editable AND not in R&D mode
    if (!isEdit && !isRnd) return;

    // Clear existing timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    // Set new timeout for debounced save
    autoSaveTimeoutRef.current = setTimeout(async () => {
      try {
        setAutoSaveStatus('saving');
        await profileAPI.update(formData);
        setAutoSaveStatus('saved');
        // Clear saved status after 2 seconds
        setTimeout(() => setAutoSaveStatus(''), 2000);
      } catch (err) {
        console.error('Auto-save error:', err);
        setAutoSaveStatus('error');
      }
    }, 1000); // 1 second debounce

    // Cleanup
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [formData]);

  // Check if last entry in a dynamic section has ALL required fields filled
  // Returns true only if ALL fields are filled in the last entry
  const isLastEntryFilled = (section) => {
    const entries = formData[section];
    if (!entries || entries.length === 0) return true;

    const lastEntry = entries[entries.length - 1];

    // Define ALL required fields for each section
    const requiredFields = {
      journalArticles: ['typeOfPublication', 'articleType', 'authorPosition', 'journalName', 'indexing', 'publicationYear', 'issnNo', 'volumeNumber', 'issueNumber', 'pagesFrom', 'pagesTo', 'articleLink'],
      patents: ['patentTitle', 'patentType', 'countryName', 'applicationNumber', 'filingDate', 'publicationDate', 'publishedJournalNumber', 'patentWebLink'],
      books: ['bookTitle', 'isCorrespondingAuthor', 'numberOfAuthors', 'publishType', 'publisherName', 'isbnNumber', 'publicationYear', 'bookLink'],
      grants: ['projectTitle', 'grantType', 'fundingAgency', 'sanctionedAmount', 'projectDurationFrom', 'projectDurationTo', 'role', 'projectStatus'],
      consultancy: ['projectTitle', 'organizationName', 'consultancyAmount', 'durationFrom', 'durationTo'],
      moocsCertifications: ['courseName', 'platform', 'completionDate', 'certificateLink'],
      participations: ['eventType', 'eventScope', 'eventTitle', 'organizerName', 'eventDate', 'attendanceType', 'location', 'roleInEvent'],
      professionalExperience: ['organizationName', 'designation', 'fromDate', 'toDate', 'totalYears', 'experienceType', 'responsibilities'],
      educationUG: ['collegeName', 'university', 'degree', 'specialization', 'yearOfPassing', 'gradingType'],
      educationPG: ['collegeName', 'university', 'degree', 'specialization', 'yearOfPassing', 'gradingType'],
      educationPhD: ['university', 'topic', 'yearOfCompletion', 'guideName']
    };

    const fields = requiredFields[section] || [];

    // Check if ALL required fields are filled
    const allFilled = fields.every(field => {
      const value = lastEntry[field];
      return value !== undefined && value !== null && value.toString().trim() !== '';
    });

    return allFilled;
  };

  const handleInputChange = (section, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));

    // Only run validation for specific validated fields to avoid unnecessary processing
    const key = `${section}.${field}`;
    const fieldValidators = {
      'identityInfo.aadhar': validators.aadhar,
      'identityInfo.pan': validators.pan,
      'contactInfo.mobile': validators.mobile,
      'contactInfo.alternateMobile': validators.mobile,
      'contactInfo.personalEmail': validators.email,
      'contactInfo.officialEmail': validators.email,
      'addressInfo.presentPincode': validators.pincode,
      'addressInfo.permanentPincode': validators.pincode,
      'bankInfo.ifscCode': validators.ifsc,
      'bankInfo.accountNo': validators.accountNo,
      'basicInfo.dateOfBirth': validators.dateOfBirth
    };

    if (fieldValidators[key] && value) {
      const result = fieldValidators[key](value);
      setValidationErrors(prev => ({
        ...prev,
        [key]: result.valid ? '' : result.message
      }));
    } else if (fieldValidators[key] && !value) {
      // Clear validation error if field is empty
      setValidationErrors(prev => ({
        ...prev,
        [key]: ''
      }));
    }

    // Interactive Validations (Immediate Feedback)
    if (section === 'certifications') {
        if (field === 'nptelCourses' && Array.isArray(value)) {
             // Handled in handleCourseChange
        }
    }
    
    // Date Logic Checks
    if (section === 'professionalExperience') {
       // Handled in handleDynamicInputChange mostly, but if top level fields changed
    }
  };

  const handleDynamicInputChange = (section, index, field, value) => {
    let finalValue = value;

    // Validation Logic for Dynamic Fields
    if (section === 'professionalExperience') {
        const row = formData.professionalExperience[index];
        if (field === 'toDate' && value && row.fromDate) {
            if (new Date(value) <= new Date(row.fromDate)) {
                setValidationErrors(prev => ({ ...prev, [`exp_${index}_date`]: 'To Date must be greater than From Date' }));
            } else {
                setValidationErrors(prev => ({ ...prev, [`exp_${index}_date`]: '' }));
            }
        }
        if (field === 'fromDate' && value && row.toDate) {
             if (new Date(row.toDate) <= new Date(value)) {
                setValidationErrors(prev => ({ ...prev, [`exp_${index}_date`]: 'To Date must be greater than From Date' }));
             } else {
                setValidationErrors(prev => ({ ...prev, [`exp_${index}_date`]: '' }));
             }
        }
    }
    
    if (section === 'journalArticles') {
        if (field === 'pagesTo' && value && formData.journalArticles[index].pagesFrom) {
             if (parseInt(value) < parseInt(formData.journalArticles[index].pagesFrom)) {
                  // Just clamp or warn? Let's just set the value but validation will catch it on submit.
             }
        }
        if (field === 'publicationYear') {
            if (value && !/^\d{4}$/.test(value)) {
                 // Invalid year format
            }
        }
    }

    setFormData(prev => ({
      ...prev,
      [section]: prev[section].map((item, i) =>
        i === index ? { ...item, [field]: finalValue } : item
      )
    }));
  };

  // Custom Handler for NPTEL Credits Capping
  const handleCourseChange = (courseType, index, field, value) => {
    let finalValue = value;
    if (courseType === 'nptelCourses' && field === 'credits') {
        if (parseFloat(value) > 100) finalValue = 100;
        if (parseFloat(value) < 0) finalValue = 0;
    }

    setFormData(prev => ({
      ...prev,
      certifications: {
        ...prev.certifications,
        [courseType]: prev.certifications[courseType].map((item, i) =>
          i === index ? { ...item, [field]: finalValue } : item
        )
      }
    }));
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Handler for array-based education input changes
  const handleArrayInputChange = (section, index, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: prev[section].map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  // Add new entry to education array
  const addEducationEntry = (section) => {
    const templates = {
      educationUG: { collegeName: '', university: '', degree: '', specialization: '', yearOfPassing: '', gradingType: '', maxPercentage: '', obtainedPercentage: '', maxCgpa: '', obtainedCgpa: '', hallTicketNo: '', degreeCertificate: null, consolidatedMarks: null },
      educationPG: { collegeName: '', university: '', degree: '', specialization: '', yearOfPassing: '', gradingType: '', maxPercentage: '', obtainedPercentage: '', maxCgpa: '', obtainedCgpa: '', hallTicketNo: '', degreeCertificate: null, consolidatedMarks: null },
      educationPhD: { university: '', topic: '', yearOfCompletion: '', guideName: '', phdCertificate: null, thesis: null },
      educationPostDoc: { university: '', researchArea: '', yearOfCompletion: '', postDocMentor: '', postDocCertificate: null, researchDocument: null }
    };
    setFormData(prev => ({
      ...prev,
      [section]: [...prev[section], templates[section]]
    }));
  };

  // Remove entry from education array
  const removeEducationEntry = (section, index) => {
    if (formData[section].length <= 1) return; // Keep at least one entry
    setFormData(prev => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index)
    }));
  };

  // Handler for certification course changes (NPTEL, Additional)
  // Replaced by custom definition above to handle Validation logic
  /* const handleCourseChange = ... */

  // Add new course entry
  const addCourseEntry = (courseType) => {
    setFormData(prev => ({
      ...prev,
      certifications: {
        ...prev.certifications,
        [courseType]: [...prev.certifications[courseType], { name: '', credits: '', certificate: null }]
      }
    }));
  };

  // Remove course entry
  const removeCourseEntry = (courseType, index) => {
    setFormData(prev => ({
      ...prev,
      certifications: {
        ...prev.certifications,
        [courseType]: prev.certifications[courseType].filter((_, i) => i !== index)
      }
    }));
  };

  // Generic Handler for Dynamic Sections (Experience, R&D)
  // Replaced by custom definition above
  /* const handleDynamicInputChange = ... */

  // Add generic dynamic entry
  const addDynamicEntry = (section) => {
    // Validate that ALL fields in last entry are filled before adding new one
    if (!isLastEntryFilled(section)) {
      setError(`Please fill ALL required fields in the current entry before adding another.`);
      setTimeout(() => setError(''), 4000);
      return;
    }

    const templates = {
      professionalExperience: { organizationName: '', designation: '', fromDate: '', toDate: '', totalYears: '', experienceType: '', responsibilities: '', experienceCertificate: null },
      journalArticles: { typeOfPublication: '', articleType: '', authorPosition: '', journalName: '', indexing: '', publicationYear: '', issnNo: '', volumeNumber: '', issueNumber: '', pagesFrom: '', pagesTo: '', articleLink: '', proofOfPublication: null, additionalInfo: '' },
      patents: { patentTitle: '', patentType: '', countryName: '', applicationNumber: '', filingDate: '', publicationDate: '', publishedJournalNumber: '', patentWebLink: '', additionalInfo: '', proofDocument: null },
      books: { bookTitle: '', isCorrespondingAuthor: '', numberOfAuthors: '', authorNames: [], publishType: '', publisherName: '', isbnNumber: '', publicationYear: '', bookLink: '', proofDocument: null },
      grants: { projectTitle: '', grantType: '', fundingAgency: '', sanctionedAmount: '', projectDurationFrom: '', projectDurationTo: '', role: '', projectStatus: '', proofDocument: null },
      consultancy: { projectTitle: '', organizationName: '', consultancyAmount: '', durationFrom: '', durationTo: '', proofDocument: null },
      moocsCertifications: { courseName: '', platform: '', completionDate: '', certificateLink: '', certificate: null },
      participations: { eventType: '', eventScope: '', eventTitle: '', organizerName: '', eventDate: '', attendanceType: '', location: '', roleInEvent: '', certificate: null }
    };

    if (templates[section]) {
      setFormData(prev => ({
        ...prev,
        [section]: [...prev[section], templates[section]]
      }));
    }
  };

  // Remove generic dynamic entry
  const removeDynamicEntry = (section, index) => {
    // R&D sections can be removed completely (down to 0)
    const rdSections = ['journalArticles', 'patents', 'books', 'grants', 'consultancy', 'moocsCertifications', 'participations'];
    const minEntries = rdSections.includes(section) ? 0 : 1;

    if (formData[section].length <= minEntries) return;
    setFormData(prev => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index)
    }));
  };

  // File upload handlers
  const handleFileUpload = async (type, fileType, file) => {
    if (!file) return;

    const uploadKey = `${type}_${fileType}`;
    setUploading(prev => ({ ...prev, [uploadKey]: true }));
    setError('');

    try {
      // Client-side Validation
      const isProfilePic = fileType === 'profilePicture';
      const validTypes = isProfilePic 
         ? ['image/jpeg', 'image/png'] 
         : ['application/pdf', 'image/jpeg', 'image/png'];
      
      if (!validTypes.includes(file.type)) {
         throw new Error(isProfilePic 
            ? 'Only JPEG and PNG images are allowed for profile picture.' 
            : 'Only PDF, JPEG, and PNG files are allowed.');
      }

      // Max size check: 2MB (2 * 1024 * 1024)
      if (file.size > 2 * 1024 * 1024) {
         throw new Error('File size should not exceed 2MB.');
      }

      let response;
      if (type === 'document') {
        response = await uploadAPI.document(fileType, file);
        setDocuments(prev => ({ ...prev, [fileType]: response.data.url }));
      } else if (type === 'certificate') {
        response = await uploadAPI.certificate(fileType, file);
        const fileUrl = response.data.url;

        // Update certificates state
        setCertificates(prev => ({ ...prev, [fileType]: fileUrl }));

        // Also update formData for education-specific uploads so they show immediately
        if (fileType.startsWith('ugDegree_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            educationUG: prev.educationUG.map((item, i) =>
              i === index ? { ...item, degreeCertificate: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('ugConsolidated_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            educationUG: prev.educationUG.map((item, i) =>
              i === index ? { ...item, consolidatedMarks: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('pgDegree_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            educationPG: prev.educationPG.map((item, i) =>
              i === index ? { ...item, degreeCertificate: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('pgConsolidated_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            educationPG: prev.educationPG.map((item, i) =>
              i === index ? { ...item, consolidatedMarks: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('phdCertificate_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            educationPhD: prev.educationPhD.map((item, i) =>
              i === index ? { ...item, phdCertificate: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('phdThesis_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            educationPhD: prev.educationPhD.map((item, i) =>
              i === index ? { ...item, thesis: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('nptel_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            certifications: {
              ...prev.certifications,
              nptelCourses: prev.certifications.nptelCourses.map((item, i) =>
                i === index ? { ...item, certificate: fileUrl } : item
              )
            }
          }));
        } else if (fileType.startsWith('addCourse_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            certifications: {
              ...prev.certifications,
              additionalCourses: prev.certifications.additionalCourses.map((item, i) =>
                i === index ? { ...item, certificate: fileUrl } : item
              )
            }
          }));
        } else if (fileType === 'netSetCert') {
          setFormData(prev => ({
            ...prev,
            certifications: { ...prev.certifications, netSetCertificate: fileUrl }
          }));
        } else if (fileType === 'gateCert') {
          setFormData(prev => ({
            ...prev,
            certifications: { ...prev.certifications, gateCertificate: fileUrl }
          }));
        } else if (fileType.startsWith('experienceCertificate_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            professionalExperience: prev.professionalExperience.map((item, i) =>
              i === index ? { ...item, experienceCertificate: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('journalProof_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            journalArticles: prev.journalArticles.map((item, i) =>
              i === index ? { ...item, proofOfPublication: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('patentProof_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            patents: prev.patents.map((item, i) =>
              i === index ? { ...item, proofDocument: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('bookProof_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            books: prev.books.map((item, i) =>
              i === index ? { ...item, proofDocument: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('grantProof_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            grants: prev.grants.map((item, i) =>
              i === index ? { ...item, proofDocument: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('consultancyProof_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            consultancy: prev.consultancy.map((item, i) =>
              i === index ? { ...item, proofDocument: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('moocsCertificate_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            moocsCertifications: prev.moocsCertifications.map((item, i) =>
              i === index ? { ...item, certificate: fileUrl } : item
            )
          }));
        } else if (fileType.startsWith('participationCertificate_')) {
          const index = parseInt(fileType.split('_')[1]);
          setFormData(prev => ({
            ...prev,
            participations: prev.participations.map((item, i) =>
              i === index ? { ...item, certificate: fileUrl } : item
            )
          }));
        }
      } else if (type === 'profile') {
        response = await uploadAPI.profilePicture(file);
        setFormData(prev => ({
          ...prev,
          basicInfo: { ...prev.basicInfo, profilePicture: response.data.url }
        }));
      }
      setSuccess(`${fileType} uploaded successfully!`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to upload ${fileType}`);
    } finally {
      setUploading(prev => ({ ...prev, [uploadKey]: false }));
    }
  };



  // Validation function for required fields
  const validateForm = () => {
    const errors = [];

    // If profile is already verified/approved (R&D Read-Only mode), we SKIP validation of core fields
    // This allows verified users to submit new R&D items without being blocked by legacy data issues in core fields
    // which they cannot edit anyway.
    if (!isRndReadOnly()) {
      // Basic Info - Required
      if (!formData.basicInfo.name?.trim()) errors.push('First Name is required');
      if (!formData.basicInfo.surname?.trim()) errors.push('Surname is required');
      if (!formData.basicInfo.dateOfBirth) errors.push('Date of Birth is required');
      if (!formData.basicInfo.gender) errors.push('Gender is required');

      // Contact Info - Required
      if (!formData.contactInfo.mobile?.trim()) errors.push('Mobile number is required');
      if (!formData.contactInfo.personalEmail?.trim()) errors.push('Personal Email is required');

      // Professional Info - Required
      if (!formData.professionalInfo.doj) errors.push('Date of Joining is required');
      if (!formData.professionalInfo.departmentName?.trim()) errors.push('Department is required');
      if (!formData.professionalInfo.designation?.trim()) errors.push('Designation is required');

      // Identity Proof - At least one required
      const hasIdentityProof = documents.aadhar || documents.pan || documents.voterId || documents.passport ||
        formData.identityInfo.aadhar?.trim() || formData.identityInfo.pan?.trim() ||
        formData.identityInfo.voterId?.trim() || formData.identityInfo.passport?.trim();
      if (!hasIdentityProof) errors.push('At least one Identity Proof (Aadhar/PAN/Voter ID/Passport) is required');

      // Education Files - Required
      if (!certificates.matriculation) errors.push('Matriculation Certificate is required');
      if (!certificates.intermediate) errors.push('Intermediate Certificate is required');

      // UG minimum required (at least consolidated or degree from ANY UG entry)
      // Check both the certificates state (backward compat) and formData.educationUG array (new structure)
      const hasUGFromCertificates = certificates.ugDegree || certificates.ugConsolidated;
      const hasUGFromFormData = formData.educationUG?.some(ug => ug.degreeCertificate || ug.consolidatedMarks);
      if (!hasUGFromCertificates && !hasUGFromFormData) {
        errors.push('UG Degree or Consolidated Marks Memo is required');
      }

      // --- New Comprehensive Validations ---
      
      // 1. GATE Score Max Limit
      if (formData.certifications.gate && !isNaN(formData.certifications.gate)) {
          if (parseFloat(formData.certifications.gate) > 1000) errors.push('GATE Score cannot exceed 1000');
      }

      // 2. Experience Dates
      formData.professionalExperience.forEach((exp, idx) => {
          if (exp.fromDate && exp.toDate && new Date(exp.toDate) <= new Date(exp.fromDate)) {
              errors.push(`Experience #${idx + 1}: To Date must be greater than From Date`);
          }
      });

      // 3. Patent Dates
      formData.patents.forEach((pat, idx) => {
          if (pat.filingDate && pat.publicationDate && new Date(pat.publicationDate) < new Date(pat.filingDate)) {
               errors.push(`Patent #${idx + 1}: Publication Date cannot be before Filing Date`);
          }
      });

      // 4. Publication Validations
      formData.journalArticles.forEach((art, idx) => {
          if (art.pagesFrom && art.pagesTo && parseInt(art.pagesTo) < parseInt(art.pagesFrom)) {
               errors.push(`Journal Article #${idx + 1}: 'Pages To' cannot be less than 'Pages From'`);
          }
          if (art.publicationYear && !/^\d{4}$/.test(art.publicationYear)) {
               errors.push(`Journal Article #${idx + 1}: Publication Year must be a 4-digit number`);
          }
      });
      
      // 5. Nominee Phone
      if (formData.nomineeInfo.nomineeContact) {
          if (!/^\d{10}$/.test(formData.nomineeInfo.nomineeContact)) {
              errors.push('Nominee Contact must be a 10-digit number');
          }
      }

    }

    return errors;
  };

  // Preview before submit
  const handlePreviewSubmit = () => {
    const errors = validateForm();
    setFormErrors(errors);

    if (errors.length > 0) {
      setError(`Please fix ${errors.length} validation error(s) before submitting`);
      return;
    }

    setShowPreview(true);
  };

  // Close preview modal
  const closePreview = () => setShowPreview(false);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccess('');
      await profileAPI.update(formData);
      setSuccess('Profile saved successfully!');
      fetchProfile();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForVerification = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccess('');
      await profileAPI.submit();
      setSuccess('Profile submitted for verification!');
      fetchProfile();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit for verification');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const cancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  const getStatusInfo = () => {
    const status = profile?.verificationStatus?.status;
    const verifiedBy = profile?.verificationStatus?.verifiedBy;
    const verifiedAt = profile?.verificationStatus?.verifiedAt;

    // Build verified message with HR name if available
    let verifiedMessage = 'Your profile has been verified.';
    if (verifiedBy) {
      const verifierName = typeof verifiedBy === 'object' ? verifiedBy.username : 'HR';
      const verifiedDate = verifiedAt ? new Date(verifiedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      verifiedMessage = `Your profile has been verified by ${verifierName}${verifiedDate ? ` on ${verifiedDate}` : ''}. Form is now locked.`;
    }

    const statusConfig = {
      pending_details: { label: 'Pending Details', class: 'status-pending', message: 'Please fill in your details and submit for verification.', icon: '📝' },
      submitted: { label: 'Under Review', class: 'status-submitted', message: 'Your profile is under review by HR. Form is locked until verified.', icon: '⏳' },
      verified: { label: 'Verified ✓', class: 'status-verified', message: verifiedMessage, icon: '✅' },
      needs_revision: { label: 'Revision Required', class: 'status-revision', message: 'HR has requested changes. Please review comments below and resubmit.', icon: '⚠️' }
    };
    return statusConfig[status] || statusConfig.pending_details;
  };

  const getVerificationBadge = (status) => {
    if (status === 'verified') return <span className="status-badge status-verified" style={{ marginLeft: '10px', fontSize: '0.75rem', padding: '2px 8px' }}>Verified ✓</span>;
    if (status === 'pending' || !status) return <span className="status-badge status-pending" style={{ marginLeft: '10px', fontSize: '0.75rem', padding: '2px 8px' }}>Pending</span>;
    if (status === 'rejected' || status === 'needs_revision') return <span className="status-badge status-revision" style={{ marginLeft: '10px', fontSize: '0.75rem', padding: '2px 8px' }}>Needs Revision</span>;
    return null;
  };

  const isEditable = () => {
    const status = profile?.verificationStatus?.status;
    return status !== 'verified' && status !== 'submitted' && status !== 'approved';
  };

  const isRndReadOnly = () => {
    const status = profile?.verificationStatus?.status;
    return status === 'verified' || status === 'approved';
  };

  const canEditRndEntry = (section, index) => {
    // 1. If the item is explicitly verified by HR, it is frozen.
    const item = formData[section]?.[index];
    if (item?.verificationStatus === 'verified') return false;

    // 2. If the profile is editable (pending_details, needs_revision), everything is editable.
    if (isEditable()) return true;

    // 3. If the profile is verified/approved, we ONLY allow editing NEW items.
    // New items are those that don't have a verificationStatus yet or are pending.
    if (isRndReadOnly()) {
      // If the item has no status (newly added locally) or is pending, it's editable.
      if (!item?.verificationStatus || item?.verificationStatus === 'pending') {
        return true;
      }
      return false;
    }
    return false;
  };

  const canSubmit = () => {
    const status = profile?.verificationStatus?.status;
    return status === 'pending_details' || status === 'needs_revision';
  };

  const hasPendingRndItems = () => {
    const rndSections = [
      'journalArticles', 'patents', 'books', 'grants',
      'consultancy', 'moocsCertifications', 'participations'
    ];
    // Check if profile is globally verified but has individual pending items
    const isGloballyVerified = profile?.verificationStatus?.status === 'verified';
    if (!isGloballyVerified) return false;

    return rndSections.some(section => {
      const items = formData[section];
      return Array.isArray(items) && items.some(item => item.verificationStatus === 'pending' || !item.verificationStatus);
    });
  };

  const handleSectionVerification = async (sectionName) => {
    try {
      setLoading(true);
      // We still call the main submit endpoint as it handles all pending items
      const response = await profileAPI.submit();
      setProfile(response.data.profile);
      setSuccess('Section updates submitted for verification!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to submit items.');
      setTimeout(() => setError(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  // Deprecated global handler, keeping just in case
  const handleManualVerificationRequest = async () => {
    await handleSectionVerification('all');
  };



  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  // Check if a step's required fields are complete
  const isStepComplete = (stepNumber) => {
    switch (stepNumber) {
      case 1: // Personal Info
        return !!(
          formData.basicInfo.name?.trim() &&
          formData.basicInfo.surname?.trim() &&
          formData.basicInfo.dateOfBirth &&
          formData.basicInfo.gender &&
          formData.contactInfo.mobile?.trim() &&
          formData.contactInfo.personalEmail?.trim()
        );
      case 2: // Education
        return !!(
          formData.educationMatriculation.schoolName?.trim() &&
          formData.educationIntermediate.collegeName?.trim() &&
          formData.educationUG.some(ug => ug.collegeName?.trim() && ug.degree?.trim())
        );
      case 3: // Professional & Experience
        return !!(
          formData.professionalInfo.doj &&
          formData.professionalInfo.departmentName?.trim() &&
          formData.professionalInfo.designation?.trim()
        );
      case 4: // R&D Contributions - Optional, just check if any entry exists with data
        return true; // R&D is optional for teaching employees
      case 5: // Bank & Nominee
        return !!(
          formData.bankInfo.bankName?.trim() &&
          formData.bankInfo.accountNo?.trim() &&
          formData.bankInfo.ifscCode?.trim()
        );
      default:
        return false;
    }
  };

  const statusInfo = getStatusInfo();
  const disabled = !isEditable() || saving;

  // Layout selection for HOD consistency
  const Layout = (user.role === 'HOD' || user.role === 'Director') ? HODLayout : EmployeeLayout;
  const layoutProps = (user.role === 'HOD' || user.role === 'Director')
    ? {
      activeTab: 'profile',
      setActiveTab: (tab) => { if (tab !== 'profile') navigate('/hod-dashboard'); },
      user: user,
      userProfile: profile,
      departmentName: profile?.professionalInfo?.departmentName,
      logo: '/logo.png'
    }
    : {
      user: user,
      profilePicture: formData.basicInfo.profilePicture
    };

  return (
    <Layout {...layoutProps}>
      <div className="employee-dashboard-content">
        {/* Teaching Appraisal Form - Full Screen Overlay */}
        {showAppraisal && (
          <TeachingAppraisal
            employeeInfo={appraisalInfo.employeeInfo}
            isAppraisalActive={appraisalInfo.isActive}
            onClose={handleCloseAppraisal}
          />
        )}

        {/* Main Form Content - Hidden when appraisal is open */}
        {!showAppraisal && (
          <>

            {/* Status Banner */}
            <div className={`status-banner ${statusInfo.class}`}>
              <span className="status-icon">{statusInfo.icon}</span>
              <div className="status-content">
                <strong>{statusInfo.label}</strong>
                <p>{statusInfo.message}</p>
              </div>
            </div>

            {/* Wizard Progress Bar */}
            <div className="wizard-progress">
              <div className="wizard-progress-header">
                <h3><ClipboardIcon size={20} className="inline-icon" /> Complete Your Profile</h3>
                <span className="progress-percentage">{getStepProgress()}% Complete</span>
              </div>
              <div className="wizard-steps">
                {wizardSteps.map((step) => {
                  const isVisited = currentStep > step.step;
                  const isComplete = isStepComplete(step.step);
                  const showError = isVisited && !isComplete;

                  return (
                    <button
                      key={step.step}
                      className={`wizard-step ${currentStep === step.step ? 'active' : ''} ${isVisited ? (isComplete ? 'completed' : 'incomplete') : ''}`}
                      onClick={() => goToStep(step.step)}
                    >
                      <span className={`step-icon ${showError ? 'error' : ''}`}>
                        {isVisited ? (isComplete ? '✅' : '❌') : <step.icon size={24} />}
                      </span>
                      <span className="step-title">{step.title}</span>
                      <span className="step-number">Step {step.step}</span>
                    </button>
                  );
                })}
              </div>
              <div className="wizard-progress-bar">
                <div className="progress-fill" style={{ width: `${getStepProgress()}%` }}></div>
              </div>
            </div>

            {/* Messages */}
            {error && <div className="message error-message">⚠️ {error}</div>}
            {success && <div className="message success-message">✅ {success}</div>}

            {/* HR Comments */}
            {comments.length > 0 && (
              <div className="comments-section">
                <h3>💬 HR Comments {unreadCount > 0 && <span className="unread-badge">{unreadCount} new</span>}</h3>
                <div className="comments-list">
                  {comments.map((comment) => (
                    <div key={comment._id} className={`comment-item ${!comment.isRead ? 'unread' : ''}`}>
                      <div className="comment-header">
                        <span className="comment-from">From: {comment.fromHRName}</span>
                        <span className="comment-date">{formatDate(comment.createdAt)}</span>
                      </div>
                      <p className="comment-text">{comment.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Main Form */}
            <main className="dashboard-main">
              {/* Section 1: Basic Info */}
              <FormSection id="basicInfo" title="Basic Information" icon="👤" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('basicInfo')}>
                <div className="form-group">
                  <label>
                    Employee ID
                    <span style={{ marginLeft: '6px', fontSize: '0.75rem', color: '#0369a1', fontWeight: 600 }}>
                      🔒 HR-Assigned
                    </span>
                  </label>
                  <input
                    type="text"
                    value={formData.basicInfo.empId || 'Not assigned yet'}
                    readOnly
                    placeholder="Will be assigned by HR"
                    style={{
                      backgroundColor: '#eff6ff',
                      border: '2px solid #bae6fd',
                      cursor: 'default',
                      color: '#1e40af',
                      fontWeight: 600,
                      fontSize: '1rem'
                    }}
                  />
                </div>
                <div className="form-group">
                  <label>Salutation</label>
                  <select value={formData.basicInfo.salutation || ''} onChange={(e) => handleInputChange('basicInfo', 'salutation', e.target.value)} disabled={disabled}>
                    <option value="">Select</option>
                    <option value="Mr.">Mr.</option>
                    <option value="Ms.">Ms.</option>
                    <option value="Mrs.">Mrs.</option>
                    <option value="Dr.">Dr.</option>
                    <option value="Prof.">Prof.</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>First Name <span className="required">*</span></label>
                  <input type="text" value={formData.basicInfo.name || ''} onChange={(e) => handleInputChange('basicInfo', 'name', e.target.value)} disabled={disabled} placeholder="John" />
                </div>
                <div className="form-group">
                  <label>Surname <span className="required">*</span></label>
                  <input type="text" value={formData.basicInfo.surname || ''} onChange={(e) => handleInputChange('basicInfo', 'surname', e.target.value)} disabled={disabled} placeholder="Doe" />
                </div>
                <div className="form-group">
                  <CustomDatePicker
                    label="Date of Birth"
                    required
                    selected={formData.basicInfo.dateOfBirth ? new Date(formData.basicInfo.dateOfBirth) : null}
                    onChange={(date) => handleInputChange('basicInfo', 'dateOfBirth', date ? date.toISOString().split('T')[0] : '')}
                    disabled={disabled}
                    dateFormat="dd-MM-yyyy"
                    showYearDropdown
                    scrollableYearDropdown
                    yearDropdownItemNumber={100}
                    placeholderText="dd-mm-yyyy"
                  />
                </div>
                <div className="form-group">
                  <label>Gender <span className="required">*</span></label>
                  <select value={formData.basicInfo.gender || ''} onChange={(e) => handleInputChange('basicInfo', 'gender', e.target.value)} disabled={disabled}>
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Blood Group <span className="required">*</span></label>
                  <select value={formData.identityInfo.bloodGroup || ''} onChange={(e) => handleInputChange('identityInfo', 'bloodGroup', e.target.value)} disabled={disabled}>
                    <option value="">Select</option>
                    <option value="A+">A+</option><option value="A-">A-</option>
                    <option value="B+">B+</option><option value="B-">B-</option>
                    <option value="AB+">AB+</option><option value="AB-">AB-</option>
                    <option value="O+">O+</option><option value="O-">O-</option>
                  </select>
                </div>
                <div className="form-group full-width">
                  <label>Profile Picture</label>
                  <div className="file-upload-container">
                    <input
                      type="file"
                      id="profile_picture"
                      accept="image/*"
                      onChange={(e) => handleFileUpload('profile', 'profilePicture', e.target.files[0])}
                      disabled={!isEditable() || uploading['profile_profilePicture']}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="profile_picture" className={`file-upload-btn ${formData.basicInfo.profilePicture ? 'has-file' : ''}`}>
                      {uploading['profile_profilePicture'] ? '⏳ Uploading...' : formData.basicInfo.profilePicture ? '✅ Change Photo' : '📤 Upload Photo'}
                    </label>
                    {formData.basicInfo.profilePicture && (
                      <a href={formData.basicInfo.profilePicture} target="_blank" rel="noopener noreferrer" className="view-file-btn">
                        👁️ View
                      </a>
                    )}
                  </div>
                </div>
              </FormSection>

              {/* Section 2: Family Details */}
              <FormSection id="familyInfo" title="Family Details" icon="👨‍👩‍👧" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('familyInfo')}>
                <div className="form-group">
                  <label>Father's Name</label>
                  <input type="text" value={formData.familyInfo.fatherName || ''} onChange={(e) => handleInputChange('familyInfo', 'fatherName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Mother's Name</label>
                  <input type="text" value={formData.familyInfo.motherName || ''} onChange={(e) => handleInputChange('familyInfo', 'motherName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Marital Status</label>
                  <select value={formData.familyInfo.maritalStatus || ''} onChange={(e) => handleInputChange('familyInfo', 'maritalStatus', e.target.value)} disabled={disabled}>
                    <option value="">Select</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Spouse Name</label>
                  <input type="text" value={formData.familyInfo.spouseName || ''} onChange={(e) => handleInputChange('familyInfo', 'spouseName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <CustomDatePicker
                    label="Wedding Date"
                    selected={formData.familyInfo.weddingDate ? new Date(formData.familyInfo.weddingDate) : null}
                    onChange={(date) => handleInputChange('familyInfo', 'weddingDate', date ? date.toISOString().split('T')[0] : '')}
                    disabled={disabled}
                    dateFormat="dd-MM-yyyy"
                    showYearDropdown
                    scrollableYearDropdown
                    placeholderText="dd-mm-yyyy"
                  />
                </div>
              </FormSection>

              {/* Section 3: Identity */}
              <FormSection id="identityInfo" title="Identity Documents" icon="🪪" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('identityInfo')}>

                {/* Identity Proof Required Notice */}
                <div className="form-group full-width">
                  <div className="info-notice">
                    ⚠️ <strong>At least one identity proof required</strong> (Aadhar OR PAN OR Voter ID OR Passport)
                  </div>
                </div>

                <div className="form-group">
                  <label>Blood Group</label>
                  <select value={formData.identityInfo.bloodGroup || ''} onChange={(e) => handleInputChange('identityInfo', 'bloodGroup', e.target.value)} disabled={disabled}>
                    <option value="">Select</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Caste</label>
                  <input type="text" value={formData.identityInfo.caste || ''} onChange={(e) => handleInputChange('identityInfo', 'caste', e.target.value)} disabled={disabled} placeholder="e.g. OC, BC, SC, ST" />
                </div>
                <div className="form-group">
                  <label>Religion</label>
                  <input type="text" value={formData.identityInfo.religion || ''} onChange={(e) => handleInputChange('identityInfo', 'religion', e.target.value)} disabled={disabled} placeholder="e.g. Hindu, Muslim, Christian" />
                </div>
                <div className="form-group">
                  <label>Nationality</label>
                  <input type="text" value={formData.identityInfo.nationality || ''} onChange={(e) => handleInputChange('identityInfo', 'nationality', e.target.value)} disabled={disabled} placeholder="Indian" />
                </div>

                <div className="form-group">
                  <label>Aadhar Number</label>
                  <input type="text" value={formData.identityInfo.aadhar || ''} onChange={(e) => handleInputChange('identityInfo', 'aadhar', e.target.value)} disabled={disabled} placeholder="XXXX XXXX XXXX" />
                </div>
                <div className="form-group">
                  <label>PAN Number</label>
                  <input type="text" value={formData.identityInfo.pan || ''} onChange={(e) => handleInputChange('identityInfo', 'pan', e.target.value)} disabled={disabled} placeholder="ABCDE1234F" />
                </div>
                <div className="form-group">
                  <label>Voter ID</label>
                  <input type="text" value={formData.identityInfo.voterId || ''} onChange={(e) => handleInputChange('identityInfo', 'voterId', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Passport Number</label>
                  <input type="text" value={formData.identityInfo.passport || ''} onChange={(e) => handleInputChange('identityInfo', 'passport', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <CustomDatePicker
                    label="Passport Expiry"
                    selected={formData.identityInfo.passportExpiry ? new Date(formData.identityInfo.passportExpiry) : null}
                    onChange={(date) => handleInputChange('identityInfo', 'passportExpiry', date ? date.toISOString().split('T')[0] : '')}
                    disabled={disabled}
                    dateFormat="dd-MM-yyyy"
                    showYearDropdown
                    placeholderText="dd-mm-yyyy"
                  />
                </div>

                {/* Document Uploads */}
                <div className="form-group full-width">
                  <h4 style={{ margin: '1rem 0 0.5rem', color: '#374151', fontSize: '0.95rem' }}>📄 Upload Identity Documents</h4>
                </div>
                <div className="form-group">
                  <label>Aadhar Card</label>
                  <div className="file-upload-container">
                    <input
                      type="file"
                      id="document_aadhar"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileUpload('document', 'aadhar', e.target.files[0])}
                      disabled={!isEditable() || uploading['document_aadhar']}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="document_aadhar" className={`file-upload-btn ${documents.aadhar ? 'has-file' : ''}`}>
                      {uploading['document_aadhar'] ? '⏳ Uploading...' : documents.aadhar ? '✅ Re-upload' : '📤 Upload'}
                    </label>
                    {documents.aadhar && (
                      <a href={documents.aadhar} target="_blank" rel="noopener noreferrer" className="view-file-btn">
                        👁️ View
                      </a>
                    )}
                  </div>
                </div>
                <div className="form-group">
                  <label>PAN Card</label>
                  <div className="file-upload-container">
                    <input
                      type="file"
                      id="document_pan"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileUpload('document', 'pan', e.target.files[0])}
                      disabled={!isEditable() || uploading['document_pan']}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="document_pan" className={`file-upload-btn ${documents.pan ? 'has-file' : ''}`}>
                      {uploading['document_pan'] ? '⏳ Uploading...' : documents.pan ? '✅ Re-upload' : '📤 Upload'}
                    </label>
                    {documents.pan && (
                      <a href={documents.pan} target="_blank" rel="noopener noreferrer" className="view-file-btn">
                        👁️ View
                      </a>
                    )}
                  </div>
                </div>
                <div className="form-group">
                  <label>Voter ID</label>
                  <div className="file-upload-container">
                    <input
                      type="file"
                      id="document_voterId"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileUpload('document', 'voterId', e.target.files[0])}
                      disabled={!isEditable() || uploading['document_voterId']}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="document_voterId" className={`file-upload-btn ${documents.voterId ? 'has-file' : ''}`}>
                      {uploading['document_voterId'] ? '⏳ Uploading...' : documents.voterId ? '✅ Re-upload' : '📤 Upload'}
                    </label>
                    {documents.voterId && (
                      <a href={documents.voterId} target="_blank" rel="noopener noreferrer" className="view-file-btn">
                        👁️ View
                      </a>
                    )}
                  </div>
                </div>
                <div className="form-group">
                  <label>Passport</label>
                  <div className="file-upload-container">
                    <input
                      type="file"
                      id="document_passport"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileUpload('document', 'passport', e.target.files[0])}
                      disabled={!isEditable() || uploading['document_passport']}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="document_passport" className={`file-upload-btn ${documents.passport ? 'has-file' : ''}`}>
                      {uploading['document_passport'] ? '⏳ Uploading...' : documents.passport ? '✅ Re-upload' : '📤 Upload'}
                    </label>
                    {documents.passport && (
                      <a href={documents.passport} target="_blank" rel="noopener noreferrer" className="view-file-btn">
                        👁️ View
                      </a>
                    )}
                  </div>
                </div>
              </FormSection>

              {/* Section 4: Contact Info */}
              <FormSection id="contactInfo" title="Contact Information" icon="📞" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('contactInfo')}>
                <div className="form-group">
                  <label>Mobile <span className="required">*</span></label>
                  <input type="tel" value={formData.contactInfo.mobile || ''} onChange={(e) => handleInputChange('contactInfo', 'mobile', e.target.value)} disabled={disabled} placeholder="+91 XXXXX XXXXX" />
                </div>
                <div className="form-group">
                  <label>Alternate Mobile</label>
                  <input type="tel" value={formData.contactInfo.alternateMobile || ''} onChange={(e) => handleInputChange('contactInfo', 'alternateMobile', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Personal Email <span className="required">*</span></label>
                  <input type="email" value={formData.contactInfo.personalEmail || ''} onChange={(e) => handleInputChange('contactInfo', 'personalEmail', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Official Email</label>
                  <input type="email" value={formData.contactInfo.officialEmail || ''} onChange={(e) => handleInputChange('contactInfo', 'officialEmail', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Name</label>
                  <input type="text" value={formData.contactInfo.emergencyContactName || ''} onChange={(e) => handleInputChange('contactInfo', 'emergencyContactName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Number</label>
                  <input type="tel" value={formData.contactInfo.emergencyContact || ''} onChange={(e) => handleInputChange('contactInfo', 'emergencyContact', e.target.value)} disabled={disabled} />
                </div>
              </FormSection>

              {/* Section 5: Address */}
              <FormSection id="addressInfo" title="Address Details" icon="🏠" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('addressInfo')}>
                <div className="form-group full-width">
                  <label>Present Address</label>
                  <textarea value={formData.addressInfo.presentAddress || ''} onChange={(e) => handleInputChange('addressInfo', 'presentAddress', e.target.value)} disabled={disabled} rows="2" />
                </div>
                <div className="form-group">
                  <label>City</label>
                  <input type="text" value={formData.addressInfo.presentCity || ''} onChange={(e) => handleInputChange('addressInfo', 'presentCity', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input type="text" value={formData.addressInfo.presentState || ''} onChange={(e) => handleInputChange('addressInfo', 'presentState', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Pincode</label>
                  <input type="text" value={formData.addressInfo.presentPincode || ''} onChange={(e) => handleInputChange('addressInfo', 'presentPincode', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group full-width checkbox-group">
                  <input type="checkbox" id="sameAddress" checked={formData.addressInfo.isSameAsPresent} onChange={(e) => handleInputChange('addressInfo', 'isSameAsPresent', e.target.checked)} disabled={disabled} />
                  <label htmlFor="sameAddress">Permanent address same as present</label>
                </div>
                {!formData.addressInfo.isSameAsPresent && (
                  <>
                    <div className="form-group full-width">
                      <label>Permanent Address</label>
                      <textarea value={formData.addressInfo.permanentAddress || ''} onChange={(e) => handleInputChange('addressInfo', 'permanentAddress', e.target.value)} disabled={disabled} rows="2" />
                    </div>
                    <div className="form-group">
                      <label>City</label>
                      <input type="text" value={formData.addressInfo.permanentCity || ''} onChange={(e) => handleInputChange('addressInfo', 'permanentCity', e.target.value)} disabled={disabled} />
                    </div>
                    <div className="form-group">
                      <label>State</label>
                      <input type="text" value={formData.addressInfo.permanentState || ''} onChange={(e) => handleInputChange('addressInfo', 'permanentState', e.target.value)} disabled={disabled} />
                    </div>
                    <div className="form-group">
                      <label>Pincode</label>
                      <input type="text" value={formData.addressInfo.permanentPincode || ''} onChange={(e) => handleInputChange('addressInfo', 'permanentPincode', e.target.value)} disabled={disabled} />
                    </div>
                  </>
                )}
              </FormSection>

              {/* Section 6: Professional Info */}
              <FormSection id="professionalInfo" title="Professional Information" icon="💼" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('professionalInfo')}>
                {/* HR-Provided Information Section */}
                {userAccountInfo && (
                  <div className="form-group full-width" style={{
                    backgroundColor: '#f0f9ff',
                    border: '1px solid #bae6fd',
                    borderRadius: '8px',
                    padding: '1rem',
                    marginBottom: '1rem'
                  }}>
                    <h4 style={{
                      fontSize: '0.9rem',
                      fontWeight: 600,
                      color: '#0369a1',
                      marginBottom: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      🏢 HR-Provided Information (Read-Only)
                    </h4>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '0.75rem',
                      fontSize: '0.85rem'
                    }}>
                      {userAccountInfo.institute && (
                        <div>
                          <span style={{ color: '#6b7280', display: 'block', marginBottom: '4px' }}>Institute:</span>
                          <span style={{ fontWeight: 500, color: '#1f2937' }}>{userAccountInfo.institute.name || 'N/A'}</span>
                        </div>
                      )}
                      {userAccountInfo.branch && (
                        <div>
                          <span style={{ color: '#6b7280', display: 'block', marginBottom: '4px' }}>Branch/Department:</span>
                          <span style={{ fontWeight: 500, color: '#1f2937' }}>{userAccountInfo.branch.name || 'N/A'}</span>
                        </div>
                      )}
                      {userAccountInfo.role && (
                        <div>
                          <span style={{ color: '#6b7280', display: 'block', marginBottom: '4px' }}>Assigned Role:</span>
                          <span style={{ fontWeight: 500, color: '#1f2937' }}>{userAccountInfo.role}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label>
                    Date of Joining
                    <span style={{ marginLeft: '6px', fontSize: '0.75rem', color: '#0369a1', fontWeight: 600 }}>
                      🔒 HR-Assigned
                    </span>
                  </label>
                  <CustomDatePicker
                    label="Date of Joining"
                    selected={formData.professionalInfo.doj ? new Date(formData.professionalInfo.doj) : null}
                    onChange={(date) => handleInputChange('professionalInfo', 'doj', date ? date.toISOString().split('T')[0] : '')}
                    disabled={true}
                    dateFormat="dd-MM-yyyy"
                    placeholderText="dd-mm-yyyy"
                    className="read-only-date"
                  />
                </div>
                <div className="form-group">
                  <label>
                    Physical DOJ
                    <span style={{ marginLeft: '6px', fontSize: '0.75rem', color: '#0369a1', fontWeight: 600 }}>
                      🔒 HR-Assigned
                    </span>
                  </label>
                  <CustomDatePicker
                    label="Physical DOJ"
                    selected={formData.professionalInfo.physicalDoj ? new Date(formData.professionalInfo.physicalDoj) : null}
                    onChange={(date) => handleInputChange('professionalInfo', 'physicalDoj', date ? date.toISOString().split('T')[0] : '')}
                    disabled={true}
                    dateFormat="dd-MM-yyyy"
                    placeholderText="dd-mm-yyyy"
                    className="read-only-date"
                  />
                </div>
                <div className="form-group">
                  <label>Department Name <span className="required">*</span></label>
                  <input type="text" value={formData.professionalInfo.departmentName || ''} onChange={(e) => handleInputChange('professionalInfo', 'departmentName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Working Department</label>
                  <input type="text" value={formData.professionalInfo.workingDepartment || ''} onChange={(e) => handleInputChange('professionalInfo', 'workingDepartment', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Teaching For</label>
                  <select value={formData.professionalInfo.teachingFor || ''} onChange={(e) => handleInputChange('professionalInfo', 'teachingFor', e.target.value)} disabled={disabled}>
                    <option value="">Select</option>
                    <option value="UG">UG</option>
                    <option value="PG">PG</option>
                    <option value="Both">Both</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Designation <span className="required">*</span></label>
                  <select value={formData.professionalInfo.designation || ''} onChange={(e) => handleInputChange('professionalInfo', 'designation', e.target.value)} disabled={disabled}>
                    <option value="">Select Designation</option>
                    <option value="Lecturer">Lecturer</option>
                    <option value="Assistant Professor">Assistant Professor</option>
                    <option value="Associate Professor">Associate Professor</option>
                    <option value="Professor">Professor</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Working Designation</label>
                  <input type="text" value={formData.professionalInfo.workingDesignation || ''} onChange={(e) => handleInputChange('professionalInfo', 'workingDesignation', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Employee Category</label>
                  <select value={formData.professionalInfo.employeeCategory || ''} onChange={(e) => handleInputChange('professionalInfo', 'employeeCategory', e.target.value)} disabled={disabled}>
                    <option value="">Select</option>
                    <option value="Teaching">Teaching</option>
                    <option value="Technical">Technical</option>
                    <option value="IT Services">IT Services</option>
                    <option value="Non Teaching">Non Teaching</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Years of Experience</label>
                  <input type="number" value={formData.professionalInfo.yearsOfExperience || ''} onChange={(e) => handleInputChange('professionalInfo', 'yearsOfExperience', e.target.value)} disabled={disabled} min="0" />
                </div>
                <div className="form-group">
                  <label>Reporting To (Position)</label>
                  <input type="text" value={formData.professionalInfo.reportingToPosition || ''} onChange={(e) => handleInputChange('professionalInfo', 'reportingToPosition', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Reporting To (Name)</label>
                  <input type="text" value={formData.professionalInfo.reportingToName || ''} onChange={(e) => handleInputChange('professionalInfo', 'reportingToName', e.target.value)} disabled={disabled} />
                </div>
              </FormSection>

              {/* Section 7: Salary */}
              <FormSection id="salaryInfo" title="Salary & Benefits" icon="💰" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('salaryInfo')}>
                <div className="form-group">
                  <label>Gross Salary (₹)</label>
                  <input type="number" value={formData.salaryInfo.grossSalary || ''} onChange={(e) => handleInputChange('salaryInfo', 'grossSalary', e.target.value)} disabled={true} min="0" title="Contact HR to update salary" style={{ backgroundColor: '#f3f4f6', cursor: 'not-allowed' }} />
                </div>
                <div className="form-group">
                  <label>Other Allowances (₹)</label>
                  <input type="number" value={formData.salaryInfo.otherAllowances || ''} onChange={(e) => handleInputChange('salaryInfo', 'otherAllowances', e.target.value)} disabled={true} min="0" title="Contact HR to update allowances" style={{ backgroundColor: '#f3f4f6', cursor: 'not-allowed' }}  />
                </div>
                <div className="form-group checkbox-group">
                  <input type="checkbox" id="hasTransport" checked={formData.salaryInfo.hasTransport} onChange={(e) => handleInputChange('salaryInfo', 'hasTransport', e.target.checked)} disabled={disabled} />
                  <label htmlFor="hasTransport">Has Transport Facility</label>
                </div>
                <div className="form-group checkbox-group">
                  <input type="checkbox" id="hasAccommodation" checked={formData.salaryInfo.hasAccommodation} onChange={(e) => handleInputChange('salaryInfo', 'hasAccommodation', e.target.checked)} disabled={disabled} />
                  <label htmlFor="hasAccommodation">Has In-Campus Accommodation</label>
                </div>
              </FormSection>

              {/* Section 7.1: Professional Experience (New) */}
              <FormSection id="professionalExperience" title="Professional Experience" icon="💼" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('professionalExperience')}>
                {formData.professionalExperience.map((exp, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">Experience {index + 1}</span>
                      {formData.professionalExperience.length > 1 && (
                        <button type="button" className="delete-entry-btn" onClick={() => removeDynamicEntry('professionalExperience', index)} disabled={disabled}>
                          ✕ Remove
                        </button>
                      )}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group">
                        <label>Organization Name</label>
                        <input type="text" value={exp.organizationName || ''} onChange={(e) => handleDynamicInputChange('professionalExperience', index, 'organizationName', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Designation</label>
                        <input type="text" value={exp.designation || ''} onChange={(e) => handleDynamicInputChange('professionalExperience', index, 'designation', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>From Date</label>
                        <CustomDatePicker
                          label="From Date"
                          selected={exp.fromDate ? new Date(exp.fromDate) : null}
                          onChange={(date) => handleDynamicInputChange('professionalExperience', index, 'fromDate', date ? date.toISOString().split('T')[0] : '')}
                          disabled={disabled}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                      <div className="form-group">
                        <label>To Date</label>
                        <CustomDatePicker
                          label="To Date"
                          selected={exp.toDate ? new Date(exp.toDate) : null}
                          onChange={(date) => handleDynamicInputChange('professionalExperience', index, 'toDate', date ? date.toISOString().split('T')[0] : '')}
                          disabled={disabled}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                      <div className="form-group">
                        <label>Total Years</label>
                        <input type="number" value={exp.totalYears || ''} onChange={(e) => handleDynamicInputChange('professionalExperience', index, 'totalYears', e.target.value)} disabled={disabled} step="0.1" />
                      </div>
                      <div className="form-group">
                        <label>Experience Type</label>
                        <select value={exp.experienceType || ''} onChange={(e) => handleDynamicInputChange('professionalExperience', index, 'experienceType', e.target.value)} disabled={disabled}>
                          <option value="">Select Type</option>
                          <option value="Industry">Industry</option>
                          <option value="Teaching">Teaching</option>
                          <option value="Research">Research</option>
                        </select>
                      </div>
                      <div className="form-group full-width">
                        <label>Responsibilities</label>
                        <textarea value={exp.responsibilities || ''} onChange={(e) => handleDynamicInputChange('professionalExperience', index, 'responsibilities', e.target.value)} disabled={disabled} rows="2" />
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`experienceCertificate_${index}`} label="📄 Experience Certificate" currentUrl={exp.experienceCertificate} />
                    </div>
                  </div>
                ))}

                {isEditable() && (
                  <button type="button" className="add-entry-btn" onClick={() => addDynamicEntry('professionalExperience')}>
                    ➕ Add Another Experience
                  </button>
                )}
              </FormSection>

              {/* Section 8: Education - Matriculation */}
              <FormSection id="educationMatriculation" title="Education - Matriculation (10th)" icon="📚" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('educationMatriculation')}>
                <div className="form-group">
                  <label>School Name</label>
                  <input type="text" value={formData.educationMatriculation.schoolName || ''} onChange={(e) => handleInputChange('educationMatriculation', 'schoolName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Board</label>
                  <input type="text" value={formData.educationMatriculation.board || ''} onChange={(e) => handleInputChange('educationMatriculation', 'board', e.target.value)} disabled={disabled} placeholder="CBSE/ICSE/State" />
                </div>
                <div className="form-group">
                  <label>Year of Passing</label>
                  <input type="text" value={formData.educationMatriculation.yearOfPassing || ''} onChange={(e) => handleInputChange('educationMatriculation', 'yearOfPassing', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Hall Ticket Number</label>
                  <input type="text" value={formData.educationMatriculation.hallTicketNo || ''} onChange={(e) => handleInputChange('educationMatriculation', 'hallTicketNo', e.target.value)} disabled={disabled} placeholder="Enter hall ticket/roll number" />
                </div>
                <div className="form-group">
                  <label>Grading Type</label>
                  <select value={formData.educationMatriculation.gradingType || ''} onChange={(e) => handleInputChange('educationMatriculation', 'gradingType', e.target.value)} disabled={disabled}>
                    <option value="">Select Type</option>
                    <option value="Percentage">Percentage</option>
                    <option value="CGPA">CGPA</option>
                  </select>
                </div>
                {formData.educationMatriculation.gradingType === 'Percentage' && (
                  <>
                    <div className="form-group">
                      <label>Max Percentage</label>
                      <input type="number" value={formData.educationMatriculation.maxPercentage || ''} onChange={(e) => handleInputChange('educationMatriculation', 'maxPercentage', e.target.value)} disabled={disabled} placeholder="100" min="0" max="100" />
                    </div>
                    <div className="form-group">
                      <label>Obtained Percentage</label>
                      <input type="number" value={formData.educationMatriculation.obtainedPercentage || ''} onChange={(e) => handleInputChange('educationMatriculation', 'obtainedPercentage', e.target.value)} disabled={disabled} placeholder="e.g., 85.5" min="0" max="100" step="0.01" />
                    </div>
                  </>
                )}
                {formData.educationMatriculation.gradingType === 'CGPA' && (
                  <>
                    <div className="form-group">
                      <label>Max CGPA</label>
                      <input type="number" value={formData.educationMatriculation.maxCgpa || ''} onChange={(e) => handleInputChange('educationMatriculation', 'maxCgpa', e.target.value)} disabled={disabled} placeholder="10" min="0" max="10" step="0.01" />
                    </div>
                    <div className="form-group">
                      <label>Obtained CGPA</label>
                      <input type="number" value={formData.educationMatriculation.obtainedCgpa || ''} onChange={(e) => handleInputChange('educationMatriculation', 'obtainedCgpa', e.target.value)} disabled={disabled} placeholder="e.g., 8.5" min="0" max="10" step="0.01" />
                    </div>
                  </>
                )}
                <div className="form-group full-width">
                  <label>Matriculation Certificate <span className="required">*</span></label>
                  <div className="file-upload-container">
                    <input
                      type="file"
                      id="cert_matriculation"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileUpload('certificate', 'matriculation', e.target.files[0])}
                      disabled={!isEditable() || uploading['certificate_matriculation']}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="cert_matriculation" className={`file-upload-btn ${certificates.matriculation ? 'has-file' : ''}`}>
                      {uploading['certificate_matriculation'] ? '⏳ Uploading...' : certificates.matriculation ? '✅ Re-upload' : '📤 Upload Certificate'}
                    </label>
                    {certificates.matriculation && (
                      <a href={certificates.matriculation} target="_blank" rel="noopener noreferrer" className="view-file-btn">
                        👁️ View
                      </a>
                    )}
                  </div>
                </div>
              </FormSection>

              {/* Section 9: Education - Intermediate */}
              <FormSection id="educationIntermediate" title="Education - Intermediate (12th/Diploma)" icon="📖" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('educationIntermediate')}>
                <div className="form-group">
                  <label>Education Type <span className="required">*</span></label>
                  <select value={formData.educationIntermediate.educationType || ''} onChange={(e) => handleInputChange('educationIntermediate', 'educationType', e.target.value)} disabled={disabled}>
                    <option value="">Select Type</option>
                    <option value="12th">12th (Intermediate)</option>
                    <option value="Diploma">Diploma</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>College/School Name</label>
                  <input type="text" value={formData.educationIntermediate.collegeName || ''} onChange={(e) => handleInputChange('educationIntermediate', 'collegeName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Board</label>
                  <input type="text" value={formData.educationIntermediate.board || ''} onChange={(e) => handleInputChange('educationIntermediate', 'board', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Stream</label>
                  <input type="text" value={formData.educationIntermediate.stream || ''} onChange={(e) => handleInputChange('educationIntermediate', 'stream', e.target.value)} disabled={disabled} placeholder="MPC/BiPC/CEC/etc" />
                </div>
                <div className="form-group">
                  <label>Year of Passing</label>
                  <input type="text" value={formData.educationIntermediate.yearOfPassing || ''} onChange={(e) => handleInputChange('educationIntermediate', 'yearOfPassing', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Hall Ticket Number</label>
                  <input type="text" value={formData.educationIntermediate.hallTicketNo || ''} onChange={(e) => handleInputChange('educationIntermediate', 'hallTicketNo', e.target.value)} disabled={disabled} placeholder="Enter hall ticket/roll number" />
                </div>
                <div className="form-group">
                  <label>Grading Type</label>
                  <select value={formData.educationIntermediate.gradingType || ''} onChange={(e) => handleInputChange('educationIntermediate', 'gradingType', e.target.value)} disabled={disabled}>
                    <option value="">Select Type</option>
                    <option value="Percentage">Percentage</option>
                    <option value="CGPA">CGPA</option>
                  </select>
                </div>
                {formData.educationIntermediate.gradingType === 'Percentage' && (
                  <>
                    <div className="form-group">
                      <label>Max Percentage</label>
                      <input type="number" value={formData.educationIntermediate.maxPercentage || ''} onChange={(e) => handleInputChange('educationIntermediate', 'maxPercentage', e.target.value)} disabled={disabled} placeholder="100" min="0" max="100" />
                    </div>
                    <div className="form-group">
                      <label>Obtained Percentage</label>
                      <input type="number" value={formData.educationIntermediate.obtainedPercentage || ''} onChange={(e) => handleInputChange('educationIntermediate', 'obtainedPercentage', e.target.value)} disabled={disabled} placeholder="e.g., 85.5" min="0" max="100" step="0.01" />
                    </div>
                  </>
                )}
                {formData.educationIntermediate.gradingType === 'CGPA' && (
                  <>
                    <div className="form-group">
                      <label>Max CGPA</label>
                      <input type="number" value={formData.educationIntermediate.maxCgpa || ''} onChange={(e) => handleInputChange('educationIntermediate', 'maxCgpa', e.target.value)} disabled={disabled} placeholder="10" min="0" max="10" step="0.01" />
                    </div>
                    <div className="form-group">
                      <label>Obtained CGPA</label>
                      <input type="number" value={formData.educationIntermediate.obtainedCgpa || ''} onChange={(e) => handleInputChange('educationIntermediate', 'obtainedCgpa', e.target.value)} disabled={disabled} placeholder="e.g., 8.5" min="0" max="10" step="0.01" />
                    </div>
                  </>
                )}
                <div className="form-group full-width">
                  <label>Intermediate Certificate <span className="required">*</span></label>
                  <div className="file-upload-container">
                    <input
                      type="file"
                      id="cert_intermediate"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileUpload('certificate', 'intermediate', e.target.files[0])}
                      disabled={!isEditable() || uploading['certificate_intermediate']}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="cert_intermediate" className={`file-upload-btn ${certificates.intermediate ? 'has-file' : ''}`}>
                      {uploading['certificate_intermediate'] ? '⏳ Uploading...' : certificates.intermediate ? '✅ Re-upload' : '📤 Upload Certificate'}
                    </label>
                    {certificates.intermediate && (
                      <a href={certificates.intermediate} target="_blank" rel="noopener noreferrer" className="view-file-btn">
                        👁️ View
                      </a>
                    )}
                  </div>
                </div>
              </FormSection>

              {/* Section 10: Education - UG (Dynamic Array) */}
              <FormSection id="educationUG" title="Education - Undergraduate (UG)" icon="🎓" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('educationUG')}>
                {formData.educationUG.map((ug, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">UG Qualification {index + 1}</span>
                      {formData.educationUG.length > 1 && (
                        <button type="button" className="delete-entry-btn" onClick={() => removeEducationEntry('educationUG', index)} disabled={disabled}>
                          ✕ Remove
                        </button>
                      )}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group">
                        <label>College Name</label>
                        <input type="text" value={ug.collegeName || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'collegeName', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>University</label>
                        <input type="text" value={ug.university || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'university', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Degree</label>
                        <input type="text" value={ug.degree || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'degree', e.target.value)} disabled={disabled} placeholder="B.Tech/B.E./B.Sc" />
                      </div>
                      <div className="form-group">
                        <label>Specialization</label>
                        <input type="text" value={ug.specialization || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'specialization', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Year of Passing</label>
                        <input type="text" value={ug.yearOfPassing || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'yearOfPassing', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Hall Ticket Number</label>
                        <input type="text" value={ug.hallTicketNo || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'hallTicketNo', e.target.value)} disabled={disabled} placeholder="Enter hall ticket/roll number" />
                      </div>
                      <div className="form-group">
                        <label>Grading Type</label>
                        <select value={ug.gradingType || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'gradingType', e.target.value)} disabled={disabled}>
                          <option value="">Select Type</option>
                          <option value="Percentage">Percentage</option>
                          <option value="CGPA">CGPA</option>
                        </select>
                      </div>
                      {ug.gradingType === 'Percentage' && (
                        <>
                          <div className="form-group">
                            <label>Max Percentage</label>
                            <input type="number" value={ug.maxPercentage || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'maxPercentage', e.target.value)} disabled={disabled} placeholder="100" min="0" max="100" />
                          </div>
                          <div className="form-group">
                            <label>Obtained Percentage</label>
                            <input type="number" value={ug.obtainedPercentage || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'obtainedPercentage', e.target.value)} disabled={disabled} placeholder="e.g., 85.5" min="0" max="100" step="0.01" />
                          </div>
                        </>
                      )}
                      {ug.gradingType === 'CGPA' && (
                        <>
                          <div className="form-group">
                            <label>Max CGPA</label>
                            <input type="number" value={ug.maxCgpa || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'maxCgpa', e.target.value)} disabled={disabled} placeholder="10" min="0" max="10" step="0.01" />
                          </div>
                          <div className="form-group">
                            <label>Obtained CGPA</label>
                            <input type="number" value={ug.obtainedCgpa || ''} onChange={(e) => handleArrayInputChange('educationUG', index, 'obtainedCgpa', e.target.value)} disabled={disabled} placeholder="e.g., 8.5" min="0" max="10" step="0.01" />
                          </div>
                        </>
                      )}
                    </div>
                    {/* Inline uploads */}
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`ugDegree_${index}`} label="🎓 Degree Certificate *" currentUrl={ug.degreeCertificate} />
                      <FileUploadField type="certificate" fileType={`ugConsolidated_${index}`} label="📋 Consolidated Marks *" currentUrl={ug.consolidatedMarks} />
                    </div>
                  </div>
                ))}

                {/* Add More Button */}
                {isEditable() && (
                  <button type="button" className="add-entry-btn" onClick={() => addEducationEntry('educationUG')}>
                    ➕ Add Another UG Qualification
                  </button>
                )}
              </FormSection>

              {/* Section 11: Education - PG (Dynamic Array) */}
              <FormSection id="educationPG" title="Education - Postgraduate (PG)" icon="🎓" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('educationPG')}>
                {formData.educationPG.map((pg, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">PG Qualification {index + 1}</span>
                      {formData.educationPG.length > 1 && (
                        <button type="button" className="delete-entry-btn" onClick={() => removeEducationEntry('educationPG', index)} disabled={disabled}>
                          ✕ Remove
                        </button>
                      )}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group">
                        <label>College Name</label>
                        <input type="text" value={pg.collegeName || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'collegeName', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>University</label>
                        <input type="text" value={pg.university || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'university', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Degree</label>
                        <input type="text" value={pg.degree || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'degree', e.target.value)} disabled={disabled} placeholder="M.Tech/M.E./M.Sc" />
                      </div>
                      <div className="form-group">
                        <label>Specialization</label>
                        <input type="text" value={pg.specialization || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'specialization', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Year of Passing</label>
                        <input type="text" value={pg.yearOfPassing || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'yearOfPassing', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Hall Ticket Number</label>
                        <input type="text" value={pg.hallTicketNo || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'hallTicketNo', e.target.value)} disabled={disabled} placeholder="Enter hall ticket/roll number" />
                      </div>
                      <div className="form-group">
                        <label>Grading Type</label>
                        <select value={pg.gradingType || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'gradingType', e.target.value)} disabled={disabled}>
                          <option value="">Select Type</option>
                          <option value="Percentage">Percentage</option>
                          <option value="CGPA">CGPA</option>
                        </select>
                      </div>
                      {pg.gradingType === 'Percentage' && (
                        <>
                          <div className="form-group">
                            <label>Max Percentage</label>
                            <input type="number" value={pg.maxPercentage || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'maxPercentage', e.target.value)} disabled={disabled} placeholder="100" min="0" max="100" />
                          </div>
                          <div className="form-group">
                            <label>Obtained Percentage</label>
                            <input type="number" value={pg.obtainedPercentage || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'obtainedPercentage', e.target.value)} disabled={disabled} placeholder="e.g., 85.5" min="0" max="100" step="0.01" />
                          </div>
                        </>
                      )}
                      {pg.gradingType === 'CGPA' && (
                        <>
                          <div className="form-group">
                            <label>Max CGPA</label>
                            <input type="number" value={pg.maxCgpa || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'maxCgpa', e.target.value)} disabled={disabled} placeholder="10" min="0" max="10" step="0.01" />
                          </div>
                          <div className="form-group">
                            <label>Obtained CGPA</label>
                            <input type="number" value={pg.obtainedCgpa || ''} onChange={(e) => handleArrayInputChange('educationPG', index, 'obtainedCgpa', e.target.value)} disabled={disabled} placeholder="e.g., 8.5" min="0" max="10" step="0.01" />
                          </div>
                        </>
                      )}
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`pgDegree_${index}`} label="🎓 PG Degree Certificate" currentUrl={pg.degreeCertificate} />
                      <FileUploadField type="certificate" fileType={`pgConsolidated_${index}`} label="📋 PG Consolidated Marks" currentUrl={pg.consolidatedMarks} />
                    </div>
                  </div>
                ))}

                {isEditable() && (
                  <button type="button" className="add-entry-btn" onClick={() => addEducationEntry('educationPG')}>
                    ➕ Add Another PG Qualification
                  </button>
                )}
              </FormSection>

              {/* Section 12: Education - PhD (Dynamic Array) */}
              <FormSection id="educationPhD" title="Education - PhD" icon="🎓" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('educationPhD')}>
                {formData.educationPhD.map((phd, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">PhD {index + 1}</span>
                      {formData.educationPhD.length > 1 && (
                        <button type="button" className="delete-entry-btn" onClick={() => removeEducationEntry('educationPhD', index)} disabled={disabled}>
                          ✕ Remove
                        </button>
                      )}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group">
                        <label>University</label>
                        <input type="text" value={phd.university || ''} onChange={(e) => handleArrayInputChange('educationPhD', index, 'university', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group full-width">
                        <label>Research Topic</label>
                        <input type="text" value={phd.topic || ''} onChange={(e) => handleArrayInputChange('educationPhD', index, 'topic', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Year of Completion</label>
                        <input type="text" value={phd.yearOfCompletion || ''} onChange={(e) => handleArrayInputChange('educationPhD', index, 'yearOfCompletion', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Guide Name</label>
                        <input type="text" value={phd.guideName || ''} onChange={(e) => handleArrayInputChange('educationPhD', index, 'guideName', e.target.value)} disabled={disabled} />
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`phdCertificate_${index}`} label="🎓 PhD Certificate" currentUrl={phd.phdCertificate} />
                      <FileUploadField type="certificate" fileType={`phdThesis_${index}`} label="📚 Thesis Document" currentUrl={phd.thesis} />
                    </div>
                  </div>
                ))}

                {isEditable() && (
                  <button type="button" className="add-entry-btn" onClick={() => addEducationEntry('educationPhD')}>
                    ➕ Add Another PhD
                  </button>
                )}
              </FormSection>

              {/* Section: Education - Post-Doctoral */}
              <FormSection id="educationPostDoc" title="Education - Post-Doctoral" icon="🎓" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('educationPostDoc')}>
                {formData.educationPostDoc.map((postDoc, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">Post-Doc {index + 1}</span>
                      {formData.educationPostDoc.length > 1 && (
                        <button type="button" className="delete-entry-btn" onClick={() => removeEducationEntry('educationPostDoc', index)} disabled={disabled}>
                          ✕ Remove
                        </button>
                      )}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group">
                        <label>University</label>
                        <input type="text" value={postDoc.university || ''} onChange={(e) => handleArrayInputChange('educationPostDoc', index, 'university', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group full-width">
                        <label>Research Area</label>
                        <input type="text" value={postDoc.researchArea || ''} onChange={(e) => handleArrayInputChange('educationPostDoc', index, 'researchArea', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Year of Completion</label>
                        <input type="text" value={postDoc.yearOfCompletion || ''} onChange={(e) => handleArrayInputChange('educationPostDoc', index, 'yearOfCompletion', e.target.value)} disabled={disabled} />
                      </div>
                      <div className="form-group">
                        <label>Post-Doc Mentor</label>
                        <input type="text" value={postDoc.postDocMentor || ''} onChange={(e) => handleArrayInputChange('educationPostDoc', index, 'postDocMentor', e.target.value)} disabled={disabled} />
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`postDocCertificate_${index}`} label="🎓 Post-Doc Certificate" currentUrl={postDoc.postDocCertificate} />
                      <FileUploadField type="certificate" fileType={`postDocResearch_${index}`} label="📚 Research Document" currentUrl={postDoc.researchDocument} />
                    </div>
                  </div>
                ))}

                {isEditable() && (
                  <button type="button" className="add-entry-btn" onClick={() => addEducationEntry('educationPostDoc')}>
                    ➕ Add Post-Doctoral
                  </button>
                )}
              </FormSection>

              {/* Section 13: Certifications (Dynamic) */}
              <FormSection id="certifications" title="Certifications & Qualifications" icon="📜" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('certifications')}>

                {/* Competitive Exams Subsection */}
                <div className="cert-subsection">
                  <div className="cert-subsection-header">
                    <span className="cert-subsection-icon">🏆</span>
                    <h4 className="cert-subsection-title">Competitive Exams</h4>
                  </div>

                  <div className="cert-cards-grid">
                    {/* NET/SET Card */}
                    <div className="cert-card">
                      <div className="cert-card-header">
                        <span className="cert-badge net">NET/SET/SLET</span>
                      </div>
                      <div className="cert-card-body">
                        <div className="cert-field">
                          <label>Details/Subject</label>
                          <input type="text" value={formData.certifications.netSetSlet || ''} onChange={(e) => handleInputChange('certifications', 'netSetSlet', e.target.value)} disabled={disabled} placeholder="e.g., UGC NET - Computer Science" />
                        </div>
                        <div className="cert-field-row">
                          <div className="cert-field small">
                            <label>Year</label>
                            <input type="text" value={formData.certifications.netSetSletYear || ''} onChange={(e) => handleInputChange('certifications', 'netSetSletYear', e.target.value)} disabled={disabled} placeholder="2023" />
                          </div>
                          <div className="cert-upload-area">
                            <FileUploadField type="certificate" fileType="netSetCert" label="📤 Certificate" currentUrl={formData.certifications.netSetCertificate} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* GATE Card */}
                    <div className="cert-card">
                      <div className="cert-card-header">
                        <span className="cert-badge gate">GATE</span>
                      </div>
                      <div className="cert-card-body">
                        <div className="cert-field">
                          <label>Score / Percentile</label>
                          <input type="text" value={formData.certifications.gate || ''} onChange={(e) => handleInputChange('certifications', 'gate', e.target.value)} disabled={disabled} placeholder="e.g., Score: 520, AIR: 1500" />
                        </div>
                        <div className="cert-field-row">
                          <div className="cert-field small">
                            <label>Year</label>
                            <input type="text" value={formData.certifications.gateYear || ''} onChange={(e) => handleInputChange('certifications', 'gateYear', e.target.value)} disabled={disabled} placeholder="2023" />
                          </div>
                          <div className="cert-upload-area">
                            <FileUploadField type="certificate" fileType="gateCert" label="📤 Scorecard" currentUrl={formData.certifications.gateCertificate} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* NPTEL/Online Courses Subsection */}
                <div className="cert-subsection">
                  <div className="cert-subsection-header">
                    <span className="cert-subsection-icon">🎓</span>
                    <h4 className="cert-subsection-title">NPTEL / Online Courses</h4>
                  </div>

                  <div className="cert-course-list">
                    {formData.certifications.nptelCourses.length === 0 && (
                      <p style={{ color: '#6b7280', fontSize: '0.9rem', margin: '0.5rem 0' }}>No NPTEL courses added. Click the button below to add.</p>
                    )}
                    {formData.certifications.nptelCourses.map((course, index) => (
                      <div key={index} className="cert-course-item">
                        <span className="cert-course-number">{index + 1}</span>
                        <input
                          type="text"
                          value={course.name || ''}
                          onChange={(e) => handleCourseChange('nptelCourses', index, 'name', e.target.value)}
                          disabled={disabled}
                          placeholder="Enter course name (e.g., Machine Learning - IIT Madras)"
                          className="cert-course-input"
                        />
                        <input
                          type="number"
                          value={course.credits || ''}
                          onChange={(e) => handleCourseChange('nptelCourses', index, 'credits', e.target.value)}
                          disabled={disabled}
                          placeholder="Credits"
                          className="cert-credits-input"
                          style={{ width: '80px', marginLeft: '8px' }}
                        />
                        <div className="cert-course-upload">
                          <FileUploadField type="certificate" fileType={`nptel_${index}`} label="📤" currentUrl={course.certificate} />
                        </div>
                        <button type="button" className="cert-remove-btn" onClick={() => removeCourseEntry('nptelCourses', index)} disabled={disabled} title="Remove">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="cert-add-btn" onClick={() => addCourseEntry('nptelCourses')} disabled={disabled}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                    Add NPTEL Course
                  </button>
                </div>

                {/* Professional Certifications Subsection */}
                <div className="cert-subsection">
                  <div className="cert-subsection-header">
                    <span className="cert-subsection-icon">💼</span>
                    <h4 className="cert-subsection-title">Professional Certifications</h4>
                  </div>

                  <div className="cert-course-list">
                    {formData.certifications.additionalCourses.length === 0 && (
                      <p style={{ color: '#6b7280', fontSize: '0.9rem', margin: '0.5rem 0' }}>No certifications added. Click the button below to add.</p>
                    )}
                    {formData.certifications.additionalCourses.map((course, index) => (
                      <div key={index} className="cert-course-item">
                        <span className="cert-course-number">{index + 1}</span>
                        <input
                          type="text"
                          value={course.name || ''}
                          onChange={(e) => handleCourseChange('additionalCourses', index, 'name', e.target.value)}
                          disabled={disabled}
                          placeholder="e.g., AWS Solutions Architect, Python Professional"
                          className="cert-course-input"
                        />
                        <input
                          type="number"
                          value={course.credits || ''}
                          onChange={(e) => handleCourseChange('additionalCourses', index, 'credits', e.target.value)}
                          disabled={disabled}
                          placeholder="Credits"
                          className="cert-credits-input"
                          style={{ width: '80px', marginLeft: '8px' }}
                        />
                        <div className="cert-course-upload">
                          <FileUploadField type="certificate" fileType={`addCourse_${index}`} label="📤" currentUrl={course.certificate} />
                        </div>
                        <button type="button" className="cert-remove-btn" onClick={() => removeCourseEntry('additionalCourses', index)} disabled={disabled} title="Remove">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="cert-add-btn" onClick={() => addCourseEntry('additionalCourses')} disabled={disabled}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                    Add Certification
                  </button>
                </div>

                {/* Highest Qualification */}
                <div className="cert-subsection">
                  <div className="cert-subsection-header">
                    <span className="cert-subsection-icon">🎯</span>
                    <h4 className="cert-subsection-title">Overall Summary</h4>
                  </div>
                  <div className="form-group">
                    <label>Highest Qualification Achieved</label>
                    <input type="text" value={formData.certifications.highestQualification || ''} onChange={(e) => handleInputChange('certifications', 'highestQualification', e.target.value)} disabled={disabled} placeholder="e.g., Ph.D in Computer Science, M.Tech with NET Qualified" />
                  </div>
                </div>
              </FormSection>

              {/* Step 4: R&D Contributions Section */}

              {/* 1. Paper Publications */}
              <FormSection id="journalArticles" title="Paper Publications" icon={<ResearchIcon size={20} />} expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('journalArticles')}>
                {formData.journalArticles.map((item, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">Paper Publication - {index + 1} {getVerificationBadge(item.verificationStatus)}</span>
                      {(isEditable() || canEditRndEntry('journalArticles', index)) && (
                        <button type="button" className="delete-entry-btn" onClick={() => removeDynamicEntry('journalArticles', index)} disabled={!canEditRndEntry('journalArticles', index) || saving}>✕ Remove</button>
                      )}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group">
                        <label>Type of Publication</label>
                        <select value={item.typeOfPublication || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'typeOfPublication', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving}>
                          <option value="">Select</option>
                          <option value="Journal Article">Journal Article</option>
                          <option value="Conference Proceeding">Conference Proceeding</option>
                          <option value="Book Chapter">Book Chapter</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Article Scope</label>
                        <select value={item.articleType || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'articleType', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving}>
                          <option value="">Select</option>
                          <option value="National">National</option>
                          <option value="International">International</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Number of Authors</label>
                        <input type="number" min="1" max="20" value={item.numberOfAuthors || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'numberOfAuthors', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving} placeholder="e.g., 3" />
                      </div>
                      {item.numberOfAuthors && parseInt(item.numberOfAuthors) > 0 && (
                        <div className="form-group full-width">
                          <label>Author Names</label>
                          <div className="authors-list">
                            {Array.from({ length: Math.min(parseInt(item.numberOfAuthors) || 0, 20) }, (_, i) => (
                              <div key={i} className="author-input-row" style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                                <span style={{ minWidth: '80px', fontSize: '0.85rem', color: '#6b7280' }}>Author {i + 1}:</span>
                                <input
                                  type="text"
                                  value={(item.authorNames && item.authorNames[i]) || ''}
                                  onChange={(e) => {
                                    const newNames = [...(item.authorNames || [])];
                                    newNames[i] = e.target.value;
                                    handleDynamicInputChange('journalArticles', index, 'authorNames', newNames);
                                  }}
                                  disabled={!canEditRndEntry('journalArticles', index) || saving}
                                  placeholder={`Enter Author ${i + 1} name`}
                                  style={{ flex: 1 }}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="form-group">
                        <label>Author Position</label>
                        <select value={item.authorPosition || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'authorPosition', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving}>
                          <option value="">Select</option>
                          {item.numberOfAuthors && parseInt(item.numberOfAuthors) > 0 ? (
                            <>
                              {Array.from({ length: Math.min(parseInt(item.numberOfAuthors) || 0, 20) }, (_, i) => (
                                <option key={i} value={`${i + 1}${i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'} Author`}>
                                  {i + 1}{i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'} Author
                                </option>
                              ))}
                              <option value="Corresponding Author">Corresponding Author</option>
                              <option value="Co-Author">Co-Author</option>
                            </>
                          ) : (
                            <>
                              <option value="1st Author">1st Author</option>
                              <option value="2nd Author">2nd Author</option>
                              <option value="3rd Author">3rd Author</option>
                              <option value="Corresponding Author">Corresponding Author</option>
                              <option value="Co-Author">Co-Author</option>
                            </>
                          )}
                        </select>
                      </div>
                      <div className="form-group full-width">
                        <label>Journal Name</label>
                        <input type="text" value={item.journalName || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'journalName', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Indexing</label>
                        <select value={item.indexing || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'indexing', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving}>
                          <option value="">Select</option>
                          <option value="SCI">SCI</option>
                          <option value="SCIE">SCIE</option>
                          <option value="ESCI">ESCI</option>
                          <option value="WOS">WOS</option>
                          <option value="Scopus">Scopus</option>
                          <option value="Peer Reviewed">Peer Reviewed</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Publication Year</label>
                        <input type="text" value={item.publicationYear || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'publicationYear', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>ISSN No.</label>
                        <input type="text" value={item.issnNo || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'issnNo', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Volume Number</label>
                        <input type="text" value={item.volumeNumber || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'volumeNumber', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Issue Number</label>
                        <input type="text" value={item.issueNumber || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'issueNumber', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Pages From</label>
                        <input type="number" value={item.pagesFrom || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'pagesFrom', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Pages To</label>
                        <input type="number" value={item.pagesTo || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'pagesTo', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving} />
                      </div>
                      <div className="form-group full-width">
                        <label>Article Link</label>
                        <input type="text" value={item.articleLink || ''} onChange={(e) => handleDynamicInputChange('journalArticles', index, 'articleLink', e.target.value)} disabled={!canEditRndEntry('journalArticles', index) || saving} />
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`journalProof_${index}`} label="📄 Proof of Publication (1MB Limit)" currentUrl={item.proofOfPublication} disabled={!canEditRndEntry('journalArticles', index) || saving} />
                    </div>
                  </div>
                ))}
                {(isEditable() || isRndReadOnly()) && (
                  <div className="section-actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button type="button" className="add-entry-btn" onClick={() => addDynamicEntry('journalArticles')}>➕ Add Paper Publication</button>
                    {formData.journalArticles.some(item => item.verificationStatus === 'pending' || !item.verificationStatus) && (
                      <button type="button" className="submit-updates-btn" onClick={() => handleSectionVerification('journalArticles')}>
                        ✅ Submit Paper Updates
                      </button>
                    )}
                  </div>
                )}
              </FormSection>

              {/* 2. Patents */}
              <FormSection id="patents" title="Patents" icon="💡" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('patents')}>
                {formData.patents.map((item, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">Patent {index + 1} {getVerificationBadge(item.verificationStatus)}</span>
                      {(isEditable() || canEditRndEntry('patents', index)) && <button type="button" className="delete-entry-btn" onClick={() => removeDynamicEntry('patents', index)} disabled={!canEditRndEntry('patents', index) || saving}>✕ Remove</button>}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group full-width">
                        <label>Title of Patent</label>
                        <input type="text" value={item.patentTitle || ''} onChange={(e) => handleDynamicInputChange('patents', index, 'patentTitle', e.target.value)} disabled={!canEditRndEntry('patents', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Patent Type</label>
                        <select value={item.patentType || ''} onChange={(e) => handleDynamicInputChange('patents', index, 'patentType', e.target.value)} disabled={!canEditRndEntry('patents', index) || saving}>
                          <option value="">Select</option>
                          <option value="National">National</option>
                          <option value="International">International</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Country Name</label>
                        <input type="text" value={item.countryName || ''} onChange={(e) => handleDynamicInputChange('patents', index, 'countryName', e.target.value)} disabled={!canEditRndEntry('patents', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>App. Number</label>
                        <input type="text" value={item.applicationNumber || ''} onChange={(e) => handleDynamicInputChange('patents', index, 'applicationNumber', e.target.value)} disabled={!canEditRndEntry('patents', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Filing Date</label>
                        <CustomDatePicker
                          label="Filing Date"
                          selected={item.filingDate ? new Date(item.filingDate) : null}
                          onChange={(date) => handleDynamicInputChange('patents', index, 'filingDate', date ? date.toISOString().split('T')[0] : '')}
                          disabled={!canEditRndEntry('patents', index) || saving}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                      <div className="form-group">
                        <label>Publication Date</label>
                        <CustomDatePicker
                          label="Publication Date"
                          selected={item.publicationDate ? new Date(item.publicationDate) : null}
                          onChange={(date) => handleDynamicInputChange('patents', index, 'publicationDate', date ? date.toISOString().split('T')[0] : '')}
                          disabled={!canEditRndEntry('patents', index) || saving}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                      <div className="form-group">
                        <label>Journal Number</label>
                        <input type="text" value={item.publishedJournalNumber || ''} onChange={(e) => handleDynamicInputChange('patents', index, 'publishedJournalNumber', e.target.value)} disabled={!canEditRndEntry('patents', index) || saving} />
                      </div>
                      <div className="form-group full-width">
                        <label>Patent Web Link</label>
                        <input type="text" value={item.patentWebLink || ''} onChange={(e) => handleDynamicInputChange('patents', index, 'patentWebLink', e.target.value)} disabled={!canEditRndEntry('patents', index) || saving} />
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`patentProof_${index}`} label="📄 Patent Document" currentUrl={item.proofDocument} disabled={!canEditRndEntry('patents', index) || saving} />
                    </div>
                  </div>
                ))}
                {(isEditable() || isRndReadOnly()) && (
                  <div className="section-actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button type="button" className="add-entry-btn" onClick={() => addDynamicEntry('patents')}>➕ Add Patent</button>
                    {formData.patents.some(item => item.verificationStatus === 'pending' || !item.verificationStatus) && (
                      <button type="button" className="submit-updates-btn" onClick={() => handleSectionVerification('patents')}>
                        ✅ Submit Patent Updates
                      </button>
                    )}
                  </div>
                )}
              </FormSection>

              {/* 3. Books */}
              <FormSection id="books" title="Books" icon="📚" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('books')}>
                {formData.books.map((item, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">Book {index + 1} {getVerificationBadge(item.verificationStatus)}</span>
                      {(isEditable() || canEditRndEntry('books', index)) && <button type="button" className="delete-entry-btn" onClick={() => removeDynamicEntry('books', index)} disabled={!canEditRndEntry('books', index) || saving}>✕ Remove</button>}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group full-width">
                        <label>Book Title</label>
                        <input type="text" value={item.bookTitle || ''} onChange={(e) => handleDynamicInputChange('books', index, 'bookTitle', e.target.value)} disabled={!canEditRndEntry('books', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Are you a Corresponding Author?</label>
                        <select value={item.isCorrespondingAuthor || ''} onChange={(e) => handleDynamicInputChange('books', index, 'isCorrespondingAuthor', e.target.value)} disabled={!canEditRndEntry('books', index) || saving}>
                          <option value="">Select</option>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Number of Authors</label>
                        <input type="number" min="1" max="20" value={item.numberOfAuthors || ''} onChange={(e) => handleDynamicInputChange('books', index, 'numberOfAuthors', e.target.value)} disabled={!canEditRndEntry('books', index) || saving} placeholder="e.g., 3" />
                      </div>
                      {item.numberOfAuthors && parseInt(item.numberOfAuthors) > 0 && (
                        <div className="form-group full-width">
                          <label>Author Names</label>
                          <div className="authors-list">
                            {Array.from({ length: Math.min(parseInt(item.numberOfAuthors) || 0, 20) }, (_, i) => (
                              <div key={i} className="author-input-row" style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                                <span style={{ minWidth: '80px', fontSize: '0.85rem', color: '#6b7280' }}>Author {i + 1}:</span>
                                <input
                                  type="text"
                                  value={(item.authorNames && item.authorNames[i]) || ''}
                                  onChange={(e) => {
                                    const newNames = [...(item.authorNames || [])];
                                    newNames[i] = e.target.value;
                                    handleDynamicInputChange('books', index, 'authorNames', newNames);
                                  }}
                                  disabled={!canEditRndEntry('books', index) || saving}
                                  placeholder={`Enter Author ${i + 1} name`}
                                  style={{ flex: 1 }}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="form-group">
                        <label>Publish Type</label>
                        <select value={item.publishType || ''} onChange={(e) => handleDynamicInputChange('books', index, 'publishType', e.target.value)} disabled={!canEditRndEntry('books', index) || saving}>
                          <option value="">Select</option>
                          <option value="National">National</option>
                          <option value="International">International</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Publisher</label>
                        <input type="text" value={item.publisherName || ''} onChange={(e) => handleDynamicInputChange('books', index, 'publisherName', e.target.value)} disabled={!canEditRndEntry('books', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>ISBN/ISSN Number</label>
                        <input type="text" value={item.isbnNumber || ''} onChange={(e) => handleDynamicInputChange('books', index, 'isbnNumber', e.target.value)} disabled={!canEditRndEntry('books', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Publication Year</label>
                        <input type="text" value={item.publicationYear || ''} onChange={(e) => handleDynamicInputChange('books', index, 'publicationYear', e.target.value)} disabled={!canEditRndEntry('books', index) || saving} />
                      </div>
                      <div className="form-group full-width">
                        <label>Book Link</label>
                        <input type="text" value={item.bookLink || ''} onChange={(e) => handleDynamicInputChange('books', index, 'bookLink', e.target.value)} disabled={!canEditRndEntry('books', index) || saving} />
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`bookProof_${index}`} label="📄 Book Proof" currentUrl={item.proofDocument} disabled={!canEditRndEntry('books', index) || saving} />
                    </div>
                  </div>
                ))}
                {(isEditable() || isRndReadOnly()) && (
                  <div className="section-actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button type="button" className="add-entry-btn" onClick={() => addDynamicEntry('books')}>➕ Add Book</button>
                    {formData.books.some(item => item.verificationStatus === 'pending' || !item.verificationStatus) && (
                      <button type="button" className="submit-updates-btn" onClick={() => handleSectionVerification('books')}>
                        ✅ Submit Book Updates
                      </button>
                    )}
                  </div>
                )}
              </FormSection>

              {/* 4. Grants */}
              <FormSection id="grants" title="Grants & Funded Projects" icon="💰" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('grants')}>
                {formData.grants.map((item, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">Project {index + 1} {getVerificationBadge(item.verificationStatus)}</span>
                      {(isEditable() || canEditRndEntry('grants', index)) && <button type="button" className="delete-entry-btn" onClick={() => removeDynamicEntry('grants', index)} disabled={!canEditRndEntry('grants', index) || saving}>✕ Remove</button>}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group full-width">
                        <label>Project Title</label>
                        <input type="text" value={item.projectTitle || ''} onChange={(e) => handleDynamicInputChange('grants', index, 'projectTitle', e.target.value)} disabled={!canEditRndEntry('grants', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Grant Type</label>
                        <select value={item.grantType || ''} onChange={(e) => handleDynamicInputChange('grants', index, 'grantType', e.target.value)} disabled={!canEditRndEntry('grants', index) || saving}>
                          <option value="">Select</option>
                          <option value="Government">Government</option>
                          <option value="Industry">Industry</option>
                          <option value="Internal">Internal</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Funding Agency</label>
                        <input type="text" value={item.fundingAgency || ''} onChange={(e) => handleDynamicInputChange('grants', index, 'fundingAgency', e.target.value)} disabled={!canEditRndEntry('grants', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Amount (₹)</label>
                        <input type="number" value={item.sanctionedAmount || ''} onChange={(e) => handleDynamicInputChange('grants', index, 'sanctionedAmount', e.target.value)} disabled={!canEditRndEntry('grants', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Start Date</label>
                        <CustomDatePicker
                          label="Start Date"
                          selected={item.projectDurationFrom ? new Date(item.projectDurationFrom) : null}
                          onChange={(date) => handleDynamicInputChange('grants', index, 'projectDurationFrom', date ? date.toISOString().split('T')[0] : '')}
                          disabled={!canEditRndEntry('grants', index) || saving}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                      <div className="form-group">
                        <label>End Date</label>
                        <CustomDatePicker
                          label="End Date"
                          selected={item.projectDurationTo ? new Date(item.projectDurationTo) : null}
                          onChange={(date) => handleDynamicInputChange('grants', index, 'projectDurationTo', date ? date.toISOString().split('T')[0] : '')}
                          disabled={!canEditRndEntry('grants', index) || saving}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                      <div className="form-group">
                        <label>Role</label>
                        <select value={item.role || ''} onChange={(e) => handleDynamicInputChange('grants', index, 'role', e.target.value)} disabled={!canEditRndEntry('grants', index) || saving}>
                          <option value="">Select</option>
                          <option value="Principal Investigator">Principal Investigator</option>
                          <option value="Co-Investigator">Co-Investigator</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Status</label>
                        <select value={item.projectStatus || ''} onChange={(e) => handleDynamicInputChange('grants', index, 'projectStatus', e.target.value)} disabled={!canEditRndEntry('grants', index) || saving}>
                          <option value="">Select</option>
                          <option value="Ongoing">Ongoing</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`grantProof_${index}`} label="📄 Grant Letter" currentUrl={item.proofDocument} disabled={!canEditRndEntry('grants', index) || saving} />
                    </div>
                  </div>
                ))}
                {(isEditable() || isRndReadOnly()) && (
                  <div className="section-actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button type="button" className="add-entry-btn" onClick={() => addDynamicEntry('grants')}>➕ Add Grant</button>
                    {formData.grants.some(item => item.verificationStatus === 'pending' || !item.verificationStatus) && (
                      <button type="button" className="submit-updates-btn" onClick={() => handleSectionVerification('grants')}>
                        ✅ Submit Grant Updates
                      </button>
                    )}
                  </div>
                )}
              </FormSection>

              {/* 5. Consultancy */}
              <FormSection id="consultancy" title="Consultancy" icon="🤝" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('consultancy')}>
                {formData.consultancy.map((item, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">Consultancy {index + 1} {getVerificationBadge(item.verificationStatus)}</span>
                      {(isEditable() || canEditRndEntry('consultancy', index)) && <button type="button" className="delete-entry-btn" onClick={() => removeDynamicEntry('consultancy', index)} disabled={!canEditRndEntry('consultancy', index) || saving}>✕ Remove</button>}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group full-width">
                        <label>Project Title</label>
                        <input type="text" value={item.projectTitle || ''} onChange={(e) => handleDynamicInputChange('consultancy', index, 'projectTitle', e.target.value)} disabled={!canEditRndEntry('consultancy', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Organization Name</label>
                        <input type="text" value={item.organizationName || ''} onChange={(e) => handleDynamicInputChange('consultancy', index, 'organizationName', e.target.value)} disabled={!canEditRndEntry('consultancy', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Amount (₹)</label>
                        <input type="number" value={item.consultancyAmount || ''} onChange={(e) => handleDynamicInputChange('consultancy', index, 'consultancyAmount', e.target.value)} disabled={!canEditRndEntry('consultancy', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>From Date</label>
                        <CustomDatePicker
                          label="From Date"
                          selected={item.durationFrom ? new Date(item.durationFrom) : null}
                          onChange={(date) => handleDynamicInputChange('consultancy', index, 'durationFrom', date ? date.toISOString().split('T')[0] : '')}
                          disabled={!canEditRndEntry('consultancy', index) || saving}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                      <div className="form-group">
                        <label>To Date</label>
                        <CustomDatePicker
                          label="To Date"
                          selected={item.durationTo ? new Date(item.durationTo) : null}
                          onChange={(date) => handleDynamicInputChange('consultancy', index, 'durationTo', date ? date.toISOString().split('T')[0] : '')}
                          disabled={!canEditRndEntry('consultancy', index) || saving}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`consultancyProof_${index}`} label="📄 Proof Document" currentUrl={item.proofDocument} disabled={!canEditRndEntry('consultancy', index) || saving} />
                    </div>
                  </div>
                ))}
                {(isEditable() || isRndReadOnly()) && (
                  <div className="section-actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button type="button" className="add-entry-btn" onClick={() => addDynamicEntry('consultancy')}>➕ Add Consultancy</button>
                    {formData.consultancy.some(item => item.verificationStatus === 'pending' || !item.verificationStatus) && (
                      <button type="button" className="submit-updates-btn" onClick={() => handleSectionVerification('consultancy')}>
                        ✅ Submit Consultancy Updates
                      </button>
                    )}
                  </div>
                )}
              </FormSection>

              {/* 6. MOOCs/Certifications */}
              <FormSection id="moocsCertifications" title="MOOCs & Certifications" icon="📜" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('moocsCertifications')}>
                {formData.moocsCertifications.map((item, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">Certification {index + 1} {getVerificationBadge(item.verificationStatus)}</span>
                      {(isEditable() || canEditRndEntry('moocsCertifications', index)) && <button type="button" className="delete-entry-btn" onClick={() => removeDynamicEntry('moocsCertifications', index)} disabled={!canEditRndEntry('moocsCertifications', index) || saving}>✕ Remove</button>}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group full-width">
                        <label>Course Name</label>
                        <input type="text" value={item.courseName || ''} onChange={(e) => handleDynamicInputChange('moocsCertifications', index, 'courseName', e.target.value)} disabled={!canEditRndEntry('moocsCertifications', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Platform (NPTEL/Coursera)</label>
                        <input type="text" value={item.platform || ''} onChange={(e) => handleDynamicInputChange('moocsCertifications', index, 'platform', e.target.value)} disabled={!canEditRndEntry('moocsCertifications', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Completion Date</label>
                        <CustomDatePicker
                          label="Completion Date"
                          selected={item.completionDate ? new Date(item.completionDate) : null}
                          onChange={(date) => handleDynamicInputChange('moocsCertifications', index, 'completionDate', date ? date.toISOString().split('T')[0] : '')}
                          disabled={!canEditRndEntry('moocsCertifications', index) || saving}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                      <div className="form-group">
                        <label>Certificate Link</label>
                        <input type="text" value={item.certificateLink || ''} onChange={(e) => handleDynamicInputChange('moocsCertifications', index, 'certificateLink', e.target.value)} disabled={!canEditRndEntry('moocsCertifications', index) || saving} />
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`moocsCertificate_${index}`} label="📄 Certificate" currentUrl={item.certificate} disabled={!canEditRndEntry('moocsCertifications', index) || saving} />
                    </div>
                  </div>
                ))}
                {(isEditable() || isRndReadOnly()) && (
                  <div className="section-actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button type="button" className="add-entry-btn" onClick={() => addDynamicEntry('moocsCertifications')}>➕ Add Certification</button>
                    {formData.moocsCertifications.some(item => item.verificationStatus === 'pending' || !item.verificationStatus) && (
                      <button type="button" className="submit-updates-btn" onClick={() => handleSectionVerification('moocsCertifications')}>
                        ✅ Submit Certification Updates
                      </button>
                    )}
                  </div>
                )}
              </FormSection>

              {/* 7. Participations */}
              <FormSection id="participations" title="Participations (Conferences/FDPs)" icon="🎤" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('participations')}>
                {formData.participations.map((item, index) => (
                  <div key={index} className="dynamic-entry">
                    <div className="entry-header">
                      <span className="entry-title">Event {index + 1} {getVerificationBadge(item.verificationStatus)}</span>
                      {(isEditable() || canEditRndEntry('participations', index)) && <button type="button" className="delete-entry-btn" onClick={() => removeDynamicEntry('participations', index)} disabled={!canEditRndEntry('participations', index) || saving}>✕ Remove</button>}
                    </div>
                    <div className="entry-fields">
                      <div className="form-group">
                        <label>Event Type</label>
                        <select value={item.eventType || ''} onChange={(e) => handleDynamicInputChange('participations', index, 'eventType', e.target.value)} disabled={!canEditRndEntry('participations', index) || saving}>
                          <option value="">Select</option>
                          <option value="Conference">Conference</option>
                          <option value="Workshop">Workshop</option>
                          <option value="FDP">FDP</option>
                          <option value="Seminar">Seminar</option>
                          <option value="Webinar">Webinar</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Event Scope</label>
                        <select value={item.eventScope || ''} onChange={(e) => handleDynamicInputChange('participations', index, 'eventScope', e.target.value)} disabled={!canEditRndEntry('participations', index) || saving}>
                          <option value="">Select</option>
                          <option value="National">National</option>
                          <option value="International">International</option>
                        </select>
                      </div>
                      <div className="form-group full-width">
                        <label>Event Title</label>
                        <input type="text" value={item.eventTitle || ''} onChange={(e) => handleDynamicInputChange('participations', index, 'eventTitle', e.target.value)} disabled={!canEditRndEntry('participations', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Name of the Organizer</label>
                        <input type="text" value={item.organizerName || ''} onChange={(e) => handleDynamicInputChange('participations', index, 'organizerName', e.target.value)} disabled={!canEditRndEntry('participations', index) || saving} />
                      </div>
                      <div className="form-group">
                        <label>Date</label>
                        <CustomDatePicker
                          label="Date"
                          selected={item.eventDate ? new Date(item.eventDate) : null}
                          onChange={(date) => handleDynamicInputChange('participations', index, 'eventDate', date ? date.toISOString().split('T')[0] : '')}
                          disabled={!canEditRndEntry('participations', index) || saving}
                          dateFormat="dd-MM-yyyy"
                          showYearDropdown
                          scrollableYearDropdown
                          placeholderText="dd-mm-yyyy"
                        />
                      </div>
                      <div className="form-group">
                        <label>Type of Attend</label>
                        <select value={item.attendanceType || ''} onChange={(e) => handleDynamicInputChange('participations', index, 'attendanceType', e.target.value)} disabled={!canEditRndEntry('participations', index) || saving}>
                          <option value="">Select</option>
                          <option value="Online">Online</option>
                          <option value="Offline">Offline</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Location</label>
                        <input type="text" value={item.location || ''} onChange={(e) => handleDynamicInputChange('participations', index, 'location', e.target.value)} disabled={!canEditRndEntry('participations', index) || saving} placeholder="City, Venue" />
                      </div>
                      <div className="form-group">
                        <label>Role</label>
                        <select value={item.roleInEvent || ''} onChange={(e) => handleDynamicInputChange('participations', index, 'roleInEvent', e.target.value)} disabled={!canEditRndEntry('participations', index) || saving}>
                          <option value="">Select</option>
                          <option value="participant">Participant</option>
                          <option value="presenter">Presenter</option>
                          <option value="organizer">Organizer</option>
                        </select>
                      </div>
                    </div>
                    <div className="upload-grid inline-uploads">
                      <FileUploadField type="certificate" fileType={`participationCertificate_${index}`} label="📄 Participation Certificate" currentUrl={item.certificate} disabled={!canEditRndEntry('participations', index) || saving} />
                    </div>
                  </div>
                ))}
                {(isEditable() || isRndReadOnly()) && (
                  <div className="section-actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button type="button" className="add-entry-btn" onClick={() => addDynamicEntry('participations')}>➕ Add Participation</button>
                    {formData.participations.some(item => item.verificationStatus === 'pending' || !item.verificationStatus) && (
                      <button type="button" className="submit-updates-btn" onClick={() => handleSectionVerification('participations')}>
                        ✅ Submit Updates
                      </button>
                    )}
                  </div>
                )}
              </FormSection>

              {/* Section 15: Statutory Info */}
              <FormSection id="statutoryInfo" title="Statutory Information" icon="📋" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('statutoryInfo')}>
                <div className="form-group">
                  <label>PF Number</label>
                  <input type="text" value={formData.statutoryInfo.pfNo || ''} onChange={(e) => handleInputChange('statutoryInfo', 'pfNo', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>PF UAN Number</label>
                  <input type="text" value={formData.statutoryInfo.pfUanNo || ''} onChange={(e) => handleInputChange('statutoryInfo', 'pfUanNo', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>ESI Number</label>
                  <input type="text" value={formData.statutoryInfo.esiNo || ''} onChange={(e) => handleInputChange('statutoryInfo', 'esiNo', e.target.value)} disabled={disabled} />
                </div>
              </FormSection>

              {/* Section 16: Bank Details */}
              <FormSection id="bankInfo" title="Bank Details" icon="🏦" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('bankInfo')}>
                <div className="form-group">
                  <label>Bank Name</label>
                  <input type="text" value={formData.bankInfo.bankName || ''} onChange={(e) => handleInputChange('bankInfo', 'bankName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Branch Name</label>
                  <input type="text" value={formData.bankInfo.branchName || ''} onChange={(e) => handleInputChange('bankInfo', 'branchName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Account Number</label>
                  <input type="text" value={formData.bankInfo.accountNo || ''} onChange={(e) => handleInputChange('bankInfo', 'accountNo', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>IFSC Code</label>
                  <input type="text" value={formData.bankInfo.ifscCode || ''} onChange={(e) => handleInputChange('bankInfo', 'ifscCode', e.target.value)} disabled={disabled} />
                </div>

                {/* Bank Passbook Upload */}
                <div className="form-group full-width">
                  <label>Bank Passbook Photo</label>
                  <div className="file-upload-container">
                    <input
                      type="file"
                      id="bank_passbook"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileUpload('document', 'passbook', e.target.files[0])}
                      disabled={!isEditable() || uploading['document_passbook']}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="bank_passbook" className={`file-upload-btn ${documents.passbook ? 'has-file' : ''}`}>
                      {uploading['document_passbook'] ? '⏳ Uploading...' : documents.passbook ? '✅ Re-upload' : '📤 Upload Passbook'}
                    </label>
                    {documents.passbook && (
                      <a href={documents.passbook} target="_blank" rel="noopener noreferrer" className="view-file-btn">
                        👁️ View
                      </a>
                    )}
                  </div>
                </div>
              </FormSection>

              {/* Section 17: Registration IDs (Dynamic) */}
              <FormSection id="registrationIds" title="Registration IDs" icon="🆔" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('registrationIds')}>
                <div className="form-group full-width">
                  <div className="info-notice">
                    Click the ➕ button next to each registration type if you have that ID to add the details.
                  </div>
                </div>

                {/* JNTUH Registration */}
                <div className="form-group full-width">
                  <div className="registration-toggle-header">
                    <span className="registration-label">JNTUH Registration ID</span>
                    {!formData.registrationIds.showJntuh ? (
                      <button
                        type="button"
                        className="add-registration-btn"
                        onClick={() => handleInputChange('registrationIds', 'showJntuh', true)}
                        disabled={disabled}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                        Add
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="remove-registration-btn"
                        onClick={() => {
                          handleInputChange('registrationIds', 'showJntuh', false);
                          handleInputChange('registrationIds', 'jntuhRegId', '');
                          handleInputChange('registrationIds', 'jntuhProof', null);
                        }}
                        disabled={disabled}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                        Remove
                      </button>
                    )}
                  </div>
                  {formData.registrationIds.showJntuh && (
                    <div className="registration-fields">
                      <div className="form-group">
                        <label>JNTUH ID</label>
                        <input type="text" value={formData.registrationIds.jntuhRegId || ''} onChange={(e) => handleInputChange('registrationIds', 'jntuhRegId', e.target.value)} disabled={disabled} placeholder="Enter JNTUH Registration ID" />
                      </div>
                      <FileUploadField type="certificate" fileType="jntuhProof" label="📤 Upload Proof" currentUrl={formData.registrationIds.jntuhProof} />
                    </div>
                  )}
                </div>

                {/* AICTE Registration */}
                <div className="form-group full-width">
                  <div className="registration-toggle-header">
                    <span className="registration-label">AICTE Registration ID</span>
                    {!formData.registrationIds.showAicte ? (
                      <button
                        type="button"
                        className="add-registration-btn"
                        onClick={() => handleInputChange('registrationIds', 'showAicte', true)}
                        disabled={disabled}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                        Add
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="remove-registration-btn"
                        onClick={() => {
                          handleInputChange('registrationIds', 'showAicte', false);
                          handleInputChange('registrationIds', 'aicteRegId', '');
                          handleInputChange('registrationIds', 'aicteProof', null);
                        }}
                        disabled={disabled}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                        Remove
                      </button>
                    )}
                  </div>
                  {formData.registrationIds.showAicte && (
                    <div className="registration-fields">
                      <div className="form-group">
                        <label>AICTE ID</label>
                        <input type="text" value={formData.registrationIds.aicteRegId || ''} onChange={(e) => handleInputChange('registrationIds', 'aicteRegId', e.target.value)} disabled={disabled} placeholder="Enter AICTE Registration ID" />
                      </div>
                      <FileUploadField type="certificate" fileType="aicteProof" label="📤 Upload Proof" currentUrl={formData.registrationIds.aicteProof} />
                    </div>
                  )}
                </div>
              </FormSection>

              {/* Section 18: Nominee Info */}
              <FormSection id="nomineeInfo" title="Nominee & Dependents" icon="👥" expandedSections={expandedSections} toggleSection={toggleSection} visible={shouldShowSection('nomineeInfo')}>
                <div className="form-group">
                  <label>Nominee Name</label>
                  <input type="text" value={formData.nomineeInfo.nomineeName || ''} onChange={(e) => handleInputChange('nomineeInfo', 'nomineeName', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Relationship with Nominee</label>
                  <input type="text" value={formData.nomineeInfo.nomineeRelationship || ''} onChange={(e) => handleInputChange('nomineeInfo', 'nomineeRelationship', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group">
                  <label>Nominee Contact</label>
                  <input type="tel" value={formData.nomineeInfo.nomineeContact || ''} onChange={(e) => handleInputChange('nomineeInfo', 'nomineeContact', e.target.value)} disabled={disabled} />
                </div>
                <div className="form-group full-width">
                  <label>Dependents Data</label>
                  <textarea value={formData.nomineeInfo.dependentsData || ''} onChange={(e) => handleInputChange('nomineeInfo', 'dependentsData', e.target.value)} disabled={disabled} rows="2" placeholder="List dependents with name, age, relationship" />
                </div>
              </FormSection>

              {/* Wizard Navigation */}
              <div className="wizard-navigation">
                <button
                  className="wizard-nav-btn prev-btn"
                  onClick={prevStep}
                  disabled={currentStep === 1}
                >
                  ← Previous
                </button>

                <div className="wizard-step-info">
                  <span>Step {currentStep} of {totalSteps}</span>
                  <strong>{wizardSteps.find(s => s.step === currentStep)?.title}</strong>
                </div>

                {currentStep < totalSteps ? (
                  <button className="wizard-nav-btn next-btn" onClick={nextStep}>
                    Next Step →
                  </button>
                ) : (
                  <div className="wizard-final-actions">
                    {(isEditable() || isRndReadOnly()) && (
                      <button className="preview-btn" onClick={handlePreviewSubmit} disabled={saving}>
                        👁️ Preview & Submit
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Validation Errors Display */}
              {formErrors.length > 0 && (
                <div className="validation-errors-panel">
                  <h4>⚠️ Please fix these issues before submitting:</h4>
                  <ul>
                    {formErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
            </main>

            {/* File Preview Modal */}
            {viewingFile && (
              <div className="file-viewer-modal" onClick={() => setViewingFile(null)}>
                <div className="file-viewer-content" onClick={e => e.stopPropagation()}>
                  <button className="close-viewer-btn" onClick={() => setViewingFile(null)}>✕</button>
                  {/* Check if it's a PDF */}
                  {viewingFile.toLowerCase().includes('.pdf') ? (
                    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                      {/* Direct iframe for PDF viewing */}
                      <iframe
                        src={viewingFile}
                        width="100%"
                        style={{ flex: 1, border: 'none', borderRadius: '8px 8px 0 0', minHeight: '500px' }}
                        title="PDF Viewer"
                      />
                      {/* Action buttons */}
                      <div style={{
                        display: 'flex',
                        justifyContent: 'center',
                        gap: '16px',
                        padding: '12px',
                        background: '#f8fafc',
                        borderTop: '1px solid #e2e8f0',
                        borderRadius: '0 0 8px 8px'
                      }}>
                        <a
                          href={viewingFile}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: '#4f46e5',
                            textDecoration: 'none',
                            fontWeight: 600,
                            padding: '10px 20px',
                            background: '#eef2ff',
                            borderRadius: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          🔗 Open in New Tab
                        </a>
                        <a
                          href={viewingFile}
                          download
                          style={{
                            color: '#16a34a',
                            textDecoration: 'none',
                            fontWeight: 600,
                            padding: '10px 20px',
                            background: '#f0fdf4',
                            borderRadius: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          📥 Download PDF
                        </a>
                      </div>
                    </div>
                  ) : (
                    <img src={viewingFile} alt="View" style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: '8px', margin: 'auto' }} />
                  )}
                </div>
              </div>
            )}
            {showPreview && (
              <div className="preview-modal-overlay" onClick={closePreview}>
                <div className="preview-modal" onClick={(e) => e.stopPropagation()}>
                  <div className="preview-header">
                    <h2>📋 Review Your Profile Before Submitting</h2>
                    <button className="close-preview-btn" onClick={closePreview}>✕</button>
                  </div>

                  <div className="preview-content">
                    {/* Basic Info Summary */}
                    <div className="preview-section">
                      <h3>👤 Personal Information</h3>
                      <div className="preview-grid">
                        <div><strong>Name:</strong> {formData.basicInfo.salutation} {formData.basicInfo.name} {formData.basicInfo.surname}</div>
                        <div><strong>DOB:</strong> {formData.basicInfo.dateOfBirth ? format(new Date(formData.basicInfo.dateOfBirth), 'dd-MM-yyyy') : '-'}</div>
                        <div><strong>Gender:</strong> {formData.basicInfo.gender}</div>
                        <div><strong>Blood Group:</strong> {formData.identityInfo.bloodGroup}</div>
                      </div>
                    </div>

                    {/* Contact Summary */}
                    <div className="preview-section">
                      <h3>📞 Contact Details</h3>
                      <div className="preview-grid">
                        <div><strong>Mobile:</strong> {formData.contactInfo.mobile}</div>
                        <div><strong>Email:</strong> {formData.contactInfo.personalEmail}</div>
                        <div><strong>Emergency:</strong> {formData.contactInfo.emergencyContact}</div>
                      </div>
                    </div>

                    {/* Professional Summary */}
                    <div className="preview-section">
                      <h3>💼 Professional Details</h3>
                      <div className="preview-grid">
                        <div><strong>Department:</strong> {formData.professionalInfo.departmentName}</div>
                        <div><strong>Designation:</strong> {formData.professionalInfo.designation}</div>
                        <div><strong>DOJ:</strong> {formData.professionalInfo.doj ? format(new Date(formData.professionalInfo.doj), 'dd-MM-yyyy') : '-'}</div>
                      </div>
                    </div>

                    {/* Documents Summary */}
                    <div className="preview-section">
                      <h3>📄 Uploaded Documents</h3>
                      <div className="preview-docs">
                        <span className={documents.aadhar ? 'doc-uploaded' : 'doc-missing'}>
                          {documents.aadhar ? '✅' : '❌'} Aadhar
                        </span>
                        <span className={documents.pan ? 'doc-uploaded' : 'doc-missing'}>
                          {documents.pan ? '✅' : '❌'} PAN
                        </span>
                        <span className={certificates.matriculation ? 'doc-uploaded' : 'doc-missing'}>
                          {certificates.matriculation ? '✅' : '❌'} Matriculation
                        </span>
                        <span className={certificates.intermediate ? 'doc-uploaded' : 'doc-missing'}>
                          {certificates.intermediate ? '✅' : '❌'} Intermediate
                        </span>
                        <span className={certificates.ugDegree || certificates.ugConsolidated ? 'doc-uploaded' : 'doc-missing'}>
                          {certificates.ugDegree || certificates.ugConsolidated ? '✅' : '❌'} UG Certificate
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="preview-actions">
                    <button className="preview-cancel-btn" onClick={closePreview}>
                      ← Go Back to Edit
                    </button>
                    <button
                      className="preview-submit-btn"
                      onClick={() => { closePreview(); handleSubmitForVerification(); }}
                      disabled={saving}
                    >
                      {saving ? 'Submitting...' : '✅ Confirm & Submit for Verification'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>



      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <p>Loading...</p>
        </div>
      )}
    </Layout>
  );
};

export default EmployeeDashboard;
