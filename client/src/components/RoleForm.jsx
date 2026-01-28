import { useState, useEffect } from 'react';
import './RoleForm.css';

const RoleForm = ({ role, existingRoles, hierarchyId, selectedInstitute, onSave, onCancel, loading }) => {
  const [formData, setFormData] = useState({
    designationName: '',
    reportsTo: [],
    institute: 'All',  // Default to 'All' for VC and MD
    hasMultipleReporting: false,
  });

  const [errors, setErrors] = useState({});

  // Check if this is a top-level role (VC or MD)
  const isTopLevelRole = existingRoles.length < 2 || 
    (role && (role.designationName === 'Vice Chancellor' || role.designationName === 'Managing Director'));

  useEffect(() => {
    if (role) {
      // Editing existing role
      setFormData({
        designationName: role.designationName,
        reportsTo: role.reportsTo?.map(r => (typeof r === 'object' ? r._id : r)) || [],
        institute: role.institute,
        hasMultipleReporting: role.hasMultipleReporting || false,
      });
    } else {
      // New role - use selected institute or default
      const instituteToUse = isTopLevelRole ? 'All' : (selectedInstitute || 'GNIT');
      setFormData(prev => ({
        ...prev,
        institute: instituteToUse
      }));
    }
  }, [role, existingRoles, selectedInstitute, isTopLevelRole]);
  
  // Separate effect to update institute when selectedInstitute changes for new roles
  useEffect(() => {
    if (!role && selectedInstitute && !isTopLevelRole) {
      setFormData(prev => ({
        ...prev,
        institute: selectedInstitute
      }));
    }
  }, [selectedInstitute, role, isTopLevelRole]);

  // Debug logging
  useEffect(() => {
    console.log('🔍 RoleForm State Update:', {
      hasMultipleReporting: formData.hasMultipleReporting,
      reportsTo: formData.reportsTo,
      reportsToLength: formData.reportsTo.length
    });
  }, [formData.hasMultipleReporting, formData.reportsTo]);

  // Filter out current role from available reporting options
  const availableRoles = existingRoles.filter(r => r._id !== role?._id);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleReportsToChange = (e) => {
    const options = Array.from(e.target.selectedOptions);
    const selected = options.map(option => option.value);
    
    setFormData(prev => ({
      ...prev,
      reportsTo: selected,
      hasMultipleReporting: selected.length > 1
    }));

    if (errors.reportsTo) {
      setErrors(prev => ({ ...prev, reportsTo: null }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.designationName.trim()) {
      newErrors.designationName = 'Designation name is required';
    }

    if (!formData.institute) {
      newErrors.institute = 'Institute is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (validate()) {
      onSave(formData);
    }
  };

  return (
    <div className="role-form-container">
      <div className="role-form-header">
        <h3>{role ? 'Edit Role' : 'Add New Role'}</h3>
        <button className="close-btn" onClick={onCancel} disabled={loading}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="role-form">
        {/* Designation Name */}
        <div className="form-group">
          <label htmlFor="designationName">
            Designation Name <span className="required">*</span>
          </label>
          <input
            type="text"
            id="designationName"
            name="designationName"
            value={formData.designationName}
            onChange={handleChange}
            placeholder="e.g., Vice Chancellor, Managing Director"
            className={errors.designationName ? 'error' : ''}
            disabled={loading}
          />
          {errors.designationName && (
            <span className="error-message">{errors.designationName}</span>
          )}
        </div>

        {/* Reports To */}
        <div className="form-group">
          <label htmlFor="primaryReportTo">
            Reports To <span className="required">*</span>
          </label>
          <select
            id="primaryReportTo"
            name="primaryReportTo"
            value={formData.reportsTo[0] || ''}
            onChange={(e) => {
              const val = e.target.value;
              setFormData(prev => ({
                ...prev,
                reportsTo: val ? [val, ...prev.reportsTo.slice(1)] : prev.reportsTo.slice(1)
              }));
            }}
            disabled={loading}
          >
            <option value="">-- Select primary reporting --</option>
            {availableRoles.map(r => (
              <option key={r._id} value={r._id}>
                {r.designationName}
              </option>
            ))}
          </select>
        </div>

        {/* Toggle for Multiple Reporting */}
        <div className="form-group" style={{ marginBottom: '20px' }}>
          <label 
            className="toggle-switch-container" 
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '12px', 
              cursor: 'pointer',
              userSelect: 'none'
            }}
          >
            <div style={{ position: 'relative', width: '44px', height: '24px' }}>
              <input
                type="checkbox"
                checked={formData.hasMultipleReporting}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setFormData(prev => ({
                    ...prev,
                    hasMultipleReporting: checked,
                    reportsTo: checked ? prev.reportsTo : [prev.reportsTo[0]].filter(Boolean)
                  }));
                }}
                disabled={loading}
                style={{ opacity: 0, width: 0, height: 0 }}
              />
              <span style={{
                position: 'absolute',
                cursor: 'pointer',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: formData.hasMultipleReporting ? '#6366f1' : '#cbd5e1',
                transition: '.4s',
                borderRadius: '24px',
              }}></span>
              <span style={{
                position: 'absolute',
                content: '""',
                height: '18px',
                width: '18px',
                left: formData.hasMultipleReporting ? '22px' : '4px',
                bottom: '3px',
                backgroundColor: 'white',
                transition: '.4s',
                borderRadius: '50%',
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
              }}></span>
            </div>
            <span style={{ fontSize: '0.95rem', fontWeight: 500, color: '#475569' }}>
              Has Multiple Reporting Lines?
            </span>
          </label>
          {/* Debug: Show toggle state */}
          <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '4px' }}>
            Toggle is: {formData.hasMultipleReporting ? 'ON ✓' : 'OFF ✗'}
          </div>
        </div>

        {/* Additional Reporting - Now with Debug Styling */}
        {formData.hasMultipleReporting ? (
          <div className="form-group" style={{ 
            marginTop: '8px', 
            marginBottom: '16px',
            border: '2px dashed #f59e0b',
            padding: '12px',
            borderRadius: '8px',
            background: '#fffbeb'
          }}>
            <label htmlFor="additionalReports">
              Additional Reporting To
            </label>
            <select
              id="additionalReports"
              name="additionalReports"
              value=""
              onChange={(e) => {
                const selectedId = e.target.value;
                if (selectedId && !formData.reportsTo.includes(selectedId)) {
                  setFormData(prev => ({
                    ...prev,
                    reportsTo: [...prev.reportsTo, selectedId]
                  }));
                }
                // Reset dropdown
                e.target.value = '';
              }}
              disabled={loading}
            >
              <option value="">-- Select additional manager --</option>
              {availableRoles
                .filter(r => r._id !== formData.reportsTo[0] && !formData.reportsTo.includes(r._id))
                .map(r => (
                  <option key={r._id} value={r._id}>
                    {r.designationName}
                  </option>
                ))}
            </select>
            
            {/* Selected Additional Managers as Tags */}
            {formData.reportsTo.slice(1).length > 0 && (
              <div className="selected-items">
                {formData.reportsTo.slice(1).map(reportId => {
                  const role = availableRoles.find(r => r._id === reportId);
                  if (!role) return null;
                  return (
                    <div key={reportId} className="selected-tag">
                      {role.designationName}
                      <button
                        type="button"
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            reportsTo: prev.reportsTo.filter(id => id !== reportId)
                          }));
                        }}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="help-text">
              Primary reporting: <strong>{availableRoles.find(r => r._id === formData.reportsTo[0])?.designationName || 'Not selected'}</strong>
            </p>
          </div>
        ) : null}

        {/* Institute - Auto-assigned */}
        <div className="form-group">
          <p className="help-text" style={{ marginTop: 0, color: '#6366f1', fontWeight: 500 }}>
            {isTopLevelRole 
              ? 'ℹ️ Institute: All (Top-level roles apply to all institutes)'
              : `ℹ️ Institute: ${selectedInstitute || formData.institute} (Set for entire hierarchy)`
            }
          </p>
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="button"
            className="btn-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-save"
            disabled={loading}
          >
            {loading ? (
              <>
                <svg className="spinner" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.25" />
                  <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" />
                </svg>
                Saving...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                Save Role
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RoleForm;
