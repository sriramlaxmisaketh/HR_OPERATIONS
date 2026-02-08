import React, { useState, useEffect } from 'react';
import './AddEmployeeWizard.css';

const AddEmployeeWizard = ({ 
  institutes, 
  branches, 
  managers, 
  onSubmit, 
  onClose, 
  loading,
  defaultPassword = 'Welcome@123'
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    employeeId: '',
    username: '',
    email: '',
    role: '',
    subRole: '',
    instituteType: 'GNI',
    institute: '',
    branch: '',
    joiningDate: '',
    reportingTo: ''
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const roles = ['Management', 'HR', 'Director', 'HOD', 'R&D', 'Exam Cell', 'IQAC', 'Employee', 'General Administration'];
  const managementSubRoles = ['VC', 'MD', 'JD', 'GM', 'AGM', 'Associate Director', 'Assistant Director', 'Placement'];
  const generalAdminSubRoles = ['Hostel', 'Security', 'Transport', 'Attender'];
  const instituteTypes = ['GNI', 'GNU', 'GNITC', 'GNIT', 'GNHMMCH'];

  const steps = [
    { id: 1, title: 'Basic Info', icon: '👤', subtitle: 'Identity details' },
    { id: 2, title: 'Role & Position', icon: '💼', subtitle: 'Work assignment' },
    { id: 3, title: 'Location', icon: '🏛️', subtitle: 'Institute & Branch' },
    { id: 4, title: 'Review', icon: '✅', subtitle: 'Confirm details' }
  ];

  const filteredInstitutes = institutes.filter(i => i.type === formData.instituteType);
  const filteredBranches = branches.filter(b => 
    b.institute === formData.institute || b.institute?._id === formData.institute
  );
  const requiresBranch = formData.role === 'Employee' || formData.role === 'HOD';
  const requiresSubRole = formData.role === 'Management' || formData.role === 'General Administration';

  const validateField = (name, value) => {
    switch (name) {
      case 'employeeId':
        return !value ? 'Employee ID is required' : '';
      case 'username':
        if (!value) return 'Username is required';
        if (value.length < 3) return 'Username must be at least 3 characters';
        if (!/^[a-zA-Z0-9_]+$/.test(value)) return 'Only letters, numbers, and underscores';
        return '';
      case 'email':
        if (!value) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
        return '';
      case 'role':
        return !value ? 'Role is required' : '';
      case 'subRole':
        return requiresSubRole && !value ? 'Position/Department is required' : '';
      case 'institute':
        return !value ? 'Institute is required' : '';
      case 'branch':
        return requiresBranch && !value ? 'Branch is required' : '';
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
        stepErrors.username = validateField('username', formData.username);
        stepErrors.email = validateField('email', formData.email);
        break;
      case 2:
        stepErrors.role = validateField('role', formData.role);
        stepErrors.subRole = validateField('subRole', formData.subRole);
        break;
      case 3:
        stepErrors.institute = validateField('institute', formData.institute);
        stepErrors.branch = validateField('branch', formData.branch);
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
      
      // Reset dependent fields
      if (name === 'instituteType') {
        newData.institute = '';
        newData.branch = '';
      }
      if (name === 'institute') {
        newData.branch = '';
      }
      if (name === 'role') {
        newData.subRole = '';
        if (!['Employee', 'HOD'].includes(value)) {
          newData.branch = '';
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
    
    // Mark all fields in current step as touched
    Object.keys(stepErrors).forEach(field => {
      setTouched(prev => ({ ...prev, [field]: true }));
    });

    if (isStepValid(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 4));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = () => {
    if (!isStepValid(1) || !isStepValid(2) || !isStepValid(3)) return;
    
    onSubmit({
      ...formData,
      password: defaultPassword
    });
  };

  const getInstituteTypeIcon = (type) => {
    switch (type) {
      case 'GNITC': return '🏛️';
      case 'GNIT': return '🎓';
      case 'GNHMMCH': return '🏥';
      case 'GNI': return '📚';
      case 'GNU': return '🌟';
      default: return '🏫';
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'Management': return '👔';
      case 'HR': return '👥';
      case 'Director': return '🎯';
      case 'HOD': return '🎓';
      case 'R&D': return '🔬';
      case 'Exam Cell': return '📝';
      case 'IQAC': return '📊';
      case 'Employee': return '💼';
      case 'General Administration': return '🏢';
      default: return '👤';
    }
  };

  const renderProgressBar = () => (
    <div className="aew-progress">
      <div className="aew-progress-track">
        <div 
          className="aew-progress-fill" 
          style={{ width: `${((currentStep - 1) / 3) * 100}%` }}
        />
      </div>
      <div className="aew-steps">
        {steps.map((step) => (
          <div 
            key={step.id}
            className={`aew-step ${currentStep === step.id ? 'active' : ''} ${currentStep > step.id ? 'completed' : ''}`}
            onClick={() => {
              if (step.id < currentStep || isStepValid(currentStep)) {
                setCurrentStep(step.id);
              }
            }}
          >
            <div className="aew-step-icon">
              {currentStep > step.id ? '✓' : step.icon}
            </div>
            <div className="aew-step-info">
              <span className="aew-step-title">{step.title}</span>
              <span className="aew-step-subtitle">{step.subtitle}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const InputField = ({ label, name, type = 'text', placeholder, icon, required = true, ...props }) => (
    <div className={`aew-field ${errors[name] && touched[name] ? 'error' : ''}`}>
      <label>
        {icon && <span className="field-icon">{icon}</span>}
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
        <span className="aew-error-msg">⚠️ {errors[name]}</span>
      )}
    </div>
  );

  const SelectField = ({ label, name, options, placeholder, icon, required = true, disabled = false, ...props }) => (
    <div className={`aew-field ${errors[name] && touched[name] ? 'error' : ''}`}>
      <label>
        {icon && <span className="field-icon">{icon}</span>}
        {label} {required && <span className="required">*</span>}
      </label>
      <select
        value={formData[name] || ''}
        onChange={(e) => handleChange(name, e.target.value)}
        onBlur={() => handleBlur(name)}
        disabled={disabled}
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.icon && `${opt.icon} `}{opt.label}
          </option>
        ))}
      </select>
      {errors[name] && touched[name] && (
        <span className="aew-error-msg">⚠️ {errors[name]}</span>
      )}
    </div>
  );

  const renderStep1 = () => (
    <div className="aew-step-content">
      <div className="aew-step-header">
        <h3>👤 Basic Information</h3>
        <p>Enter the employee's core identity details</p>
      </div>
      
      <div className="aew-form-grid">
        <InputField
          label="Employee ID"
          name="employeeId"
          placeholder="e.g., EMP001"
          icon="🆔"
        />
        <InputField
          label="Username"
          name="username"
          placeholder="e.g., john_doe"
          icon="👤"
        />
        <div className="aew-field full-width">
          <InputField
            label="Official Email"
            name="email"
            type="email"
            placeholder="e.g., john.doe@gni.edu.in"
            icon="📧"
          />
        </div>
      </div>

      <div className="aew-info-card">
        <div className="aew-info-icon">🔐</div>
        <div className="aew-info-content">
          <strong>Default Password</strong>
          <p>The employee will receive: <code>{defaultPassword}</code></p>
          <span className="aew-info-note">They can change it after first login</span>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="aew-step-content">
      <div className="aew-step-header">
        <h3>💼 Role & Position</h3>
        <p>Define the employee's role in the organization</p>
      </div>

      <div className="aew-role-grid">
        {roles.map(role => (
          <button
            key={role}
            type="button"
            className={`aew-role-card ${formData.role === role ? 'selected' : ''}`}
            onClick={() => handleChange('role', role)}
          >
            <span className="aew-role-icon">{getRoleIcon(role)}</span>
            <span className="aew-role-name">{role}</span>
          </button>
        ))}
      </div>
      {errors.role && touched.role && (
        <span className="aew-error-msg centered">⚠️ {errors.role}</span>
      )}

      {formData.role === 'Management' && (
        <div className="aew-subrole-section">
          <SelectField
            label="Management Position"
            name="subRole"
            icon="🎖️"
            placeholder="Select Position"
            options={managementSubRoles.map(sr => ({ value: sr, label: sr }))}
          />
        </div>
      )}

      {formData.role === 'General Administration' && (
        <div className="aew-subrole-section">
          <SelectField
            label="Department"
            name="subRole"
            icon="🏢"
            placeholder="Select Department"
            options={generalAdminSubRoles.map(sr => ({ value: sr, label: sr }))}
          />
        </div>
      )}

      {formData.role && (
        <div className="aew-subrole-section">
          <SelectField
            label="Reporting Manager"
            name="reportingTo"
            icon="👨‍💼"
            placeholder="Select Manager (Optional)"
            required={false}
            options={managers
              .filter(m => m.role !== 'Employee')
              .map(m => ({
                value: m.employeeId,
                label: `${m.name} (${m.employeeId}) - ${m.role}`
              }))}
          />
        </div>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div className="aew-step-content">
      <div className="aew-step-header">
        <h3>🏛️ Location & Dates</h3>
        <p>Assign the employee to an institute and branch</p>
      </div>

      <div className="aew-institute-types">
        {instituteTypes.map(type => (
          <button
            key={type}
            type="button"
            className={`aew-institute-type ${formData.instituteType === type ? 'selected' : ''}`}
            onClick={() => handleChange('instituteType', type)}
          >
            <span>{getInstituteTypeIcon(type)}</span>
            <span>{type}</span>
          </button>
        ))}
      </div>

      <div className="aew-form-grid">
        <SelectField
          label="Institute"
          name="institute"
          icon="🏫"
          placeholder="Select Institute"
          options={filteredInstitutes.map(i => ({
            value: i._id,
            label: `${i.name} (${i.code})`
          }))}
        />

        {requiresBranch && (
          <SelectField
            label="Branch/Department"
            name="branch"
            icon="🔬"
            placeholder="Select Branch"
            disabled={!formData.institute}
            options={filteredBranches.map(b => ({
              value: b._id,
              label: `${b.name} (${b.code})`
            }))}
          />
        )}

        <InputField
          label="Joining Date"
          name="joiningDate"
          type="date"
          icon="📅"
          max={new Date().toISOString().split('T')[0]}
        />
      </div>
    </div>
  );

  const renderStep4 = () => {
    const selectedInst = institutes.find(i => i._id === formData.institute);
    const selectedBranch = branches.find(b => b._id === formData.branch);
    
    return (
      <div className="aew-step-content">
        <div className="aew-step-header">
          <h3>✅ Review & Confirm</h3>
          <p>Double-check all details before creating the account</p>
        </div>

        <div className="aew-review-sections">
          <div className="aew-review-section">
            <h4>👤 Basic Information</h4>
            <div className="aew-review-grid">
              <div className="aew-review-item">
                <span className="label">Employee ID</span>
                <span className="value">{formData.employeeId}</span>
              </div>
              <div className="aew-review-item">
                <span className="label">Username</span>
                <span className="value">{formData.username}</span>
              </div>
              <div className="aew-review-item">
                <span className="label">Email</span>
                <span className="value">{formData.email}</span>
              </div>
            </div>
          </div>

          <div className="aew-review-section">
            <h4>💼 Role & Position</h4>
            <div className="aew-review-grid">
              <div className="aew-review-item">
                <span className="label">Role</span>
                <span className="value">{getRoleIcon(formData.role)} {formData.role}</span>
              </div>
              {formData.subRole && (
                <div className="aew-review-item">
                  <span className="label">Position/Dept</span>
                  <span className="value">{formData.subRole}</span>
                </div>
              )}
              {formData.reportingTo && (
                <div className="aew-review-item">
                  <span className="label">Reporting To</span>
                  <span className="value">{managers.find(m => m.employeeId === formData.reportingTo)?.name || formData.reportingTo}</span>
                </div>
              )}
            </div>
          </div>

          <div className="aew-review-section">
            <h4>🏛️ Location</h4>
            <div className="aew-review-grid">
              <div className="aew-review-item">
                <span className="label">Institute Type</span>
                <span className="value">{getInstituteTypeIcon(formData.instituteType)} {formData.instituteType}</span>
              </div>
              <div className="aew-review-item">
                <span className="label">Institute</span>
                <span className="value">{selectedInst?.name || '-'}</span>
              </div>
              {selectedBranch && (
                <div className="aew-review-item">
                  <span className="label">Branch</span>
                  <span className="value">{selectedBranch?.name || '-'}</span>
                </div>
              )}
              <div className="aew-review-item">
                <span className="label">Joining Date</span>
                <span className="value">{formData.joiningDate ? new Date(formData.joiningDate).toLocaleDateString('en-IN') : '-'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="aew-final-notice">
          <span>🔐</span>
          <div>
            <strong>Account Credentials</strong>
            <p>Username: <code>{formData.username}</code> | Password: <code>{defaultPassword}</code></p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="aew-overlay" onClick={onClose}>
      <div className="aew-modal" onClick={e => e.stopPropagation()}>
        <div className="aew-header">
          <div className="aew-header-content">
            <h2>➕ Create New Employee</h2>
            <p>Set up a new team member's account</p>
          </div>
          <button className="aew-close-btn" onClick={onClose}>×</button>
        </div>

        {renderProgressBar()}

        <div className="aew-body">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          {currentStep === 4 && renderStep4()}
        </div>

        <div className="aew-footer">
          <button 
            className="aew-btn secondary"
            onClick={prevStep}
            disabled={currentStep === 1}
          >
            ← Previous
          </button>
          
          <div className="aew-step-indicator">
            Step {currentStep} of 4
          </div>

          {currentStep < 4 ? (
            <button 
              className="aew-btn primary"
              onClick={nextStep}
            >
              Next →
            </button>
          ) : (
            <button 
              className="aew-btn success"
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

export default AddEmployeeWizard;
