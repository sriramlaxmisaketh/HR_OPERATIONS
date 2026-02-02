import { useState, useEffect, useCallback } from 'react';
import { appraisalAPI, uploadAPI } from '../services/api';
import AppraisalStatusTracker from './AppraisalStatusTracker';
import './TeachingAppraisal.css';

const TeachingAppraisal = ({ employeeInfo, isAppraisalActive, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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

  // Section B state
  const [sectionB, setSectionB] = useState([]);
  const [sectionBAverageWeightage, setSectionBAverageWeightage] = useState(0);

  // Section 3 (Teaching Process) state
  const [section3, setSection3] = useState([]);
  const [section3AverageWeightage, setSection3AverageWeightage] = useState(0);

  // Current section being viewed (1 = Section A, 2 = Section B, 3 = Section 3)
  const [currentSection, setCurrentSection] = useState(1);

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

  // Create empty row template for Section 3 (Teaching Process)
  const createEmptyRowSection3 = () => ({
    academicYear: academicYear || new Date().getFullYear().toString() + '-' + (new Date().getFullYear() + 1).toString(),
    courseName: '',
    courseYear: 'I',
    branch: '',
    semester: 'I',
    section: '',
    subjectCode: '',
    subjectName: '',
    scheduledClasses: 0,
    classesHeld: 0,
    creditPointsFaculty: 0,
    supportingDocIndex: '',
    supportingDoc: '',
    creditPointsAuthority: 0,
    isLocked: false
  });

  // Fetch appraisal data
  const fetchAppraisal = useCallback(async () => {
    try {
      setLoading(true);
      const response = await appraisalAPI.getMe(academicYear);

      console.log('Appraisal API response:', response.data); // Debug log

      if (response.data.appraisal && response.data.appraisal.sectionA && response.data.appraisal.sectionA.length > 0) {
        setAppraisalData(response.data.appraisal);
        // Filter out completely empty rows
        const filledSectionA = response.data.appraisal.sectionA.filter(row =>
          row.activity?.trim() || row.criteria?.trim() || (row.creditPointsFaculty && row.creditPointsFaculty > 0)
        );
        setSectionA(filledSectionA.length > 0 ? filledSectionA : [createEmptyRow()]);
        setSectionAAverageWeightage(response.data.appraisal.sectionAAverageWeightage || 0);
        // Load Section B if exists
        if (response.data.appraisal.sectionB && response.data.appraisal.sectionB.length > 0) {
          // Filter out completely empty rows
          const filledSectionB = response.data.appraisal.sectionB.filter(row =>
            row.activity?.trim() || row.criteria?.trim() || (row.creditPointsFaculty && row.creditPointsFaculty > 0)
          );
          setSectionB(filledSectionB.length > 0 ? filledSectionB : [createEmptyRow()]);
          setSectionBAverageWeightage(response.data.appraisal.sectionBAverageWeightage || 0);
        } else {
          setSectionB([createEmptyRow()]);
        }
        // Load Section 3 (Teaching Process) if exists
        if (response.data.appraisal.section3 && response.data.appraisal.section3.length > 0) {
          const filledSection3 = response.data.appraisal.section3.filter(row =>
            row.subjectName?.trim() || row.subjectCode?.trim() || (row.creditPointsFaculty && row.creditPointsFaculty > 0)
          );
          setSection3(filledSection3.length > 0 ? filledSection3 : [createEmptyRowSection3()]);
          setSection3AverageWeightage(response.data.appraisal.section3AverageWeightage || 0);
        } else {
          setSection3([createEmptyRowSection3()]);
        }
      } else {
        // Initialize with one empty row
        setSectionA([createEmptyRow()]);
        setSectionB([createEmptyRow()]);
        setSection3([createEmptyRowSection3()]);
      }
    } catch (err) {
      console.error('Error fetching appraisal:', err);
      setError('Failed to load appraisal data');
      setSectionA([createEmptyRow()]);
      setSectionB([createEmptyRow()]);
      setSection3([createEmptyRowSection3()]);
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

  // Calculate semester-capped weightage for a section
  // maxPerSem = max points per semester (half of total max)
  // maxTotal = total max points for the section
  const calculateSemesterCappedTotal = (rows, maxPerSem, maxTotal, yearField = 'year') => {
    // Group rows by semester (year + semester combination)
    const semesterTotals = {};

    rows.forEach(row => {
      const year = row[yearField];
      const semester = row.semester;
      if (!year || !semester) return;

      // Normalize semester value (handle 'I', 'II' or '1', '2')
      const semValue = semester === 'I' ? '1' : semester === 'II' ? '2' : semester;
      const key = `${year}-Sem${semValue}`;

      if (!semesterTotals[key]) {
        semesterTotals[key] = 0;
      }
      semesterTotals[key] += parseFloat(row.creditPointsFaculty) || 0;
    });

    // Cap each semester at maxPerSem, then sum
    let total = 0;
    Object.values(semesterTotals).forEach(semTotal => {
      total += Math.min(semTotal, maxPerSem);
    });

    // Also cap at maxTotal
    return Math.min(total, maxTotal);
  };

  // Calculate average weightage whenever sectionA changes
  // Section A: Max 10 total, max 5 per semester
  useEffect(() => {
    const cappedTotal = calculateSemesterCappedTotal(sectionA, 5, 10, 'year');
    setSectionAAverageWeightage(cappedTotal);
  }, [sectionA]);

  // Calculate average weightage whenever sectionB changes
  // Section B: Max 10 total, max 5 per semester
  useEffect(() => {
    const cappedTotal = calculateSemesterCappedTotal(sectionB, 5, 10, 'year');
    setSectionBAverageWeightage(cappedTotal);
  }, [sectionB]);

  // Calculate average weightage whenever section3 changes
  // Section 3: Max 16 total, max 8 per semester
  useEffect(() => {
    const cappedTotal = calculateSemesterCappedTotal(section3, 8, 16, 'academicYear');
    setSection3AverageWeightage(cappedTotal);
  }, [section3]);

  // Validate semester sequence - max 2 consecutive semesters allowed, no gaps
  // Returns { valid: boolean, error: string }
  const validateSemesterSequence = (rows) => {
    // Filter rows that have both year and semester set
    const validRows = rows.filter(row => row.year && row.semester);
    if (validRows.length === 0) return { valid: true, error: '' };

    // Convert year-semester to a sortable number (e.g., 2025-26 Sem 1 = 202501, 2025-26 Sem 2 = 202502)
    const getSemesterValue = (year, semester) => {
      const startYear = parseInt(year.split('-')[0]);
      return startYear * 100 + parseInt(semester);
    };

    // Get unique semesters
    const uniqueSemesters = new Set();
    validRows.forEach(row => {
      uniqueSemesters.add(`${row.year}-${row.semester}`);
    });

    const semesterArray = Array.from(uniqueSemesters).map(s => {
      const [year, sem] = s.split(/-(?=[12]$)/); // Split on last hyphen before 1 or 2
      const parts = s.match(/^(.+)-(\d)$/);
      if (parts) {
        return { year: parts[1], semester: parts[2], value: getSemesterValue(parts[1], parts[2]) };
      }
      return null;
    }).filter(Boolean).sort((a, b) => a.value - b.value);

    // Check if more than 2 unique semesters
    if (semesterArray.length > 2) {
      return {
        valid: false,
        error: `Cannot add more than 2 different consecutive semesters. You have ${semesterArray.length}: ${semesterArray.map(s => `${s.year} Sem-${s.semester}`).join(', ')}`
      };
    }

    // If 2 semesters, check if they are consecutive
    if (semesterArray.length === 2) {
      const [first, second] = semesterArray;

      // Check if consecutive: 
      // Case 1: Same year, Sem 1 -> Sem 2 (e.g., 2025-26 Sem-1 to 2025-26 Sem-2)
      // Case 2: Different year, Sem 2 -> Sem 1 (e.g., 2025-26 Sem-2 to 2026-27 Sem-1)
      const firstYear = parseInt(first.year.split('-')[0]);
      const secondYear = parseInt(second.year.split('-')[0]);

      const isConsecutive =
        // Same year: Sem 1 to Sem 2
        (first.year === second.year && first.semester === '1' && second.semester === '2') ||
        // Next year: Sem 2 to Sem 1
        (secondYear === firstYear + 1 && first.semester === '2' && second.semester === '1');

      if (!isConsecutive) {
        return {
          valid: false,
          error: `Semesters must be consecutive without gaps. ${first.year} Sem-${first.semester} and ${second.year} Sem-${second.semester} are not consecutive.`
        };
      }
    }

    return { valid: true, error: '' };
  };

  // Check if a row has all fields filled (for adding new row validation)
  const isRowFilled = (row) => {
    return row.year && row.semester && row.activity;
  };

  // Check if a row has ALL fields completely filled (for Next Section validation)
  const isRowComplete = (row) => {
    return row.year &&
      row.semester &&
      row.activity &&
      row.criteria &&
      row.creditPointsFaculty > 0 &&
      row.supportingDoc && row.supportingDoc !== 'Uploading...';
  };

  // Check if Section A is complete (all rows have ALL fields filled)
  const isSectionAComplete = () => {
    if (sectionA.length === 0) return false;
    return sectionA.every(row => isRowComplete(row));
  };

  // Check if Section B is complete (all rows have ALL fields filled)
  const isSectionBComplete = () => {
    if (sectionB.length === 0) return false;
    return sectionB.every(row => isRowComplete(row));
  };

  // Check if Section 3 is complete
  const isSection3Complete = () => {
    if (section3.length === 0) return false;
    return section3.every(row => 
      row.courseName && 
      row.courseYear && 
      row.semester && 
      row.section && 
      row.subjectCode && 
      row.subjectName
    );
  };

  // Check if form is ready for submission (all sections complete)
  const isFormReadyForSubmission = () => {
    return isSectionAComplete() && isSectionBComplete() && isSection3Complete();
  };

  // Handle row input change for Section A
  const handleRowChange = (index, field, value) => {
    // Create the updated row first to validate
    const updatedRows = sectionA.map((row, i) => {
      if (i !== index) return row;
      if (row.isLocked) return row;

      let newValue = value;
      if (field === 'creditPointsFaculty') {
        newValue = Math.min(parseFloat(value) || 0, 5);
      }
      return { ...row, [field]: newValue };
    });

    // Validate semester sequence if year or semester changed
    if (field === 'year' || field === 'semester') {
      const validation = validateSemesterSequence(updatedRows);
      if (!validation.valid) {
        setError(validation.error);
        setTimeout(() => setError(''), 5000);
        return; // Don't apply the change
      }
    }

    setSectionA(updatedRows);
  };

  // Handle row input change for Section B
  const handleRowChangeB = (index, field, value) => {
    // Create the updated row first to validate
    const updatedRows = sectionB.map((row, i) => {
      if (i !== index) return row;
      if (row.isLocked) return row;

      let newValue = value;
      if (field === 'creditPointsFaculty') {
        newValue = Math.min(parseFloat(value) || 0, 5);
      }
      return { ...row, [field]: newValue };
    });

    // Validate semester sequence if year or semester changed
    if (field === 'year' || field === 'semester') {
      const validation = validateSemesterSequence(updatedRows);
      if (!validation.valid) {
        setError(validation.error);
        setTimeout(() => setError(''), 5000);
        return; // Don't apply the change
      }
    }

    setSectionB(updatedRows);
  };

  // Handle row input change for Section 3 (Teaching Process)
  const handleRowChangeSection3 = (index, field, value) => {
    const updatedSection3 = [...section3];

    // Prevent editing locked rows
    if (updatedSection3[index].isLocked) return;

    updatedSection3[index][field] = value;

    // Auto-calculate credit points live for display, capped at 8
    if (field === 'scheduledClasses' || field === 'classesHeld') {
      const scheduled = parseFloat(updatedSection3[index].scheduledClasses) || 0;
      const held = parseFloat(updatedSection3[index].classesHeld) || 0;
      let points = 0;
      if (scheduled > 0) {
        points = (held / scheduled) * 4;
      }
      updatedSection3[index].creditPointsFaculty = Math.min(parseFloat(points.toFixed(2)), 8);
    }

    // Also cap if user manually enters credit points
    if (field === 'creditPointsFaculty') {
      updatedSection3[index].creditPointsFaculty = Math.min(parseFloat(value) || 0, 8);
    }

    // Validate semester sequence if academicYear or semester changed
    // Section 3 uses 'academicYear' instead of 'year', so we need to map it
    if (field === 'academicYear' || field === 'semester') {
      const mappedRows = updatedSection3.map(row => ({
        year: row.academicYear,
        semester: row.semester === 'I' ? '1' : row.semester === 'II' ? '2' : row.semester
      }));
      const validation = validateSemesterSequence(mappedRows);
      if (!validation.valid) {
        setError(validation.error);
        setTimeout(() => setError(''), 5000);
        return; // Don't apply the change
      }
    }

    setSection3(updatedSection3);
  };

  // Add new row with animation (only if last row is filled) - Section A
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

  // Add new row for Section B
  const addRowB = () => {
    // Check if last row has required fields filled
    if (sectionB.length > 0) {
      const lastRow = sectionB[sectionB.length - 1];
      if (!isRowFilled(lastRow)) {
        setError('Please fill the Year, Semester, and Activity fields before adding a new row.');
        setTimeout(() => setError(''), 3000);
        return;
      }
    }
    setSectionB(prev => [...prev, createEmptyRow()]);
  };

  // Check if Section 3 row is filled
  const isRowFilledSection3 = (row) => {
    return row.courseName && row.semester && row.subjectName;
  };

  // Add new row for Section 3 (Teaching Process)
  const addRowSection3 = () => {
    if (section3.length > 0) {
      const lastRow = section3[section3.length - 1];
      if (!isRowFilledSection3(lastRow)) {
        setError('Please fill the Year, Semester, and Subject Name fields before adding a new row.');
        setTimeout(() => setError(''), 3000);
        return;
      }
    }
    setSection3(prev => [...prev, createEmptyRowSection3()]);
  };

  // Handle file upload for a row - uploads to Cloudinary (Section A)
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

  // Handle file upload for Section B
  const handleFileUploadB = async (index, file) => {
    if (!file) return;

    try {
      setError('');
      // Show uploading state
      handleRowChangeB(index, 'supportingDoc', 'Uploading...');

      const response = await uploadAPI.appraisalDocument(file);

      if (response.data.success) {
        // Store the Cloudinary URL
        handleRowChangeB(index, 'supportingDoc', response.data.url);
        setSuccess('Document uploaded successfully!');
        setTimeout(() => setSuccess(''), 2000);
      }
    } catch (err) {
      console.error('Upload error:', err);
      handleRowChangeB(index, 'supportingDoc', null);
      setError(err.response?.data?.message || 'Failed to upload document');
      setTimeout(() => setError(''), 3000);
    }
  };

  // Handle file upload for Section 3 (Teaching Process)
  const handleFileUploadSection3 = async (index, file) => {
    if (!file) return;

    try {
      setError('');
      handleRowChangeSection3(index, 'supportingDoc', 'Uploading...');

      const response = await uploadAPI.appraisalDocument(file);

      if (response.data.success) {
        handleRowChangeSection3(index, 'supportingDoc', response.data.url);
        setSuccess('Document uploaded successfully!');
        setTimeout(() => setSuccess(''), 2000);
      }
    } catch (err) {
      console.error('Upload error:', err);
      handleRowChangeSection3(index, 'supportingDoc', null);
      setError(err.response?.data?.message || 'Failed to upload document');
      setTimeout(() => setError(''), 3000);
    }
  };

  // Remove row - Section A
  const removeRow = (index) => {
    if (sectionA.length <= 1) return;
    setSectionA(prev => prev.filter((_, i) => i !== index));
  };

  // Remove row - Section B
  const removeRowB = (index) => {
    if (sectionB.length <= 1) return;
    setSectionB(prev => prev.filter((_, i) => i !== index));
  };

  // Remove row - Section 3 (Teaching Process)
  const removeRowSection3 = (index) => {
    if (section3.length <= 1) return;
    setSection3(prev => prev.filter((_, i) => i !== index));
  };

  // Save appraisal (used by both manual save and auto-save)
  const handleSave = async (silent = false) => {
    try {
      setSaving(true);
      if (!silent) setError('');

      await appraisalAPI.save({
        academicYear,
        sectionA,
        sectionB,
        section3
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

  // Submit appraisal to HOD for review
  const handleSubmit = async () => {
    if (!isFormReadyForSubmission()) {
      setError('Please complete all fields in both sections before submitting.');
      setTimeout(() => setError(''), 4000);
      return;
    }

    // Confirm submission
    if (!window.confirm('Are you sure you want to submit this appraisal to HOD? You will not be able to edit it after submission.')) {
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      // First save the latest data
      await appraisalAPI.save({
        academicYear,
        sectionA,
        sectionB
      });

      // Then submit for review
      await appraisalAPI.submit({ academicYear });

      setSuccess('Appraisal submitted successfully! HOD will be notified.');
      
      // Refresh the appraisal data to show updated status
      await fetchAppraisal();
    } catch (err) {
      console.error('Error submitting appraisal:', err);
      setError(err.response?.data?.message || 'Failed to submit appraisal');
    } finally {
      setSubmitting(false);
    }
  };

  // Auto-save with debounce (saves 2 seconds after user stops changing data)
  useEffect(() => {
    // Skip auto-save on initial load or if data is empty
    if (loading || (sectionA.length === 0 && sectionB.length === 0 && section3.length === 0)) return;

    // Check if there's any data worth saving
    const hasDataA = sectionA.some(row =>
      row.year || row.semester || row.activity || row.criteria || row.supportingDocIndex
    );
    const hasDataB = sectionB.some(row =>
      row.year || row.semester || row.activity || row.criteria || row.supportingDocIndex
    );
    const hasData3 = section3.some(row =>
      row.courseName || row.subjectName || row.subjectCode || row.supportingDocIndex
    );
    // Note: academicYear, semester, courseYear have defaults, so we check user-entered text fields to avoid empty saves
    if (!hasDataA && !hasDataB && !hasData3) return;

    const autoSaveTimer = setTimeout(() => {
      handleSave(true); // Silent save
    }, 2000); // 2 second debounce

    return () => clearTimeout(autoSaveTimer);
  }, [sectionA, sectionB, section3, academicYear]);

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
            {employeeInfo?.expectedAppraisalDate ? (
              <>
                <p>Your appraisal process is expected to start on:</p>
                <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#4f46e5' }}>
                  {new Date(employeeInfo.expectedAppraisalDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric'
                  })}
                </p>
              </>
            ) : (
              <>
                <p>The Teaching Appraisal form has not been activated for your profile yet.</p>
                <p>Please contact your HR department to unlock access.</p>
              </>
            )}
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

  // Show status tracker if appraisal has been submitted (not in draft mode)
  const isSubmitted = appraisalData?.status && appraisalData.status !== 'draft';
  
  if (isSubmitted) {
    return (
      <div className="teaching-appraisal-container">
        {/* Top Navigation Bar */}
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
        
        <AppraisalStatusTracker
          appraisalData={appraisalData}
          employeeInfo={employeeInfo}
          academicYear={academicYear}
          onClose={onClose}
        />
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

        {/* Compact Deadline Timer - moved here from banner */}
        {employeeInfo?.appraisalDeadline && (
          (() => {
            const deadline = new Date(employeeInfo.appraisalDeadline);
            const now = new Date();
            const diff = deadline - now;
            const daysLeft = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hoursLeft = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutesLeft = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60 * 60));
            
            const isUrgent = daysLeft <= 2;
            const isWarning = daysLeft <= 5 && daysLeft > 2;
            const isPassed = diff <= 0;
            
            return (
              <div className={`deadline-timer ${isPassed ? 'passed' : isUrgent ? 'urgent' : isWarning ? 'warning' : 'normal'}`}>
                <span className="timer-icon">{isPassed ? '❌' : isUrgent ? '🚨' : '⏱️'}</span>
                {!isPassed ? (
                  <div className="timer-counts">
                    <div className="timer-unit">
                      <span className="timer-value">{daysLeft}</span>
                      <span className="timer-label">d</span>
                    </div>
                    <span className="timer-sep">:</span>
                    <div className="timer-unit">
                      <span className="timer-value">{String(hoursLeft).padStart(2, '0')}</span>
                      <span className="timer-label">h</span>
                    </div>
                    <span className="timer-sep">:</span>
                    <div className="timer-unit">
                      <span className="timer-value">{String(minutesLeft).padStart(2, '0')}</span>
                      <span className="timer-label">m</span>
                    </div>
                  </div>
                ) : (
                  <span className="timer-text">Passed</span>
                )}
              </div>
            );
          })()
        )}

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

        {/* Enhanced Deadline Countdown Timer */}
        {employeeInfo?.appraisalDeadline && (
          (() => {
            const deadline = new Date(employeeInfo.appraisalDeadline);
            const now = new Date();
            const diff = deadline - now;
            const daysLeft = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hoursLeft = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutesLeft = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

            const isUrgent = daysLeft <= 2;
            const isWarning = daysLeft <= 5 && daysLeft > 2;
            const isPassed = diff <= 0;

            return (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                background: isPassed
                  ? 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)'
                  : isUrgent
                    ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
                    : isWarning
                      ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
                      : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                padding: '1rem 1.5rem',
                borderRadius: '16px',
                color: 'white',
                boxShadow: isUrgent && !isPassed
                  ? '0 4px 20px rgba(239, 68, 68, 0.5)'
                  : '0 4px 14px rgba(0,0,0,0.15)',
                animation: isUrgent && !isPassed ? 'pulse 2s infinite' : 'none',
                minWidth: '280px'
              }}>
                <span style={{ fontSize: '2rem' }}>
                  {isPassed ? '❌' : isUrgent ? '🚨' : isWarning ? '⚠️' : '⏱️'}
                </span>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: '1rem', marginBottom: '0.5rem' }}>
                    {isPassed ? 'Deadline Passed!' : 'Time Remaining'}
                  </p>
                  {!isPassed && (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.2)', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
                        <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>{daysLeft}</p>
                        <p style={{ margin: 0, fontSize: '0.6rem', textTransform: 'uppercase', opacity: 0.9 }}>Days</p>
                      </div>
                      <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>:</span>
                      <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.2)', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
                        <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>{String(hoursLeft).padStart(2, '0')}</p>
                        <p style={{ margin: 0, fontSize: '0.6rem', textTransform: 'uppercase', opacity: 0.9 }}>Hrs</p>
                      </div>
                      <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>:</span>
                      <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.2)', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
                        <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>{String(minutesLeft).padStart(2, '0')}</p>
                        <p style={{ margin: 0, fontSize: '0.6rem', textTransform: 'uppercase', opacity: 0.9 }}>Min</p>
                      </div>
                    </div>
                  )}
                  <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.75rem', opacity: 0.9 }}>
                    Due: {deadline.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>
            );
          })()
        )}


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

      {/* Section A View */}
      {currentSection === 1 && (
        <>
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
                    <th className="col-upload">Upload</th>
                    <th className="col-actions"></th>
                  </tr>
                </thead>
                <tbody>
                  {sectionA.map((row, index) => (
                    <tr key={index} className={`table-row ${row.isLocked ? 'row-locked' : ''}`}>
                      <td>
                        <select
                          value={row.year}
                          onChange={(e) => handleRowChange(index, 'year', e.target.value)}
                          className="input-select"
                          disabled={row.isLocked}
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
                          disabled={row.isLocked}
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
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.criteria}
                          onChange={(e) => handleRowChange(index, 'criteria', e.target.value)}
                          placeholder="e.g., Managed 500+ students"
                          className="input-text"
                          disabled={row.isLocked}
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
                          disabled={row.isLocked}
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
                            disabled={row.isLocked}
                          />
                          <label htmlFor={`file-upload-${index}`} className={`file-upload-btn ${row.isLocked ? 'disabled' : ''}`} title="Upload Document">
                            {row.supportingDoc && row.supportingDoc !== 'Uploading...' ? (
                              <span className="file-uploaded">✓</span>
                            ) : row.supportingDoc === 'Uploading...' ? (
                              <span className="file-uploading">⏳</span>
                            ) : (
                              <span className="file-icon">📤</span>
                            )}
                          </label>
                          <small style={{display:'block', fontSize:'0.65rem', color:'#6b7280', marginTop:'2px', lineHeight: '1'}}>PDF/JPG/PNG</small>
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
                          disabled={sectionA.length <= 1 || row.isLocked}
                          title={row.isLocked ? 'Cannot remove locked row' : 'Remove row'}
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
              {sectionA.length === 0 || isRowFilled(sectionA[sectionA.length - 1]) ? (
                <button type="button" onClick={addRow} className="btn-add-row">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" /><path d="M12 8v8M8 12h8" />
                  </svg>
                  Add Entry
                </button>
              ) : (
                <div className="add-row-hint">
                  Fill Year, Semester & Activity to add more entries
                </div>
              )}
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

          {/* Action Buttons for Section A */}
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
            <button
              type="button"
              className="btn-next"
              disabled={!isSectionAComplete()}
              onClick={() => setCurrentSection(2)}
            >
              <span>Next Section</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </>
      )}

      {/* Section B View */}
      {currentSection === 2 && (
        <>
          {/* Section B: Additional Responsibilities (Department Level) */}
          <section className="appraisal-section section-b">
            <div className="section-header-bar">
              <div className="section-title">
                <span className="section-letter">B</span>
                <div>
                  <h3>Additional Responsibilities (Department Level)</h3>
                  <p className="section-subtitle">Contributions at department level</p>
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
                    <th className="col-upload">Upload</th>
                    <th className="col-actions"></th>
                  </tr>
                </thead>
                <tbody>
                  {sectionB.map((row, index) => (
                    <tr key={index} className={`table-row ${row.isLocked ? 'row-locked' : ''}`}>
                      <td>
                        <select
                          value={row.year}
                          onChange={(e) => handleRowChangeB(index, 'year', e.target.value)}
                          className="input-select"
                          disabled={row.isLocked}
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
                          onChange={(e) => handleRowChangeB(index, 'semester', e.target.value)}
                          className="input-select input-small"
                          disabled={row.isLocked}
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
                          onChange={(e) => handleRowChangeB(index, 'activity', e.target.value)}
                          placeholder="e.g., Department Coordinator"
                          className="input-text"
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.criteria}
                          onChange={(e) => handleRowChangeB(index, 'criteria', e.target.value)}
                          placeholder="e.g., Organized events"
                          className="input-text"
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          max="5"
                          step="0.5"
                          value={row.creditPointsFaculty}
                          onChange={(e) => handleRowChangeB(index, 'creditPointsFaculty', parseFloat(e.target.value) || 0)}
                          className="input-number"
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <div className="file-upload-cell">
                          <input
                            type="file"
                            id={`file-upload-b-${index}`}
                            onChange={(e) => handleFileUploadB(index, e.target.files[0])}
                            className="file-input-hidden"
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                            disabled={row.isLocked}
                          />
                          <label htmlFor={`file-upload-b-${index}`} className={`file-upload-btn ${row.isLocked ? 'disabled' : ''}`} title="Upload Document">
                            {row.supportingDoc && row.supportingDoc !== 'Uploading...' ? (
                              <span className="file-uploaded">✓</span>
                            ) : row.supportingDoc === 'Uploading...' ? (
                              <span className="file-uploading">⏳</span>
                            ) : (
                              <span className="file-icon">📤</span>
                            )}
                          </label>
                          <small style={{display:'block', fontSize:'0.65rem', color:'#6b7280', marginTop:'2px', lineHeight: '1'}}>PDF/JPG/PNG</small>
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
                          onClick={() => removeRowB(index)}
                          className="btn-remove-row"
                          disabled={sectionB.length <= 1 || row.isLocked}
                          title={row.isLocked ? 'Cannot remove locked row' : 'Remove row'}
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
              {sectionB.length === 0 || isRowFilled(sectionB[sectionB.length - 1]) ? (
                <button type="button" onClick={addRowB} className="btn-add-row">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" /><path d="M12 8v8M8 12h8" />
                  </svg>
                  Add Entry
                </button>
              ) : (
                <div className="add-row-hint">
                  Fill Year, Semester & Activity to add more entries
                </div>
              )}
              <div className="row-count">{sectionB.length} {sectionB.length === 1 ? 'entry' : 'entries'}</div>
            </div>

            <div className="section-footer">
              <div className="average-weightage">
                <div className="weightage-label">
                  <span>Total Weightage</span>
                  <small>Auto-calculated based on your entries</small>
                </div>
                <div className="weightage-value">
                  <span className="weightage-number">{sectionBAverageWeightage.toFixed(1)}</span>
                  <span className="weightage-max">/ 10</span>
                </div>
              </div>
            </div>
          </section>

          {/* Action Buttons for Section B */}
          <div className="appraisal-actions">
            <button
              type="button"
              className="btn-prev"
              onClick={() => setCurrentSection(1)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Previous Section</span>
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="btn-save"
              disabled={saving || submitting}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
              </svg>
              {saving ? 'Saving...' : 'Save Draft'}
            </button>
            <button
              type="button"
              className="btn-next"
              onClick={() => setCurrentSection(3)}
            >
              <span>Next Section</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </>
      )}

      {/* Section 3 View - Teaching Process */}
      {currentSection === 3 && (
        <>
          <section className="appraisal-section section-3">
            <div className="section-header-bar">
              <div className="section-title">
                <span className="section-letter">C</span>
                <div>
                  <h3>TEACHING PROCESS</h3>
                  <p className="section-subtitle">Track your teaching activities and class performance</p>
                </div>
              </div>
              <div className="section-meta">
                <span className="points-badge">Max 16 Points</span>
              </div>
            </div>

            <div className="section-table-wrapper">
              <table className="appraisal-table teaching-process-table">
                <thead>
                  <tr>
                    <th className="col-year">Academic Year</th>
                    <th className="col-course">Course Name</th>
                    <th className="col-year">Course Year</th>
                    <th className="col-branch">Branch</th>
                    <th className="col-semester">Sem.</th>
                    <th className="col-section">Section</th>
                    <th className="col-subject-code">Subject Code</th>
                    <th className="col-subject-name">Subject Name</th>
                    <th className="col-scheduled">Scheduled Classes</th>
                    <th className="col-held">Classes Held</th>
                    <th className="col-credit">Credit Pts<br />(Auto, Max 8)</th>
                    <th className="col-upload">Upload</th>
                    <th className="col-actions"></th>
                  </tr>
                </thead>
                <tbody>
                  {section3.map((row, index) => (
                    <tr key={index} className={`table-row ${row.isLocked ? 'row-locked' : ''}`}>
                      <td>
                        <input
                          type="text"
                          value={row.academicYear}
                          onChange={(e) => handleRowChangeSection3(index, 'academicYear', e.target.value)}
                          placeholder="2022-2023"
                          className="input-text input-small"
                          style={{ width: '100px' }}
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.courseName}
                          onChange={(e) => handleRowChangeSection3(index, 'courseName', e.target.value.toUpperCase())}
                          placeholder="B.TECH"
                          className="input-text input-small"
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <select
                          value={row.courseYear}
                          onChange={(e) => handleRowChangeSection3(index, 'courseYear', e.target.value)}
                          className="input-select input-small"
                          disabled={row.isLocked}
                        >
                          <option value="I">I</option>
                          <option value="II">II</option>
                          <option value="III">III</option>
                          <option value="IV">IV</option>
                          <option value="V">V</option>
                          <option value="VI">VI</option>
                        </select>
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.branch || ''}
                          onChange={(e) => handleRowChangeSection3(index, 'branch', e.target.value.toUpperCase())}
                          placeholder="CSE"
                          className="input-text input-small"
                          style={{ width: '60px' }}
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <select
                          value={row.semester}
                          onChange={(e) => handleRowChangeSection3(index, 'semester', e.target.value)}
                          className="input-select input-small"
                          disabled={row.isLocked}
                        >
                          <option value="I">I</option>
                          <option value="II">II</option>
                        </select>
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.section}
                          onChange={(e) => handleRowChangeSection3(index, 'section', e.target.value.toUpperCase())}
                          placeholder="A"
                          className="input-text input-small"
                          style={{ width: '50px' }}
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.subjectCode}
                          onChange={(e) => handleRowChangeSection3(index, 'subjectCode', e.target.value.toUpperCase())}
                          placeholder="CS301"
                          className="input-text input-small"
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.subjectName}
                          onChange={(e) => handleRowChangeSection3(index, 'subjectName', e.target.value.toUpperCase())}
                          placeholder="DATA STRUCTURES"
                          className="input-text"
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.scheduledClasses}
                          onChange={(e) => handleRowChangeSection3(index, 'scheduledClasses', parseInt(e.target.value) || 0)}
                          className="input-number"
                          placeholder="0"
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.classesHeld}
                          onChange={(e) => handleRowChangeSection3(index, 'classesHeld', parseInt(e.target.value) || 0)}
                          className="input-number"
                          placeholder="0"
                          disabled={row.isLocked}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={row.creditPointsFaculty}
                          readOnly
                          className="input-number readonly-field"
                        />
                      </td>
                      <td>
                        <div className="file-upload-cell">
                          <input
                            type="file"
                            id={`file-upload-3-${index}`}
                            onChange={(e) => handleFileUploadSection3(index, e.target.files[0])}
                            className="file-input-hidden"
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                            disabled={row.isLocked}
                          />
                          <label htmlFor={`file-upload-3-${index}`} className={`file-upload-btn ${row.isLocked ? 'disabled' : ''}`} title="Upload Document">
                            {row.supportingDoc && row.supportingDoc !== 'Uploading...' ? (
                              <span className="file-uploaded">✓</span>
                            ) : row.supportingDoc === 'Uploading...' ? (
                              <span className="file-uploading">⏳</span>
                            ) : (
                              <span className="file-icon">📤</span>
                            )}
                          </label>
                          <small style={{display:'block', fontSize:'0.65rem', color:'#6b7280', marginTop:'2px', lineHeight: '1'}}>PDF/JPG/PNG</small>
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
                          onClick={() => removeRowSection3(index)}
                          className="btn-remove-row"
                          disabled={section3.length <= 1 || row.isLocked}
                          title={row.isLocked ? 'Cannot remove locked row' : 'Remove row'}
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
              <button type="button" onClick={addRowSection3} className="btn-add-row">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" /><path d="M12 8v8M8 12h8" />
                </svg>
                Add Entry
              </button>
              <div className="row-count">{section3.length} {section3.length === 1 ? 'entry' : 'entries'}</div>
            </div>

            <div className="section-footer">
              <div className="average-weightage">
                <div className="weightage-label">
                  <span>Total Weightage</span>
                  <small>Auto-calculated based on your entries</small>
                </div>
                <div className="weightage-value">
                  <span className="weightage-number">{section3AverageWeightage.toFixed(1)}</span>
                  <span className="weightage-max">/ 16</span>
                </div>
              </div>
            </div>
          </section>

          {/* Action Buttons for Section 3 */}
          <div className="appraisal-actions">
            <button
              type="button"
              className="btn-prev"
              onClick={() => setCurrentSection(2)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Previous Section</span>
            </button>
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
            <button
              type="button"
              onClick={handleSubmit}
              className="btn-submit"
              disabled={!isFormReadyForSubmission() || submitting || saving}
              title={!isFormReadyForSubmission() ? 'Complete all fields in both sections to submit' : 'Submit to HOD for review'}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 2L11 13" />
                <path d="M22 2L15 22L11 13L2 9L22 2Z" />
              </svg>
              {submitting ? 'Submitting...' : 'Submit to Authority'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default TeachingAppraisal;
