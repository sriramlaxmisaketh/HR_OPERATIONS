import { useState, useEffect, useCallback } from 'react';
import { appraisalAPI, uploadAPI } from '../services/api';
import './TeachingAppraisal.css';

const TeachingAppraisal = ({ employeeInfo, isAppraisalActive, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Academic year state
  const [academicYear, setAcademicYear] = useState(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    return month >= 5 ? `${year}-${(year + 1).toString().slice(-2)}` : `${year - 1}-${year.toString().slice(-2)}`;
  });

  // Form data state
  const [appraisalData, setAppraisalData] = useState(null);
  const [sectionA, setSectionA] = useState([]);
  const [sectionAAverageWeightage, setSectionAAverageWeightage] = useState(0);

  // Create empty row template - defined before use in fetchAppraisal
  const createEmptyRow = () => ({
    year: '',
    semester: '',
    activity: '',
    criteria: '',
    creditPointsFaculty: 0,
    supportingDocIndex: '',
    supportingDoc: '',
    creditPointsAuthority: 0
  });

  // Fetch appraisal data
  const fetchAppraisal = useCallback(async () => {
    try {
      setLoading(true);
      const response = await appraisalAPI.getMe(academicYear);

      console.log('Appraisal API response:', response.data); // Debug log

      if (response.data.appraisal && response.data.appraisal.sectionA && response.data.appraisal.sectionA.length > 0) {
        setAppraisalData(response.data.appraisal);
        setSectionA(response.data.appraisal.sectionA);
        setSectionAAverageWeightage(response.data.appraisal.sectionAAverageWeightage || 0);
      } else {
        // Initialize with one empty row
        setSectionA([createEmptyRow()]);
      }
    } catch (err) {
      console.error('Error fetching appraisal:', err);
      setError('Failed to load appraisal data');
      setSectionA([createEmptyRow()]);
    } finally {
      setLoading(false);
    }
  }, [academicYear]);

  useEffect(() => {
    if (isAppraisalActive) {
      fetchAppraisal();
    } else {
      setLoading(false);
    }
  }, [isAppraisalActive, fetchAppraisal]);

  // Calculate average weightage whenever sectionA changes
  useEffect(() => {
    const total = sectionA.reduce((sum, row) => sum + (parseFloat(row.creditPointsFaculty) || 0), 0);
    setSectionAAverageWeightage(Math.min(total, 10));
  }, [sectionA]);

  // Check if a row has required fields filled
  const isRowFilled = (row) => {
    return row.year && row.semester && row.activity;
  };

  // Handle row input change
  const handleRowChange = (index, field, value) => {
    setSectionA(prev => prev.map((row, i) =>
      i === index ? { ...row, [field]: value } : row
    ));
  };

  // Add new row with animation (only if last row is filled)
  const addRow = () => {
    // Check if last row has required fields filled
    if (sectionA.length > 0) {
      const lastRow = sectionA[sectionA.length - 1];
      if (!isRowFilled(lastRow)) {
        setError('Please fill the Year, Semester, and Activity fields before adding a new row.');
        setTimeout(() => setError(''), 3000);
        return;
      }
    }
    setSectionA(prev => [...prev, createEmptyRow()]);
  };

  // Handle file upload for a row - uploads to Cloudinary
  const handleFileUpload = async (index, file) => {
    if (!file) return;

    try {
      setError('');
      // Show uploading state
      handleRowChange(index, 'supportingDoc', 'Uploading...');

      const response = await uploadAPI.appraisalDocument(file);

      if (response.data.success) {
        // Store the Cloudinary URL
        handleRowChange(index, 'supportingDoc', response.data.url);
        setSuccess('Document uploaded successfully!');
        setTimeout(() => setSuccess(''), 2000);
      }
    } catch (err) {
      console.error('Upload error:', err);
      handleRowChange(index, 'supportingDoc', null);
      setError(err.response?.data?.message || 'Failed to upload document');
      setTimeout(() => setError(''), 3000);
    }
  };

  // Remove row
  const removeRow = (index) => {
    if (sectionA.length <= 1) return;
    setSectionA(prev => prev.filter((_, i) => i !== index));
  };

  // Save appraisal (used by both manual save and auto-save)
  const handleSave = async (silent = false) => {
    try {
      setSaving(true);
      if (!silent) setError('');

      await appraisalAPI.save({
        academicYear,
        sectionA
      });

      if (!silent) {
        setSuccess('Appraisal saved successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        // Show brief auto-save indicator
        setSuccess('Auto-saved ✓');
        setTimeout(() => setSuccess(''), 1500);
      }
    } catch (err) {
      console.error('Error saving appraisal:', err);
      if (!silent) {
        setError(err.response?.data?.message || 'Failed to save appraisal');
      }
    } finally {
      setSaving(false);
    }
  };

  // Auto-save with debounce (saves 2 seconds after user stops changing data)
  useEffect(() => {
    // Skip auto-save on initial load or if data is empty
    if (loading || sectionA.length === 0) return;

    // Check if there's any data worth saving
    const hasData = sectionA.some(row =>
      row.year || row.semester || row.activity || row.criteria || row.supportingDocIndex
    );
    if (!hasData) return;

    const autoSaveTimer = setTimeout(() => {
      handleSave(true); // Silent save
    }, 2000); // 2 second debounce

    return () => clearTimeout(autoSaveTimer);
  }, [sectionA, academicYear]);

  // Calculate age from DOB
  const calculateAge = (dob) => {
    if (!dob) return '-';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // Format date for display
  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  // Generate year options
  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear - 5; i <= currentYear + 1; i++) {
      years.push(`${i}-${(i + 1).toString().slice(-2)}`);
    }
    return years;
  };

  // If appraisal is not active, show locked state
  if (!isAppraisalActive) {
    return (
      <div className="teaching-appraisal-container">
        {/* Top Navigation Bar - Same as Dashboard */}
        <nav className="appraisal-nav-top">
          <div className="nav-brand">
            <img src="/logo.png" alt="Logo" className="nav-logo" />
            <div className="brand-text">
              <h1>Teaching Appraisal</h1>
              <p>360° Feedback Form</p>
            </div>
          </div>
          <div className="nav-actions">
            <button className="btn-back-nav" onClick={onClose}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Dashboard</span>
            </button>
          </div>
        </nav>

        <div className="appraisal-locked-overlay">
          <div className="locked-content">
            <div className="lock-icon">🔒</div>
            <h2>Appraisal Form Locked</h2>
            <p>The Teaching Appraisal form has not been activated for your profile yet.</p>
            <p>Please contact your HR department to unlock access.</p>
            <button className="btn-back" onClick={onClose}>
              ← Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="teaching-appraisal-container">
        <div className="appraisal-loading">
          <div className="spinner"></div>
          <p>Loading appraisal form...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="teaching-appraisal-container">
      {/* Top Navigation Bar - Consistent with Dashboard */}
      <nav className="appraisal-nav-top">
        <div className="nav-brand">
          <img src="/logo.png" alt="Logo" className="nav-logo" />
          <div className="brand-text">
            <h1>Teaching Appraisal</h1>
            <p>360° Feedback Form</p>
          </div>
        </div>

        {/* Center - Academic Year Selector */}
        <div className="nav-center">
          <div className="year-selector-pill">
            <span className="year-label">Academic Year</span>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="year-select"
            >
              {generateYearOptions().map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="nav-actions">
          {/* Auto-save indicator in nav */}
          {success && (
            <span className="nav-save-indicator">
              {success}
            </span>
          )}
          <button className="btn-back-nav" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span>Back to Dashboard</span>
          </button>
        </div>
      </nav>

      {/* Banner Header */}
      <div className="appraisal-banner">
        <div className="banner-content">
          <div className="banner-icon">📋</div>
          <div className="banner-text">
            <h2>Teaching Appraisal & 360° Feedback</h2>
            <p>Complete your self-assessment for the academic year {academicYear}</p>
          </div>
        </div>
        <div className="banner-decoration"></div>
      </div>

      {/* Employee Info Card */}
      <section className="employee-info-card">
        <div className="card-header">
          <h3>👤 Employee Information</h3>
          <span className="auto-filled-badge">Auto-filled from profile</span>
        </div>
        <div className="info-grid">
          <div className="info-item">
            <label>Employee Name</label>
            <span className="info-value">{employeeInfo?.name || '-'}</span>
          </div>
          <div className="info-item">
            <label>Employee ID</label>
            <span className="info-value emp-id">{employeeInfo?.empId || '-'}</span>
          </div>
          <div className="info-item">
            <label>College</label>
            <span className="info-value">{employeeInfo?.college || '-'}</span>
          </div>
          <div className="info-item">
            <label>Department</label>
            <span className="info-value">{employeeInfo?.department || '-'}</span>
          </div>
          <div className="info-item">
            <label>Designation</label>
            <span className="info-value">{employeeInfo?.designation || '-'}</span>
          </div>
          <div className="info-item">
            <label>Date of Joining</label>
            <span className="info-value">{formatDate(employeeInfo?.doj)}</span>
          </div>
          <div className="info-item">
            <label>DOB / Age</label>
            <span className="info-value">
              {formatDate(employeeInfo?.dob)}
              <span className="age-badge">{calculateAge(employeeInfo?.dob)} yrs</span>
            </span>
          </div>
          <div className="info-item">
            <label>Workload</label>
            <span className="info-value">
              {(employeeInfo?.workloadTheory || 0) + (employeeInfo?.workloadLabs || 0)} hrs
              <span className="workload-detail">
                ({employeeInfo?.workloadTheory || 0}T + {employeeInfo?.workloadLabs || 0}L)
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Messages - only errors shown here, success shown in nav */}
      {error && <div className="appraisal-message error">⚠️ {error}</div>}

      {/* Section A: Additional Responsibilities */}
      <section className="appraisal-section section-a">
        <div className="section-header-bar">
          <div className="section-title">
            <span className="section-letter">A</span>
            <div>
              <h3>Additional Responsibilities (Institute Level)</h3>
              <p className="section-subtitle">Contributions beyond regular teaching duties</p>
            </div>
          </div>
          <div className="section-meta">
            <span className="points-badge">Max 10 Points</span>
            <span className="section-note">⚠️ Max 5 points per semester</span>
          </div>
        </div>

        <div className="section-table-wrapper">
          <table className="appraisal-table">
            <thead>
              <tr>
                <th className="col-year">Year</th>
                <th className="col-semester">Sem.</th>
                <th className="col-activity">Activity</th>
                <th className="col-criteria">Criteria</th>
                <th className="col-credit">Credit Pts<br />(Self)</th>
                <th className="col-doc">Doc Index</th>
                <th className="col-upload">Upload</th>
                <th className="col-actions"></th>
              </tr>
            </thead>
            <tbody>
              {sectionA.map((row, index) => (
                <tr key={index} className="table-row">
                  <td>
                    <select
                      value={row.year}
                      onChange={(e) => handleRowChange(index, 'year', e.target.value)}
                      className="input-select"
                    >
                      <option value="">--</option>
                      {generateYearOptions().map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      value={row.semester}
                      onChange={(e) => handleRowChange(index, 'semester', e.target.value)}
                      className="input-select input-small"
                    >
                      <option value="">--</option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="text"
                      value={row.activity}
                      onChange={(e) => handleRowChange(index, 'activity', e.target.value)}
                      placeholder="e.g., Exam Coordinator"
                      className="input-text"
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      value={row.criteria}
                      onChange={(e) => handleRowChange(index, 'criteria', e.target.value)}
                      placeholder="e.g., Managed 500+ students"
                      className="input-text"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      max="5"
                      step="0.5"
                      value={row.creditPointsFaculty}
                      onChange={(e) => handleRowChange(index, 'creditPointsFaculty', parseFloat(e.target.value) || 0)}
                      className="input-number"
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      value={row.supportingDocIndex}
                      onChange={(e) => handleRowChange(index, 'supportingDocIndex', e.target.value)}
                      placeholder="A1"
                      className="input-text input-small"
                    />
                  </td>
                  <td>
                    <div className="file-upload-cell">
                      <input
                        type="file"
                        id={`file-upload-${index}`}
                        onChange={(e) => handleFileUpload(index, e.target.files[0])}
                        className="file-input-hidden"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      />
                      <label htmlFor={`file-upload-${index}`} className="file-upload-btn" title="Upload Document">
                        {row.supportingDoc && row.supportingDoc !== 'Uploading...' ? (
                          <span className="file-uploaded">✓</span>
                        ) : row.supportingDoc === 'Uploading...' ? (
                          <span className="file-uploading">⏳</span>
                        ) : (
                          <span className="file-icon">📤</span>
                        )}
                      </label>
                      {row.supportingDoc && row.supportingDoc !== 'Uploading...' && (
                        <button
                          type="button"
                          className="file-view-btn"
                          onClick={() => window.open(row.supportingDoc, '_blank')}
                          title="View Document"
                        >
                          👁️
                        </button>
                      )}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      className="btn-remove-row"
                      disabled={sectionA.length <= 1}
                      title="Remove row"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-actions">
          <button type="button" onClick={addRow} className="btn-add-row">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" /><path d="M12 8v8M8 12h8" />
            </svg>
            Add Entry
          </button>
          <div className="row-count">{sectionA.length} {sectionA.length === 1 ? 'entry' : 'entries'}</div>
        </div>

        <div className="section-footer">
          <div className="average-weightage">
            <div className="weightage-label">
              <span>Total Weightage</span>
              <small>Auto-calculated based on your entries</small>
            </div>
            <div className="weightage-value">
              <span className="weightage-number">{sectionAAverageWeightage.toFixed(1)}</span>
              <span className="weightage-max">/ 10</span>
            </div>
          </div>
        </div>
      </section>

      {/* Action Buttons */}
      <div className="appraisal-actions">
        <button
          type="button"
          onClick={() => handleSave(false)}
          className="btn-save"
          disabled={saving}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
            <polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
          </svg>
          {saving ? 'Saving...' : 'Save Draft'}
        </button>
        <button type="button" className="btn-next" disabled>
          <span>Next Section</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default TeachingAppraisal;
