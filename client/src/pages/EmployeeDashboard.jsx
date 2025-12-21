import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileAPI, uploadAPI, validators } from '../services/api';
import './EmployeeDashboard.css';

// Define FormSection outside main component to prevent recreation on every render
// This is CRITICAL for input focus stability
const FormSection = ({ id, title, icon, children, expandedSections, toggleSection }) => (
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

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('profile');
  const [validationErrors, setValidationErrors] = useState({});
  
  // Profile state
  const [profile, setProfile] = useState(null);
  const [comments, setComments] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Documents and certificates state
  const [documents, setDocuments] = useState({ aadhar: null, pan: null, voterId: null, passport: null });
  const [certificates, setCertificates] = useState({ matriculation: null, intermediate: null, ug: null, pg: null, phd: null, experience: null });
  
  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    basicInfo: true,
    familyInfo: true,
    identityInfo: false,
    contactInfo: true,
    addressInfo: false,
    professionalInfo: true,
    salaryInfo: false,
    educationMatriculation: false,
    educationIntermediate: false,
    educationUG: false,
    educationPG: false,
    educationPhD: false,
    certifications: false,
    academicOutput: false,
    statutoryInfo: false,
    bankInfo: false,
    registrationIds: false,
    nomineeInfo: false
  });
  
  // Form state - all 18 sections
  const [formData, setFormData] = useState({
    basicInfo: {
      empId: '', salutation: '', name: '', surname: '', dateOfBirth: '', gender: '', profilePicture: ''
    },
    familyInfo: {
      fatherName: '', motherName: '', maritalStatus: '', spouseName: '', weddingDate: ''
    },
    identityInfo: {
      bloodGroup: '', aadhar: '', pan: '', voterId: '', passport: '', passportExpiry: ''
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
      schoolName: '', board: '', yearOfPassing: '', percentage: '', subjects: ''
    },
    educationIntermediate: {
      collegeName: '', board: '', stream: '', yearOfPassing: '', percentage: ''
    },
    educationUG: {
      collegeName: '', university: '', degree: '', specialization: '', yearOfPassing: '', percentage: ''
    },
    educationPG: {
      collegeName: '', university: '', degree: '', specialization: '', yearOfPassing: '', percentage: ''
    },
    educationPhD: {
      university: '', topic: '', yearOfCompletion: '', guideName: ''
    },
    certifications: {
      netSetSlet: '', netSetSletYear: '', nptelCourses: '', nptelCount: '', additionalCourses: '', highestQualification: ''
    },
    academicOutput: {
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
      jntuhRegId: '', aicteRegId: ''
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
    if (user.role !== 'Employee') {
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
      
      // Map API response to form data
      const data = res.data;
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
        educationUG: { ...prev.educationUG, ...data.educationUG },
        educationPG: { ...prev.educationPG, ...data.educationPG },
        educationPhD: { ...prev.educationPhD, ...data.educationPhD },
        certifications: { ...prev.certifications, ...data.certifications },
        academicOutput: { ...prev.academicOutput, ...data.academicOutput },
        statutoryInfo: { ...prev.statutoryInfo, ...data.statutoryInfo },
        bankInfo: { ...prev.bankInfo, ...data.bankInfo },
        registrationIds: { ...prev.registrationIds, ...data.registrationIds },
        nomineeInfo: { ...prev.nomineeInfo, ...data.nomineeInfo }
      }));
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const formatDates = (obj) => {
    const result = { ...obj };
    const dateFields = ['dateOfBirth', 'weddingDate', 'passportExpiry', 'doj', 'physicalDoj'];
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
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // File upload handlers
  const handleFileUpload = async (type, fileType, file) => {
    if (!file) return;
    
    const uploadKey = `${type}_${fileType}`;
    setUploading(prev => ({ ...prev, [uploadKey]: true }));
    setError('');
    
    try {
      let response;
      if (type === 'document') {
        response = await uploadAPI.document(fileType, file);
        setDocuments(prev => ({ ...prev, [fileType]: response.data.url }));
      } else if (type === 'certificate') {
        response = await uploadAPI.certificate(fileType, file);
        setCertificates(prev => ({ ...prev, [fileType]: response.data.url }));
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

  // File Upload Component
  const FileUploadField = ({ type, fileType, label, currentUrl }) => (
    <div className="form-group">
      <label>{label}</label>
      <div className="file-upload-container">
        <input
          type="file"
          id={`${type}_${fileType}`}
          accept="image/*,.pdf"
          onChange={(e) => handleFileUpload(type, fileType, e.target.files[0])}
          disabled={!isEditable() || uploading[`${type}_${fileType}`]}
          style={{ display: 'none' }}
        />
        <label htmlFor={`${type}_${fileType}`} className={`file-upload-btn ${currentUrl ? 'has-file' : ''}`}>
          {uploading[`${type}_${fileType}`] ? '⏳ Uploading...' : currentUrl ? '✅ Re-upload' : '📤 Upload'}
        </label>
        {currentUrl && (
          <a href={currentUrl} target="_blank" rel="noopener noreferrer" className="view-file-btn">
            👁️ View
          </a>
        )}
      </div>
    </div>
  );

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
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const getStatusInfo = () => {
    const status = profile?.verificationStatus?.status;
    const statusConfig = {
      pending_details: { label: 'Pending Details', class: 'status-pending', message: 'Please fill in your details and submit for verification.', icon: '📝' },
      submitted: { label: 'Submitted', class: 'status-submitted', message: 'Your profile is under review by HR.', icon: '⏳' },
      verified: { label: 'Verified', class: 'status-verified', message: 'Your profile has been verified.', icon: '✅' },
      needs_revision: { label: 'Needs Revision', class: 'status-revision', message: 'HR has requested changes. Please review the comments.', icon: '⚠️' }
    };
    return statusConfig[status] || statusConfig.pending_details;
  };

  const isEditable = () => {
    const status = profile?.verificationStatus?.status;
    return status !== 'verified' && status !== 'submitted';
  };

  const canSubmit = () => {
    const status = profile?.verificationStatus?.status;
    return status === 'pending_details' || status === 'needs_revision';
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const statusInfo = getStatusInfo();
  const disabled = !isEditable() || saving;

  return (
    <div className="employee-dashboard">
      {/* Top Navigation */}
      <nav className="employee-nav-top">
        <div className="nav-brand">
          <img src="/logo.png" alt="Logo" className="nav-logo" />
          <div className="brand-text">
            <h1>Employee Portal</h1>
            <p>Profile Management</p>
          </div>
        </div>

        <div className="nav-pills-container">
          <button className={`nav-pill ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
            </svg>
            <span>My Profile</span>
          </button>
          <button className={`nav-pill`} disabled>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
            </svg>
            <span>Documents</span>
          </button>
          <button className={`nav-pill`} disabled>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4" />
            </svg>
            <span>Settings</span>
          </button>
        </div>

        <div className="nav-user">
          <button className="profile-pill-btn">
            <div className="profile-avatar">{user.username?.charAt(0).toUpperCase()}</div>
            <span className="profile-name">{user.username}</span>
          </button>
          <button onClick={handleLogout} className="logout-pill-btn" title="Logout">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <div className="mobile-bottom-nav">
        <button className={`mobile-nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
          </svg>
          Profile
        </button>
        <button className="mobile-nav-item" disabled>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
          </svg>
          Documents
        </button>
        <button className="mobile-nav-item" disabled>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82" />
          </svg>
          Settings
        </button>
      </div>

      {/* Status Banner */}
      <div className={`status-banner ${statusInfo.class}`}>
        <span className="status-icon">{statusInfo.icon}</span>
        <div className="status-content">
          <strong>{statusInfo.label}</strong>
          <p>{statusInfo.message}</p>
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
        <FormSection id="basicInfo" title="Basic Information" icon="👤" expandedSections={expandedSections} toggleSection={toggleSection}>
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
            <select value={formData.basicInfo.salutation} onChange={(e) => handleInputChange('basicInfo', 'salutation', e.target.value)} disabled={disabled}>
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
            <input type="text" value={formData.basicInfo.name} onChange={(e) => handleInputChange('basicInfo', 'name', e.target.value)} disabled={disabled} placeholder="John" />
          </div>
          <div className="form-group">
            <label>Surname <span className="required">*</span></label>
            <input type="text" value={formData.basicInfo.surname} onChange={(e) => handleInputChange('basicInfo', 'surname', e.target.value)} disabled={disabled} placeholder="Doe" />
          </div>
          <div className="form-group">
            <label>Date of Birth</label>
            <input type="date" value={formData.basicInfo.dateOfBirth} onChange={(e) => handleInputChange('basicInfo', 'dateOfBirth', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Gender</label>
            <select value={formData.basicInfo.gender} onChange={(e) => handleInputChange('basicInfo', 'gender', e.target.value)} disabled={disabled}>
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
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
        <FormSection id="familyInfo" title="Family Details" icon="👨‍👩‍👧" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>Father's Name</label>
            <input type="text" value={formData.familyInfo.fatherName} onChange={(e) => handleInputChange('familyInfo', 'fatherName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Mother's Name</label>
            <input type="text" value={formData.familyInfo.motherName} onChange={(e) => handleInputChange('familyInfo', 'motherName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Marital Status</label>
            <select value={formData.familyInfo.maritalStatus} onChange={(e) => handleInputChange('familyInfo', 'maritalStatus', e.target.value)} disabled={disabled}>
              <option value="">Select</option>
              <option value="Single">Single</option>
              <option value="Married">Married</option>
              <option value="Divorced">Divorced</option>
              <option value="Widowed">Widowed</option>
            </select>
          </div>
          <div className="form-group">
            <label>Spouse Name</label>
            <input type="text" value={formData.familyInfo.spouseName} onChange={(e) => handleInputChange('familyInfo', 'spouseName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Wedding Date</label>
            <input type="date" value={formData.familyInfo.weddingDate} onChange={(e) => handleInputChange('familyInfo', 'weddingDate', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 3: Identity */}
        <FormSection id="identityInfo" title="Health & Identity" icon="🪪" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>Blood Group</label>
            <select value={formData.identityInfo.bloodGroup} onChange={(e) => handleInputChange('identityInfo', 'bloodGroup', e.target.value)} disabled={disabled}>
              <option value="">Select</option>
              <option value="A+">A+</option><option value="A-">A-</option>
              <option value="B+">B+</option><option value="B-">B-</option>
              <option value="AB+">AB+</option><option value="AB-">AB-</option>
              <option value="O+">O+</option><option value="O-">O-</option>
            </select>
          </div>
          <div className="form-group">
            <label>Aadhar Number</label>
            <input type="text" value={formData.identityInfo.aadhar} onChange={(e) => handleInputChange('identityInfo', 'aadhar', e.target.value)} disabled={disabled} placeholder="XXXX XXXX XXXX" />
          </div>
          <div className="form-group">
            <label>PAN Number</label>
            <input type="text" value={formData.identityInfo.pan} onChange={(e) => handleInputChange('identityInfo', 'pan', e.target.value)} disabled={disabled} placeholder="ABCDE1234F" />
          </div>
          <div className="form-group">
            <label>Voter ID</label>
            <input type="text" value={formData.identityInfo.voterId} onChange={(e) => handleInputChange('identityInfo', 'voterId', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Passport Number</label>
            <input type="text" value={formData.identityInfo.passport} onChange={(e) => handleInputChange('identityInfo', 'passport', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Passport Expiry</label>
            <input type="date" value={formData.identityInfo.passportExpiry} onChange={(e) => handleInputChange('identityInfo', 'passportExpiry', e.target.value)} disabled={disabled} />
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
        <FormSection id="contactInfo" title="Contact Information" icon="📞" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>Mobile <span className="required">*</span></label>
            <input type="tel" value={formData.contactInfo.mobile} onChange={(e) => handleInputChange('contactInfo', 'mobile', e.target.value)} disabled={disabled} placeholder="+91 XXXXX XXXXX" />
          </div>
          <div className="form-group">
            <label>Alternate Mobile</label>
            <input type="tel" value={formData.contactInfo.alternateMobile} onChange={(e) => handleInputChange('contactInfo', 'alternateMobile', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Personal Email <span className="required">*</span></label>
            <input type="email" value={formData.contactInfo.personalEmail} onChange={(e) => handleInputChange('contactInfo', 'personalEmail', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Official Email</label>
            <input type="email" value={formData.contactInfo.officialEmail} onChange={(e) => handleInputChange('contactInfo', 'officialEmail', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Emergency Contact Name</label>
            <input type="text" value={formData.contactInfo.emergencyContactName} onChange={(e) => handleInputChange('contactInfo', 'emergencyContactName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Emergency Contact Number</label>
            <input type="tel" value={formData.contactInfo.emergencyContact} onChange={(e) => handleInputChange('contactInfo', 'emergencyContact', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 5: Address */}
        <FormSection id="addressInfo" title="Address Details" icon="🏠" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group full-width">
            <label>Present Address</label>
            <textarea value={formData.addressInfo.presentAddress} onChange={(e) => handleInputChange('addressInfo', 'presentAddress', e.target.value)} disabled={disabled} rows="2" />
          </div>
          <div className="form-group">
            <label>City</label>
            <input type="text" value={formData.addressInfo.presentCity} onChange={(e) => handleInputChange('addressInfo', 'presentCity', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>State</label>
            <input type="text" value={formData.addressInfo.presentState} onChange={(e) => handleInputChange('addressInfo', 'presentState', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Pincode</label>
            <input type="text" value={formData.addressInfo.presentPincode} onChange={(e) => handleInputChange('addressInfo', 'presentPincode', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group full-width checkbox-group">
            <input type="checkbox" id="sameAddress" checked={formData.addressInfo.isSameAsPresent} onChange={(e) => handleInputChange('addressInfo', 'isSameAsPresent', e.target.checked)} disabled={disabled} />
            <label htmlFor="sameAddress">Permanent address same as present</label>
          </div>
          {!formData.addressInfo.isSameAsPresent && (
            <>
              <div className="form-group full-width">
                <label>Permanent Address</label>
                <textarea value={formData.addressInfo.permanentAddress} onChange={(e) => handleInputChange('addressInfo', 'permanentAddress', e.target.value)} disabled={disabled} rows="2" />
              </div>
              <div className="form-group">
                <label>City</label>
                <input type="text" value={formData.addressInfo.permanentCity} onChange={(e) => handleInputChange('addressInfo', 'permanentCity', e.target.value)} disabled={disabled} />
              </div>
              <div className="form-group">
                <label>State</label>
                <input type="text" value={formData.addressInfo.permanentState} onChange={(e) => handleInputChange('addressInfo', 'permanentState', e.target.value)} disabled={disabled} />
              </div>
              <div className="form-group">
                <label>Pincode</label>
                <input type="text" value={formData.addressInfo.permanentPincode} onChange={(e) => handleInputChange('addressInfo', 'permanentPincode', e.target.value)} disabled={disabled} />
              </div>
            </>
          )}
        </FormSection>

        {/* Section 6: Professional Info */}
        <FormSection id="professionalInfo" title="Professional Information" icon="💼" expandedSections={expandedSections} toggleSection={toggleSection}>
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
            <input 
              type="date" 
              value={formData.professionalInfo.doj} 
              readOnly 
              style={{ 
                backgroundColor: '#eff6ff', 
                border: '2px solid #bae6fd',
                cursor: 'default',
                color: '#1e40af',
                fontWeight: 600
              }}
            />
          </div>
          <div className="form-group">
            <label>
              Physical DOJ
              <span style={{ marginLeft: '6px', fontSize: '0.75rem', color: '#0369a1', fontWeight: 600 }}>
                🔒 HR-Assigned
              </span>
            </label>
            <input 
              type="date" 
              value={formData.professionalInfo.physicalDoj} 
              readOnly 
              style={{ 
                backgroundColor: '#eff6ff', 
                border: '2px solid #bae6fd',
                cursor: 'default',
                color: '#1e40af',
                fontWeight: 600
              }}
            />
          </div>
          <div className="form-group">
            <label>Department Name</label>
            <input type="text" value={formData.professionalInfo.departmentName} onChange={(e) => handleInputChange('professionalInfo', 'departmentName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Working Department</label>
            <input type="text" value={formData.professionalInfo.workingDepartment} onChange={(e) => handleInputChange('professionalInfo', 'workingDepartment', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Teaching For</label>
            <select value={formData.professionalInfo.teachingFor} onChange={(e) => handleInputChange('professionalInfo', 'teachingFor', e.target.value)} disabled={disabled}>
              <option value="">Select</option>
              <option value="UG">UG</option>
              <option value="PG">PG</option>
              <option value="Both">Both</option>
            </select>
          </div>
          <div className="form-group">
            <label>Designation</label>
            <input type="text" value={formData.professionalInfo.designation} onChange={(e) => handleInputChange('professionalInfo', 'designation', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Working Designation</label>
            <input type="text" value={formData.professionalInfo.workingDesignation} onChange={(e) => handleInputChange('professionalInfo', 'workingDesignation', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Employee Category</label>
            <select value={formData.professionalInfo.employeeCategory} onChange={(e) => handleInputChange('professionalInfo', 'employeeCategory', e.target.value)} disabled={disabled}>
              <option value="">Select</option>
              <option value="Teaching">Teaching</option>
              <option value="Technical">Technical</option>
              <option value="IT Services">IT Services</option>
              <option value="Non Teaching">Non Teaching</option>
            </select>
          </div>
          <div className="form-group">
            <label>Years of Experience</label>
            <input type="number" value={formData.professionalInfo.yearsOfExperience} onChange={(e) => handleInputChange('professionalInfo', 'yearsOfExperience', e.target.value)} disabled={disabled} min="0" />
          </div>
          <div className="form-group">
            <label>Reporting To (Position)</label>
            <input type="text" value={formData.professionalInfo.reportingToPosition} onChange={(e) => handleInputChange('professionalInfo', 'reportingToPosition', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Reporting To (Name)</label>
            <input type="text" value={formData.professionalInfo.reportingToName} onChange={(e) => handleInputChange('professionalInfo', 'reportingToName', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 7: Salary */}
        <FormSection id="salaryInfo" title="Salary & Benefits" icon="💰" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>Gross Salary (₹)</label>
            <input type="number" value={formData.salaryInfo.grossSalary} onChange={(e) => handleInputChange('salaryInfo', 'grossSalary', e.target.value)} disabled={disabled} min="0" />
          </div>
          <div className="form-group">
            <label>Other Allowances (₹)</label>
            <input type="number" value={formData.salaryInfo.otherAllowances} onChange={(e) => handleInputChange('salaryInfo', 'otherAllowances', e.target.value)} disabled={disabled} min="0" />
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

        {/* Section 8: Education - Matriculation */}
        <FormSection id="educationMatriculation" title="Education - Matriculation (10th)" icon="📚" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>School Name</label>
            <input type="text" value={formData.educationMatriculation.schoolName} onChange={(e) => handleInputChange('educationMatriculation', 'schoolName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Board</label>
            <input type="text" value={formData.educationMatriculation.board} onChange={(e) => handleInputChange('educationMatriculation', 'board', e.target.value)} disabled={disabled} placeholder="CBSE/ICSE/State" />
          </div>
          <div className="form-group">
            <label>Year of Passing</label>
            <input type="text" value={formData.educationMatriculation.yearOfPassing} onChange={(e) => handleInputChange('educationMatriculation', 'yearOfPassing', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Percentage/CGPA</label>
            <input type="text" value={formData.educationMatriculation.percentage} onChange={(e) => handleInputChange('educationMatriculation', 'percentage', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group full-width">
            <label>Matriculation Certificate</label>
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
        <FormSection id="educationIntermediate" title="Education - Intermediate (12th/Diploma)" icon="📖" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>College/School Name</label>
            <input type="text" value={formData.educationIntermediate.collegeName} onChange={(e) => handleInputChange('educationIntermediate', 'collegeName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Board</label>
            <input type="text" value={formData.educationIntermediate.board} onChange={(e) => handleInputChange('educationIntermediate', 'board', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Stream</label>
            <input type="text" value={formData.educationIntermediate.stream} onChange={(e) => handleInputChange('educationIntermediate', 'stream', e.target.value)} disabled={disabled} placeholder="MPC/BiPC/CEC/etc" />
          </div>
          <div className="form-group">
            <label>Year of Passing</label>
            <input type="text" value={formData.educationIntermediate.yearOfPassing} onChange={(e) => handleInputChange('educationIntermediate', 'yearOfPassing', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Percentage</label>
            <input type="text" value={formData.educationIntermediate.percentage} onChange={(e) => handleInputChange('educationIntermediate', 'percentage', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 10: Education - UG */}
        <FormSection id="educationUG" title="Education - Undergraduate (UG)" icon="🎓" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>College Name</label>
            <input type="text" value={formData.educationUG.collegeName} onChange={(e) => handleInputChange('educationUG', 'collegeName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>University</label>
            <input type="text" value={formData.educationUG.university} onChange={(e) => handleInputChange('educationUG', 'university', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Degree</label>
            <input type="text" value={formData.educationUG.degree} onChange={(e) => handleInputChange('educationUG', 'degree', e.target.value)} disabled={disabled} placeholder="B.Tech/B.E./B.Sc" />
          </div>
          <div className="form-group">
            <label>Specialization</label>
            <input type="text" value={formData.educationUG.specialization} onChange={(e) => handleInputChange('educationUG', 'specialization', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Year of Passing</label>
            <input type="text" value={formData.educationUG.yearOfPassing} onChange={(e) => handleInputChange('educationUG', 'yearOfPassing', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Percentage/CGPA</label>
            <input type="text" value={formData.educationUG.percentage} onChange={(e) => handleInputChange('educationUG', 'percentage', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 11: Education - PG */}
        <FormSection id="educationPG" title="Education - Postgraduate (PG)" icon="🎓" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>College Name</label>
            <input type="text" value={formData.educationPG.collegeName} onChange={(e) => handleInputChange('educationPG', 'collegeName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>University</label>
            <input type="text" value={formData.educationPG.university} onChange={(e) => handleInputChange('educationPG', 'university', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Degree</label>
            <input type="text" value={formData.educationPG.degree} onChange={(e) => handleInputChange('educationPG', 'degree', e.target.value)} disabled={disabled} placeholder="M.Tech/M.E./M.Sc" />
          </div>
          <div className="form-group">
            <label>Specialization</label>
            <input type="text" value={formData.educationPG.specialization} onChange={(e) => handleInputChange('educationPG', 'specialization', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Year of Passing</label>
            <input type="text" value={formData.educationPG.yearOfPassing} onChange={(e) => handleInputChange('educationPG', 'yearOfPassing', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Percentage/CGPA</label>
            <input type="text" value={formData.educationPG.percentage} onChange={(e) => handleInputChange('educationPG', 'percentage', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 12: Education - PhD */}
        <FormSection id="educationPhD" title="Education - PhD" icon="🎓" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>University</label>
            <input type="text" value={formData.educationPhD.university} onChange={(e) => handleInputChange('educationPhD', 'university', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group half-width">
            <label>Research Topic</label>
            <input type="text" value={formData.educationPhD.topic} onChange={(e) => handleInputChange('educationPhD', 'topic', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Year of Completion</label>
            <input type="text" value={formData.educationPhD.yearOfCompletion} onChange={(e) => handleInputChange('educationPhD', 'yearOfCompletion', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Guide Name</label>
            <input type="text" value={formData.educationPhD.guideName} onChange={(e) => handleInputChange('educationPhD', 'guideName', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 13: Certifications */}
        <FormSection id="certifications" title="Certifications & Qualifications" icon="📜" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>NET/SET/SLET</label>
            <input type="text" value={formData.certifications.netSetSlet} onChange={(e) => handleInputChange('certifications', 'netSetSlet', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>NET/SET Year</label>
            <input type="text" value={formData.certifications.netSetSletYear} onChange={(e) => handleInputChange('certifications', 'netSetSletYear', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>NPTEL Courses Completed</label>
            <input type="number" value={formData.certifications.nptelCount} onChange={(e) => handleInputChange('certifications', 'nptelCount', e.target.value)} disabled={disabled} min="0" />
          </div>
          <div className="form-group full-width">
            <label>Additional Courses</label>
            <textarea value={formData.certifications.additionalCourses} onChange={(e) => handleInputChange('certifications', 'additionalCourses', e.target.value)} disabled={disabled} rows="2" />
          </div>
          <div className="form-group full-width">
            <label>Highest Qualification</label>
            <input type="text" value={formData.certifications.highestQualification} onChange={(e) => handleInputChange('certifications', 'highestQualification', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 14: Academic Output */}
        <FormSection id="academicOutput" title="Academic Output" icon="📊" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>No. of Publications</label>
            <input type="number" value={formData.academicOutput.noOfPublications} onChange={(e) => handleInputChange('academicOutput', 'noOfPublications', e.target.value)} disabled={disabled} min="0" />
          </div>
          <div className="form-group">
            <label>No. of Books Published</label>
            <input type="number" value={formData.academicOutput.noOfBooksPublished} onChange={(e) => handleInputChange('academicOutput', 'noOfBooksPublished', e.target.value)} disabled={disabled} min="0" />
          </div>
          <div className="form-group">
            <label>No. of Patents</label>
            <input type="number" value={formData.academicOutput.noOfPatents} onChange={(e) => handleInputChange('academicOutput', 'noOfPatents', e.target.value)} disabled={disabled} min="0" />
          </div>
          <div className="form-group">
            <label>UG Projects Guided</label>
            <input type="number" value={formData.academicOutput.noOfUGProjectsGuided} onChange={(e) => handleInputChange('academicOutput', 'noOfUGProjectsGuided', e.target.value)} disabled={disabled} min="0" />
          </div>
          <div className="form-group">
            <label>PG Projects Guided</label>
            <input type="number" value={formData.academicOutput.noOfPGProjectsGuided} onChange={(e) => handleInputChange('academicOutput', 'noOfPGProjectsGuided', e.target.value)} disabled={disabled} min="0" />
          </div>
          <div className="form-group">
            <label>PhD Scholars</label>
            <input type="number" value={formData.academicOutput.noOfPhDScholars} onChange={(e) => handleInputChange('academicOutput', 'noOfPhDScholars', e.target.value)} disabled={disabled} min="0" />
          </div>
        </FormSection>

        {/* Section 15: Statutory Info */}
        <FormSection id="statutoryInfo" title="Statutory Information" icon="📋" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>PF Number</label>
            <input type="text" value={formData.statutoryInfo.pfNo} onChange={(e) => handleInputChange('statutoryInfo', 'pfNo', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>PF UAN Number</label>
            <input type="text" value={formData.statutoryInfo.pfUanNo} onChange={(e) => handleInputChange('statutoryInfo', 'pfUanNo', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>ESI Number</label>
            <input type="text" value={formData.statutoryInfo.esiNo} onChange={(e) => handleInputChange('statutoryInfo', 'esiNo', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 16: Bank Details */}
        <FormSection id="bankInfo" title="Bank Details" icon="🏦" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>Bank Name</label>
            <input type="text" value={formData.bankInfo.bankName} onChange={(e) => handleInputChange('bankInfo', 'bankName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Branch Name</label>
            <input type="text" value={formData.bankInfo.branchName} onChange={(e) => handleInputChange('bankInfo', 'branchName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Account Number</label>
            <input type="text" value={formData.bankInfo.accountNo} onChange={(e) => handleInputChange('bankInfo', 'accountNo', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>IFSC Code</label>
            <input type="text" value={formData.bankInfo.ifscCode} onChange={(e) => handleInputChange('bankInfo', 'ifscCode', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 17: Registration IDs */}
        <FormSection id="registrationIds" title="Registration IDs" icon="🔖" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>JNTUH Registration ID</label>
            <input type="text" value={formData.registrationIds.jntuhRegId} onChange={(e) => handleInputChange('registrationIds', 'jntuhRegId', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>AICTE Registration ID</label>
            <input type="text" value={formData.registrationIds.aicteRegId} onChange={(e) => handleInputChange('registrationIds', 'aicteRegId', e.target.value)} disabled={disabled} />
          </div>
        </FormSection>

        {/* Section 18: Nominee Info */}
        <FormSection id="nomineeInfo" title="Nominee & Dependents" icon="👥" expandedSections={expandedSections} toggleSection={toggleSection}>
          <div className="form-group">
            <label>Nominee Name</label>
            <input type="text" value={formData.nomineeInfo.nomineeName} onChange={(e) => handleInputChange('nomineeInfo', 'nomineeName', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Relationship with Nominee</label>
            <input type="text" value={formData.nomineeInfo.nomineeRelationship} onChange={(e) => handleInputChange('nomineeInfo', 'nomineeRelationship', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group">
            <label>Nominee Contact</label>
            <input type="tel" value={formData.nomineeInfo.nomineeContact} onChange={(e) => handleInputChange('nomineeInfo', 'nomineeContact', e.target.value)} disabled={disabled} />
          </div>
          <div className="form-group full-width">
            <label>Dependents Data</label>
            <textarea value={formData.nomineeInfo.dependentsData} onChange={(e) => handleInputChange('nomineeInfo', 'dependentsData', e.target.value)} disabled={disabled} rows="2" placeholder="List dependents with name, age, relationship" />
          </div>
        </FormSection>

        {/* Action Buttons */}
        {isEditable() && (
          <div className="form-actions">
            <button className="save-btn" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : '💾 Save Changes'}
            </button>
            {canSubmit() && (
              <button className="submit-btn" onClick={handleSubmitForVerification} disabled={saving}>
                {saving ? 'Submitting...' : '📤 Submit for Verification'}
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default EmployeeDashboard;
