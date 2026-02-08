import React, { useState, useEffect } from 'react';
import { dataAPI } from '../services/api';
import './AddEmployeeSystem.css';


// Define components outside to prevent re-renders losing focus
const AESInputField = ({ context, label, name, type = 'text', placeholder, required = false, ...props }) => {
  const { formData, handleChange, handleBlur, errors, touched } = context;
  return (
    <div className={`aes-field ${errors[name] && touched[name] ? 'error' : ''}`}>
      <label>
        {label} {required && <span className="required">*</span>}
      </label>
      <input
        type={type}
        value={formData[name] || ''}
        onChange={(e) => handleChange(name, e.target.value)}
        onBlur={() => handleBlur(name)}
        placeholder={placeholder}
        {...props}
      />
      {errors[name] && touched[name] && (
        <span className="aes-error">⚠️ {errors[name]}</span>
      )}
    </div>
  );
};

const AESSelectField = ({ context, label, name, options, placeholder, required = false, disabled = false }) => {
  const { formData, handleChange, handleBlur, errors, touched } = context;
  return (
    <div className={`aes-field ${errors[name] && touched[name] ? 'error' : ''}`}>
      <label>
        {label} {required && <span className="required">*</span>}
      </label>
      <select
        value={formData[name] || ''}
        onChange={(e) => handleChange(name, e.target.value)}
        onBlur={() => handleBlur(name)}
         disabled={disabled}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {errors[name] && touched[name] && (
        <span className="aes-error">⚠️ {errors[name]}</span>
      )}
    </div>
  );
};

const AddEmployeeSystem = ({ 
  onSubmit, 
  onClose, 
  loading,
  managers = [],
  defaultPassword = 'Welcome@123'
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [institutes, setInstitutes] = useState([]);
  const [branches, setBranches] = useState([]);
  const [filteredBranches, setFilteredBranches] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [formData, setFormData] = useState({
    // Step 1: Identity
    employeeId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    phone: '',
    
    // Step 2: Institution
    institute: '',
    instituteName: '',
    category: '',
    branch: '',
    branchName: '',
    
    // Step 3: Role
    role: '',
    subRole: '',
    designation: '',
    reportingTo: '',
    
    // Step 4: Employment
    joiningDate: '',
    employmentType: 'Permanent',
    probationEndDate: '',
    salaryBand: ''
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const steps = [
    { id: 1, title: 'Identity', icon: '👤', description: 'Basic information' },
    { id: 2, title: 'Institution', icon: '🏛️', description: 'Work location' },
    { id: 3, title: 'Role', icon: '💼', description: 'Position & reporting' },
    { id: 4, title: 'Employment', icon: '📋', description: 'Contract details' },
    { id: 5, title: 'Review', icon: '✅', description: 'Confirm & create' }
  ];

  const roles = [
    { value: 'Management', icon: '👔', description: 'Executive leadership' },
    { value: 'HR', icon: '👥', description: 'Human resources' },
    { value: 'Director', icon: '🎯', description: 'Department director' },
    { value: 'HOD', icon: '🎓', description: 'Head of department' },
    { value: 'R&D', icon: '🔬', description: 'Research & development' },
    { value: 'Exam Cell', icon: '📝', description: 'Examination cell' },
    { value: 'IQAC', icon: '📊', description: 'Quality assurance' },
    { value: 'Employee', icon: '💼', description: 'Faculty/Staff' },
    { value: 'General Administration', icon: '🏢', description: 'Admin staff' }
  ];

  const subRoles = {
    Management: ['VC', 'MD', 'JD', 'GM', 'AGM', 'Associate Director', 'Assistant Director', 'Placement'],
    'General Administration': ['Hostel', 'Security', 'Transport', 'Attender', 'Maintenance']
  };

  const employmentTypes = ['Permanent', 'Contract', 'Probation', 'Part-time', 'Visiting Faculty'];

  const categories = ['Teaching', 'Labs', 'Non-Teaching', 'Hospital', 'Support'];

  // Fetch institutions on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        setDataLoading(true);
        const [instRes, branchRes] = await Promise.all([
          dataAPI.getInstitutes(),
          dataAPI.getBranches()
        ]);
        setInstitutes(instRes.data);
        setBranches(branchRes.data);
      } catch (error) {
        console.error('Error fetching data:', error);
        showToast('Failed to load institutions', 'error');
      } finally {
        setDataLoading(false);
      }
    };
    fetchData();
  }, []);

  // Filter branches when institute or category changes
  useEffect(() => {
    if (formData.institute) {
      let filtered = branches.filter(b => 
        b.institute === formData.institute || b.institute?._id === formData.institute
      );
      if (formData.category) {
        filtered = filtered.filter(b => b.category === formData.category);
      }
      setFilteredBranches(filtered);
    } else {
      setFilteredBranches([]);
    }
  }, [formData.institute, formData.category, branches]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const validateField = (name, value) => {
    switch (name) {
      case 'employeeId':
        return !value ? 'Employee ID is required' : '';
      case 'firstName':
        return !value ? 'First name is required' : '';
      case 'lastName':
        return !value ? 'Last name is required' : '';
      case 'email':
        if (!value) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
        return '';
      case 'phone':
        if (value && !/^[0-9]{10}$/.test(value)) return 'Enter valid 10-digit phone';
        return '';
      case 'institute':
        return !value ? 'Please select an institution' : '';
      case 'branch':
        const requiresBranch = ['Employee', 'HOD'].includes(formData.role);
        return requiresBranch && !value ? 'Department is required for this role' : '';
      case 'role':
        return !value ? 'Please select a role' : '';
      case 'joiningDate':
        return !value ? 'Joining date is required' : '';
      default:
        return '';
    }
  };

  const validateStep = (step) => {
    let stepErrors = {};
    switch (step) {
      case 1:
        stepErrors.employeeId = validateField('employeeId', formData.employeeId);
        stepErrors.firstName = validateField('firstName', formData.firstName);
        stepErrors.lastName = validateField('lastName', formData.lastName);
        stepErrors.email = validateField('email', formData.email);
        stepErrors.phone = validateField('phone', formData.phone);
        break;
      case 2:
        stepErrors.institute = validateField('institute', formData.institute);
        stepErrors.branch = validateField('branch', formData.branch);
        break;
      case 3:
        stepErrors.role = validateField('role', formData.role);
        break;
      case 4:
        stepErrors.joiningDate = validateField('joiningDate', formData.joiningDate);
        break;
      default:
        break;
    }
    return stepErrors;
  };

  const isStepValid = (step) => {
    const stepErrors = validateStep(step);
    return !Object.values(stepErrors).some(e => e);
  };

  const handleChange = (name, value) => {
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      
      // Handle cascading resets
      if (name === 'institute') {
        const inst = institutes.find(i => i._id === value);
        newData.instituteName = inst?.name || '';
        newData.category = '';
        newData.branch = '';
        newData.branchName = '';
      }
      if (name === 'category') {
        newData.branch = '';
        newData.branchName = '';
      }
      if (name === 'branch') {
        const br = branches.find(b => b._id === value);
        newData.branchName = br?.name || '';
      }
      if (name === 'role') {
        newData.subRole = '';
        if (!['Employee', 'HOD'].includes(value)) {
          newData.branch = '';
          newData.branchName = '';
        }
      }
      
      return newData;
    });
    
    setTouched(prev => ({ ...prev, [name]: true }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleBlur = (name) => {
    setTouched(prev => ({ ...prev, [name]: true }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, formData[name]) }));
  };

  const nextStep = () => {
    const stepErrors = validateStep(currentStep);
    setErrors(prev => ({ ...prev, ...stepErrors }));
    Object.keys(stepErrors).forEach(field => {
      setTouched(prev => ({ ...prev, [field]: true }));
    });

    if (isStepValid(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 5));
    } else {
      showToast('Please fill all required fields', 'error');
    }
  };

  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const handleSubmit = () => {
    // Validate all steps
    for (let step = 1; step <= 4; step++) {
      if (!isStepValid(step)) {
        showToast('Please complete all required fields', 'error');
        setCurrentStep(step);
        return;
      }
    }
    
    // Generate username as Full Name (First + Last)
    const username = `${formData.firstName} ${formData.lastName}`.trim();

    onSubmit({
      employeeId: formData.employeeId,
      username: username,
      email: formData.email,
      password: defaultPassword,
      role: formData.role,
      subRole: formData.subRole,
      institute: formData.institute,
      branch: formData.branch || undefined,
      joiningDate: formData.joiningDate,
      reportingTo: formData.reportingTo || undefined,
      // Additional fields for profile
      personalInfo: {
        firstName: formData.firstName,
        middleName: formData.middleName,
        lastName: formData.lastName,
        phone: formData.phone
      },
      employmentType: formData.employmentType,
      designation: formData.designation || formData.subRole || formData.role
    });
  };

  const getInstituteIcon = (code) => {
    switch (code) {
      case 'GNITC': return '🏛️';
      case 'GNIT': return '🎓';
      case 'GNHMMCH': return '🏥';
      default: return '🏫';
    }
  };

  const getInstituteColor = (code) => {
    switch (code) {
      case 'GNITC': return 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)';
      case 'GNIT': return 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)';
      case 'GNHMMCH': return 'linear-gradient(135deg, #059669 0%, #047857 100%)';
      default: return 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)';
    }
  };

  // Render Functions
  const renderProgressBar = () => (
    <div className="aes-progress">
      <div className="aes-progress-track">
        <div 
          className="aes-progress-fill" 
          style={{ width: `${((currentStep - 1) / 4) * 100}%` }}
        />
      </div>
      <div className="aes-steps">
        {steps.map((step) => (
          <div 
            key={step.id}
            className={`aes-step ${currentStep === step.id ? 'active' : ''} ${currentStep > step.id ? 'completed' : ''}`}
            onClick={() => {
              if (step.id < currentStep) setCurrentStep(step.id);
            }}
          >
            <div className="aes-step-number">
              {currentStep > step.id ? '✓' : step.id}
            </div>
            <div className="aes-step-info">
              <span className="aes-step-title">{step.title}</span>
              <span className="aes-step-desc">{step.description}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // Form Context for external components
  const formCtx = { formData, handleChange, handleBlur, errors, touched };

  // Step 1: Identity
  const renderStep1 = () => (
    <div className="aes-step-content">
      <div className="aes-step-header">
        <h3>👤 Employee Identity</h3>
        <p>Enter the employee's basic information</p>
      </div>

      <div className="aes-card">
        <div className="aes-card-header">
          <span className="aes-card-icon">🆔</span>
          <h4>Identification</h4>
        </div>
        <div className="aes-form-row">
          <AESInputField
            context={formCtx}
            label="Employee ID"
            name="employeeId"
            placeholder="e.g., EMP001 or GNITC-CSE-001"
            required
          />
        </div>
      </div>

      <div className="aes-card">
        <div className="aes-card-header">
          <span className="aes-card-icon">📝</span>
          <h4>Personal Details</h4>
        </div>
        <div className="aes-form-grid three-col">
          <AESInputField
            context={formCtx}
            label="First Name"
            name="firstName"
            placeholder="John"
            required
          />
          <AESInputField
            context={formCtx}
            label="Middle Name"
            name="middleName"
            placeholder="(Optional)"
          />
          <AESInputField
            context={formCtx}
            label="Last Name"
            name="lastName"
            placeholder="Doe"
            required
          />
        </div>
      </div>

      <div className="aes-card">
        <div className="aes-card-header">
          <span className="aes-card-icon">📧</span>
          <h4>Contact Information</h4>
        </div>
        <div className="aes-form-grid two-col">
          <AESInputField
            context={formCtx}
            label="Official Email"
            name="email"
            type="email"
            placeholder="john.doe@gni.edu.in"
            required
          />
          <AESInputField
            context={formCtx}
            label="Phone Number"
            name="phone"
            placeholder="9876543210"
          />
        </div>
      </div>
    </div>
  );

  // Step 2: Institution
  const renderStep2 = () => (
    <div className="aes-step-content">
      <div className="aes-step-header">
        <h3>🏛️ Institution & Department</h3>
        <p>Select where this employee will work</p>
      </div>

      <div className="aes-card">
        <div className="aes-card-header">
          <span className="aes-card-icon">🏫</span>
          <h4>Select Institution</h4>
        </div>
        <div className="aes-institution-grid">
          {dataLoading ? (
            <div className="aes-loading">Loading institutions...</div>
          ) : (
            institutes.map((inst) => (
              <div
                key={inst._id}
                className={`aes-institution-card ${formData.institute === inst._id ? 'selected' : ''}`}
                onClick={() => handleChange('institute', inst._id)}
                style={{ 
                  '--inst-color': getInstituteColor(inst.code)
                }}
              >
                <div className="aes-inst-icon">{getInstituteIcon(inst.code)}</div>
                <div className="aes-inst-info">
                  <span className="aes-inst-code">{inst.code}</span>
                  <span className="aes-inst-name">{inst.name}</span>
                </div>
                {formData.institute === inst._id && (
                  <div className="aes-inst-check">✓</div>
                )}
              </div>
            ))
          )}
        </div>
        {errors.institute && touched.institute && (
          <span className="aes-error centered">⚠️ {errors.institute}</span>
        )}
      </div>

      {formData.institute && (
        <div className="aes-card animate-in">
          <div className="aes-card-header">
            <span className="aes-card-icon">📁</span>
            <h4>Select Category & Department</h4>
          </div>
          
          <div className="aes-category-chips">
            {categories.map((cat) => {
              const hasDepts = branches.some(b => 
                (b.institute === formData.institute || b.institute?._id === formData.institute) && 
                b.category === cat
              );
              if (!hasDepts) return null;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`aes-category-chip ${formData.category === cat ? 'selected' : ''}`}
                  onClick={() => handleChange('category', cat)}
                >
                  {cat === 'Teaching' && '📚'}
                  {cat === 'Labs' && '🔬'}
                  {cat === 'Non-Teaching' && '🏢'}
                  {cat === 'Hospital' && '🏥'}
                  {cat === 'Support' && '🛠️'}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          {formData.category && (
            <div className="aes-department-section animate-in">
              <AESSelectField
                context={formCtx}
                label="Department"
                name="branch"
                placeholder="Select department..."
                required={['Employee', 'HOD'].includes(formData.role)}
                options={filteredBranches.map(b => ({
                  value: b._id,
                  label: `${b.name} (${b.code})`
                }))}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Step 3: Role
  const renderStep3 = () => (
    <div className="aes-step-content">
      <div className="aes-step-header">
        <h3>💼 Role & Designation</h3>
        <p>Define the employee's position in the organization</p>
      </div>

      <div className="aes-card">
        <div className="aes-card-header">
          <span className="aes-card-icon">🎭</span>
          <h4>Select Role</h4>
        </div>
        <div className="aes-role-grid">
          {roles.map((role) => (
            <div
              key={role.value}
              className={`aes-role-card ${formData.role === role.value ? 'selected' : ''}`}
              onClick={() => handleChange('role', role.value)}
            >
              <span className="aes-role-icon">{role.icon}</span>
              <span className="aes-role-name">{role.value}</span>
              <span className="aes-role-desc">{role.description}</span>
            </div>
          ))}
        </div>
        {errors.role && touched.role && (
          <span className="aes-error centered">⚠️ {errors.role}</span>
        )}
      </div>

      {formData.role && subRoles[formData.role] && (
        <div className="aes-card animate-in">
          <div className="aes-card-header">
            <span className="aes-card-icon">🏷️</span>
            <h4>Select Position</h4>
          </div>
          <AESSelectField
            context={formCtx}
            label="Position/Department"
            name="subRole"
            placeholder="Select position..."
            options={subRoles[formData.role].map(sr => ({ value: sr, label: sr }))}
          />
        </div>
      )}

      <div className="aes-card">
        <div className="aes-card-header">
          <span className="aes-card-icon">📋</span>
          <h4>Additional Details</h4>
        </div>
        <div className="aes-form-grid two-col">
          <AESInputField
            context={formCtx}
            label="Designation"
            name="designation"
            placeholder="e.g., Assistant Professor, Lab Assistant"
          />
          <AESSelectField
            context={formCtx}
            label="Reporting Manager"
            name="reportingTo"
            placeholder="Select manager (optional)..."
            options={managers
              .filter(m => m.role !== 'Employee')
              .map(m => ({
                value: m.employeeId,
                label: `${m.name || m.username} - ${m.role}`
              }))}
          />
        </div>
      </div>
    </div>
  );

  // Step 4: Employment
  const renderStep4 = () => (
    <div className="aes-step-content">
      <div className="aes-step-header">
        <h3>📋 Employment Details</h3>
        <p>Contract and joining information</p>
      </div>

      <div className="aes-card">
        <div className="aes-card-header">
          <span className="aes-card-icon">📅</span>
          <h4>Joining Details</h4>
        </div>
        <div className="aes-form-grid two-col">
          <AESInputField
            context={formCtx}
            label="Joining Date"
            name="joiningDate"
            type="date"
            required
            max={new Date().toISOString().split('T')[0]}
          />
          <AESSelectField
            context={formCtx}
            label="Employment Type"
            name="employmentType"
            placeholder="Select type..."
            options={employmentTypes.map(t => ({ value: t, label: t }))}
          />
        </div>

        {formData.employmentType === 'Probation' && (
          <div className="aes-form-row animate-in">
            <AESInputField
              context={formCtx}
              label="Probation End Date"
              name="probationEndDate"
              type="date"
              min={formData.joiningDate}
            />
          </div>
        )}
      </div>

      <div className="aes-card">
        <div className="aes-card-header">
          <span className="aes-card-icon">💰</span>
          <h4>Compensation (Optional)</h4>
        </div>
        <div className="aes-form-row">
          <AESSelectField
            context={formCtx}
            label="Salary Band"
            name="salaryBand"
            placeholder="Select salary band..."
            options={[
              { value: 'Band-1', label: 'Band 1 (Entry Level)' },
              { value: 'Band-2', label: 'Band 2 (Junior)' },
              { value: 'Band-3', label: 'Band 3 (Mid-Level)' },
              { value: 'Band-4', label: 'Band 4 (Senior)' },
              { value: 'Band-5', label: 'Band 5 (Lead)' },
              { value: 'Band-6', label: 'Band 6 (Management)' }
            ]}
          />
        </div>
      </div>

      <div className="aes-info-box">
        <span className="aes-info-icon">🔐</span>
        <div>
          <strong>Default Credentials</strong>
          <p>Username will be auto-generated: <code>{formData.firstName && formData.lastName ? `${formData.firstName.toLowerCase()}_${formData.lastName.toLowerCase()}` : 'firstname_lastname'}</code></p>
          <p>Password: <code>{defaultPassword}</code></p>
        </div>
      </div>
    </div>
  );

  // Step 5: Review
  const renderStep5 = () => {
    const selectedInst = institutes.find(i => i._id === formData.institute);
    const selectedBranch = branches.find(b => b._id === formData.branch);
    
    return (
      <div className="aes-step-content">
        <div className="aes-step-header">
          <h3>✅ Review & Confirm</h3>
          <p>Verify all details before creating the employee account</p>
        </div>

        <div className="aes-review-grid">
          <div className="aes-review-card">
            <div className="aes-review-header">
              <span>👤</span>
              <h4>Identity</h4>
              <button onClick={() => setCurrentStep(1)}>Edit</button>
            </div>
            <div className="aes-review-content">
              <div className="aes-review-item">
                <span>Employee ID</span>
                <strong>{formData.employeeId}</strong>
              </div>
              <div className="aes-review-item">
                <span>Full Name</span>
                <strong>{`${formData.firstName} ${formData.middleName || ''} ${formData.lastName}`.trim()}</strong>
              </div>
              <div className="aes-review-item">
                <span>Email</span>
                <strong>{formData.email}</strong>
              </div>
              {formData.phone && (
                <div className="aes-review-item">
                  <span>Phone</span>
                  <strong>{formData.phone}</strong>
                </div>
              )}
            </div>
          </div>

          <div className="aes-review-card">
            <div className="aes-review-header">
              <span>🏛️</span>
              <h4>Institution</h4>
              <button onClick={() => setCurrentStep(2)}>Edit</button>
            </div>
            <div className="aes-review-content">
              <div className="aes-review-item">
                <span>Institution</span>
                <strong>{selectedInst?.name || '-'}</strong>
              </div>
              {formData.category && (
                <div className="aes-review-item">
                  <span>Category</span>
                  <strong>{formData.category}</strong>
                </div>
              )}
              {selectedBranch && (
                <div className="aes-review-item">
                  <span>Department</span>
                  <strong>{selectedBranch.name}</strong>
                </div>
              )}
            </div>
          </div>

          <div className="aes-review-card">
            <div className="aes-review-header">
              <span>💼</span>
              <h4>Role</h4>
              <button onClick={() => setCurrentStep(3)}>Edit</button>
            </div>
            <div className="aes-review-content">
              <div className="aes-review-item">
                <span>Role</span>
                <strong>{formData.role}</strong>
              </div>
              {formData.subRole && (
                <div className="aes-review-item">
                  <span>Position</span>
                  <strong>{formData.subRole}</strong>
                </div>
              )}
              {formData.designation && (
                <div className="aes-review-item">
                  <span>Designation</span>
                  <strong>{formData.designation}</strong>
                </div>
              )}
            </div>
          </div>

          <div className="aes-review-card">
            <div className="aes-review-header">
              <span>📋</span>
              <h4>Employment</h4>
              <button onClick={() => setCurrentStep(4)}>Edit</button>
            </div>
            <div className="aes-review-content">
              <div className="aes-review-item">
                <span>Joining Date</span>
                <strong>{formData.joiningDate ? new Date(formData.joiningDate).toLocaleDateString('en-IN') : '-'}</strong>
              </div>
              <div className="aes-review-item">
                <span>Employment Type</span>
                <strong>{formData.employmentType}</strong>
              </div>
              {formData.salaryBand && (
                <div className="aes-review-item">
                  <span>Salary Band</span>
                  <strong>{formData.salaryBand}</strong>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="aes-credentials-box">
          <div className="aes-credentials-icon">🔐</div>
          <div className="aes-credentials-content">
            <h4>Account Credentials</h4>
            <div className="aes-credentials-grid">
              <div>
                <span>Login ID</span>
                <code>{formData.employeeId || '-'}</code>
              </div>
              <div>
                <span>Name</span>
                {/* Use the same logic as generation: Full Name */}
                <code>{formData.firstName} {formData.lastName}</code>
              </div>
              <div>
                <span>Password</span>
                <code>{defaultPassword}</code>
              </div>
            </div>
            <p className="aes-credentials-note">User must login with <strong>Employee ID</strong>. Password can be changed after login.</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="aes-overlay" onClick={onClose}>
      <div className="aes-modal" onClick={e => e.stopPropagation()}>
        {/* Toast */}
        {toast && (
          <div className={`aes-toast ${toast.type}`}>
            {toast.type === 'success' ? '✓' : '⚠️'} {toast.message}
          </div>
        )}

        {/* Header */}
        <div className="aes-header">
          <div>
            <h2>➕ Create New Employee</h2>
            <p>Complete the form to add a new team member</p>
          </div>
          <button className="aes-close" onClick={onClose}>×</button>
        </div>

        {/* Progress */}
        {renderProgressBar()}

        {/* Body */}
        <div className="aes-body">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          {currentStep === 4 && renderStep4()}
          {currentStep === 5 && renderStep5()}
        </div>

        {/* Footer */}
        <div className="aes-footer">
          <button 
            className="aes-btn secondary"
            onClick={prevStep}
            disabled={currentStep === 1}
          >
            ← Previous
          </button>
          
          <span className="aes-step-counter">Step {currentStep} of 5</span>

          {currentStep < 5 ? (
            <button className="aes-btn primary" onClick={nextStep}>
              Next →
            </button>
          ) : (
            <button 
              className="aes-btn success"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? '⏳ Creating...' : '✓ Create Employee'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddEmployeeSystem;
