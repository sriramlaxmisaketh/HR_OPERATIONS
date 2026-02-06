/**
 * BulkUploadWizard - Enhanced Bulk Employee Upload Component
 * 
 * Features:
 * - Full data preview with editable grid
 * - Auto-fix suggestions for dates, emails, usernames
 * - Duplicate detection with existing data display
 * - Real-time validation
 * - Premium UI/UX with animations
 */

import React, { useState, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { employeeAPI } from '../services/api';
import './BulkUploadWizard.css';

const BulkUploadWizard = ({ 
  institutes = [], 
  branches = [], 
  reportingRoles = [],
  onClose, 
  onSuccess 
}) => {
  // State
  const [step, setStep] = useState(1); // 1: Upload, 2: Preview, 3: Complete
  const [dragActive, setDragActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  
  // Data states
  const [rawData, setRawData] = useState([]);
  const [validationResults, setValidationResults] = useState(null);
  const [editedData, setEditedData] = useState([]);
  
  // Filter and selection states
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRows, setSelectedRows] = useState(new Set());
  
  // Upload progress
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0, results: null });
  
  const fileInputRef = useRef(null);
  
  // ============ FILE HANDLING ============
  
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };
  
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };
  
  const processFile = async (file) => {
    if (!file) return;
    
    const validTypes = ['text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(csv|xlsx|xls)$/i)) {
      alert('Please upload a CSV or Excel file');
      return;
    }
    
    setIsLoading(true);
    setLoadingMessage('📄 Reading file...');
    
    try {
      const data = await readFileData(file);
      setRawData(data);
      setEditedData(data.map(row => ({ ...row })));
      
      setLoadingMessage('🔍 Validating data...');
      await validateData(data);
      
      setStep(2);
    } catch (error) {
      console.error('File processing error:', error);
      alert(`Error processing file: ${error.message}`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };
  
  const readFileData = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          
          if (jsonData.length < 2) {
            reject(new Error('File appears to be empty or has no data rows'));
            return;
          }
          
          const headers = jsonData[0].map(h => String(h || '').trim().toLowerCase());
          const headerMap = {
            'employee id': 'employeeId',
            'emp id': 'employeeId',
            'name': 'username',
            'username': 'username',
            'email': 'email',
            'official email': 'email',
            'role': 'role',
            'designation': 'role',
            'institute': 'instituteCode',
            'institute code': 'instituteCode',
            'branch': 'branchCode',
            'branch code': 'branchCode',
            'joining date': 'joiningDate',
            'doj': 'joiningDate',
            'date of joining': 'joiningDate',
            'reporting to': 'reportingTo',
            'reports to': 'reportingTo',
            'hod': 'reportingTo'
          };
          
          const employees = [];
          for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (!row || row.length === 0 || row.every(cell => !cell)) continue;
            
            const emp = {};
            headers.forEach((header, idx) => {
              const mappedKey = headerMap[header] || header.replace(/\s+/g, '');
              if (mappedKey && row[idx] !== undefined && row[idx] !== null) {
                emp[mappedKey] = String(row[idx]).trim();
              }
            });
            
            if (emp.employeeId || emp.username || emp.email) {
              employees.push(emp);
            }
          }
          
          if (employees.length === 0) {
            reject(new Error('No valid employee data found in file'));
            return;
          }
          
          resolve(employees);
        } catch (err) {
          reject(err);
        }
      };
      
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsArrayBuffer(file);
    });
  };
  
  // ============ VALIDATION ============
  
  const validateData = async (data) => {
    try {
      const response = await employeeAPI.bulkValidateEnhanced(data);
      setValidationResults(response.data);
      
      // Initialize selected rows with valid ones
      const validRows = new Set();
      response.data.results.forEach((r, idx) => {
        if (r.isValid) validRows.add(idx);
      });
      setSelectedRows(validRows);
      
      // Update edited data with fixed values
      const newEditedData = data.map((emp, idx) => {
        const result = response.data.results[idx];
        return result ? { ...result.fixedData } : { ...emp };
      });
      setEditedData(newEditedData);
      
    } catch (error) {
      console.error('Validation error:', error);
      throw error;
    }
  };
  
  const revalidate = async () => {
    setIsLoading(true);
    setLoadingMessage('🔄 Re-validating...');
    try {
      await validateData(editedData);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };
  
  // ============ AUTO-FIX ============
  
  const applyAutoFix = (rowIdx, field, fixedValue) => {
    const newData = [...editedData];
    newData[rowIdx] = { ...newData[rowIdx], [field]: fixedValue };
    setEditedData(newData);
  };
  
  const applyAllAutoFixes = () => {
    if (!validationResults) return;
    
    const newData = [...editedData];
    validationResults.results.forEach((result, idx) => {
      if (result.autoFixes && result.autoFixes.length > 0) {
        result.autoFixes.forEach(fix => {
          newData[idx] = { ...newData[idx], [fix.field]: fix.fixed };
        });
      }
    });
    setEditedData(newData);
    
    // Re-validate after applying fixes
    setTimeout(() => revalidate(), 100);
  };
  
  // ============ CELL EDITING ============
  
  const handleCellChange = (rowIdx, field, value) => {
    const newData = [...editedData];
    newData[rowIdx] = { ...newData[rowIdx], [field]: value };
    setEditedData(newData);
  };
  
  // ============ SELECTION ============
  
  const toggleRowSelection = (idx) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(idx)) {
      newSelected.delete(idx);
    } else {
      newSelected.add(idx);
    }
    setSelectedRows(newSelected);
  };
  
  const selectAllValid = () => {
    if (!validationResults) return;
    const validRows = new Set();
    validationResults.results.forEach((r, idx) => {
      if (r.isValid) validRows.add(idx);
    });
    setSelectedRows(validRows);
  };
  
  const deselectAll = () => setSelectedRows(new Set());
  
  // ============ FILTERING ============
  
  const getFilteredResults = useCallback(() => {
    if (!validationResults) return [];
    
    return validationResults.results.filter((r, idx) => {
      // Status filter
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const data = editedData[idx] || r.originalData;
        return (
          (data.employeeId || '').toLowerCase().includes(query) ||
          (data.username || '').toLowerCase().includes(query) ||
          (data.email || '').toLowerCase().includes(query)
        );
      }
      
      return true;
    });
  }, [validationResults, statusFilter, searchQuery, editedData]);
  
  // ============ BULK CREATE ============
  
  const handleBulkCreate = async () => {
    const selectedEmployees = [];
    selectedRows.forEach(idx => {
      if (validationResults.results[idx]?.isValid) {
        selectedEmployees.push(editedData[idx]);
      }
    });
    
    if (selectedEmployees.length === 0) {
      alert('Please select valid employees to create');
      return;
    }
    
    setIsLoading(true);
    setUploadProgress({ current: 0, total: selectedEmployees.length, results: null });
    setLoadingMessage(`🚀 Creating ${selectedEmployees.length} employees...`);
    
    try {
      const response = await employeeAPI.bulkCreate(selectedEmployees);
      setUploadProgress({
        current: selectedEmployees.length,
        total: selectedEmployees.length,
        results: response.data.results
      });
      setStep(3);
      
      if (onSuccess) {
        onSuccess(response.data);
      }
    } catch (error) {
      console.error('Bulk create error:', error);
      alert(`Failed to create employees: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsLoading(false);
    }
  };
  
  // ============ RENDER HELPERS ============
  
  const getStatusIcon = (status) => {
    switch (status) {
      case 'valid': return '✅';
      case 'warning': return '⚠️';
      case 'error': return '❌';
      case 'duplicate': return '🔄';
      default: return '❓';
    }
  };
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'valid': return '#22c55e';
      case 'warning': return '#f59e0b';
      case 'error': return '#ef4444';
      case 'duplicate': return '#f97316';
      default: return '#6b7280';
    }
  };
  
  // ============ RENDER ============
  
  return (
    <div className="bulk-wizard-overlay" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="bulk-wizard-container">
        {/* Header */}
        <div className="bulk-wizard-header">
          <div className="header-content">
            <div className="header-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div>
              <h2>Bulk Upload Employees</h2>
              <p>Import multiple employees with smart validation</p>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        
        {/* Progress Steps */}
        <div className="wizard-steps">
          <div className={`step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'complete' : ''}`}>
            <div className="step-number">{step > 1 ? '✓' : '1'}</div>
            <span>Upload</span>
          </div>
          <div className="step-line"></div>
          <div className={`step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'complete' : ''}`}>
            <div className="step-number">{step > 2 ? '✓' : '2'}</div>
            <span>Preview & Fix</span>
          </div>
          <div className="step-line"></div>
          <div className={`step ${step >= 3 ? 'active' : ''}`}>
            <div className="step-number">3</div>
            <span>Complete</span>
          </div>
        </div>
        
        {/* Content Area */}
        <div className="wizard-content">
          {/* Loading Overlay */}
          {isLoading && (
            <div className="loading-overlay">
              <div className="loading-spinner"></div>
              <p>{loadingMessage}</p>
            </div>
          )}
          
          {/* Step 1: Upload */}
          {step === 1 && (
            <div className="step-upload">
              <div className="upload-instructions">
                <h3>📊 Get Started</h3>
                <p>Download the template, fill in employee details, and upload</p>
                
                <div className="template-buttons">
                  <button 
                    className="template-btn excel"
                    onClick={() => employeeAPI.downloadTemplate().then(res => {
                      const url = window.URL.createObjectURL(new Blob([res.data]));
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = 'employee_template.csv';
                      link.click();
                      // Clean up blob URL to prevent memory leak
                      window.URL.revokeObjectURL(url);
                    }).catch(err => {
                      console.error('Template download error:', err);
                      alert('Failed to download template. Please try again.');
                    })}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    Download Excel Template
                  </button>
                  <button 
                    className="template-btn google"
                    onClick={() => window.open('https://docs.google.com/spreadsheets/d/1e1JRTXezRTsz-BWe_N1sOmb6xZH1lW5TTOwVqbE9cFY/copy', '_blank')}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1.99 6H13V7h4.01v2zm0 4H13v-2h4.01v2zm-6 4H7v-2h4.01v2zm0-4H7v-2h4.01v2zm0-4H7V7h4.01v2zm6 8h-4.01v-2H17v2z" />
                    </svg>
                    Open Google Sheet
                  </button>
                </div>
              </div>
              
              <div 
                className={`dropzone ${dragActive ? 'active' : ''}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => processFile(e.target.files[0])}
                  style={{ display: 'none' }}
                />
                <div className="dropzone-content">
                  <div className="dropzone-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </div>
                  <p className="dropzone-text">
                    {dragActive ? 'Drop your file here!' : 'Drag & drop Excel or CSV file'}
                  </p>
                  <p className="dropzone-subtext">or click to browse</p>
                </div>
              </div>
              
              <div className="field-guide">
                <h4>📋 Required Fields</h4>
                <div className="field-list">
                  <span className="field required">Employee ID</span>
                  <span className="field required">Name</span>
                  <span className="field required">Email</span>
                  <span className="field required">Role</span>
                  <span className="field required">Institute Code</span>
                  <span className="field optional">Branch Code*</span>
                  <span className="field optional">Reporting To**</span>
                  <span className="field optional">Joining Date</span>
                </div>
                <p className="field-note">* Required for Employee and HOD roles<br/>** Required for Employee role (enter HOD's Employee ID)</p>
              </div>
            </div>
          )}
          
          {/* Step 2: Preview & Edit */}
          {step === 2 && validationResults && (
            <div className="step-preview">
              {/* Summary Cards */}
              <div className="summary-cards">
                <div className="summary-card total">
                  <span className="card-value">{validationResults.summary.total}</span>
                  <span className="card-label">Total Rows</span>
                </div>
                <div className="summary-card valid" onClick={() => setStatusFilter('valid')}>
                  <span className="card-value">{validationResults.summary.valid}</span>
                  <span className="card-label">✅ Valid</span>
                </div>
                <div className="summary-card warning" onClick={() => setStatusFilter('warning')}>
                  <span className="card-value">{validationResults.summary.warnings}</span>
                  <span className="card-label">⚠️ Fixable</span>
                </div>
                <div className="summary-card error" onClick={() => setStatusFilter('error')}>
                  <span className="card-value">{validationResults.summary.errors}</span>
                  <span className="card-label">❌ Errors</span>
                </div>
                <div className="summary-card duplicate" onClick={() => setStatusFilter('duplicate')}>
                  <span className="card-value">{validationResults.summary.duplicates}</span>
                  <span className="card-label">🔄 Duplicates</span>
                </div>
              </div>
              
              {/* Auto-Fix Banner */}
              {validationResults.summary.autoFixable > 0 && (
                <div className="autofix-banner">
                  <div className="autofix-info">
                    <span className="autofix-icon">🔧</span>
                    <span>{validationResults.summary.autoFixable} rows can be automatically fixed</span>
                  </div>
                  <button className="autofix-btn" onClick={applyAllAutoFixes}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    Fix All Issues
                  </button>
                </div>
              )}
              
              {/* Toolbar */}
              <div className="preview-toolbar">
                <div className="toolbar-left">
                  <div className="filter-tabs">
                    <button className={statusFilter === 'all' ? 'active' : ''} onClick={() => setStatusFilter('all')}>
                      All ({validationResults.summary.total})
                    </button>
                    <button className={statusFilter === 'valid' ? 'active' : ''} onClick={() => setStatusFilter('valid')}>
                      Valid ({validationResults.summary.valid})
                    </button>
                    <button className={statusFilter === 'error' ? 'active' : ''} onClick={() => setStatusFilter('error')}>
                      Errors ({validationResults.summary.errors})
                    </button>
                    <button className={statusFilter === 'duplicate' ? 'active' : ''} onClick={() => setStatusFilter('duplicate')}>
                      Duplicates ({validationResults.summary.duplicates})
                    </button>
                  </div>
                </div>
                <div className="toolbar-right">
                  <div className="search-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      type="text"
                      placeholder="Search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <button className="selection-btn" onClick={selectAllValid}>Select Valid</button>
                  <button className="selection-btn secondary" onClick={deselectAll}>Clear</button>
                </div>
              </div>
              
              {/* Data Grid */}
              <div className="data-grid-container">
                <table className="data-grid">
                  <thead>
                    <tr>
                      <th className="checkbox-col">
                        <input 
                          type="checkbox" 
                          checked={selectedRows.size === validationResults.results.filter(r => r.isValid).length}
                          onChange={(e) => e.target.checked ? selectAllValid() : deselectAll()}
                        />
                      </th>
                      <th className="status-col">Status</th>
                      <th>Employee ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Institute</th>
                      <th>Branch</th>
                      <th>Reporting To</th>
                      <th>Joining Date</th>
                      <th className="issues-col">Issues / Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getFilteredResults().map((result, displayIdx) => {
                      const idx = validationResults.results.indexOf(result);
                      const data = editedData[idx] || result.originalData;
                      
                      return (
                        <tr 
                          key={idx} 
                          className={`row-${result.status} ${selectedRows.has(idx) ? 'selected' : ''}`}
                        >
                          <td className="checkbox-col">
                            <input
                              type="checkbox"
                              checked={selectedRows.has(idx)}
                              onChange={() => toggleRowSelection(idx)}
                              disabled={!result.isValid}
                            />
                          </td>
                          <td className="status-col">
                            <span 
                              className="status-badge"
                              style={{ backgroundColor: getStatusColor(result.status) }}
                              title={result.status}
                            >
                              {getStatusIcon(result.status)}
                            </span>
                          </td>
                          <td>
                            <input
                              type="text"
                              value={data.employeeId || ''}
                              onChange={(e) => handleCellChange(idx, 'employeeId', e.target.value)}
                              className={result.errors.some(e => e.field === 'employeeId') ? 'has-error' : ''}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              value={data.username || ''}
                              onChange={(e) => handleCellChange(idx, 'username', e.target.value)}
                              className={result.errors.some(e => e.field === 'username') ? 'has-error' : ''}
                            />
                            {result.autoFixes.some(f => f.field === 'username') && (
                              <button 
                                className="inline-fix-btn"
                                onClick={() => applyAutoFix(idx, 'username', result.autoFixes.find(f => f.field === 'username').fixed)}
                                title="Apply auto-fix"
                              >
                                Fix
                              </button>
                            )}
                          </td>
                          <td>
                            <input
                              type="text"
                              value={data.email || ''}
                              onChange={(e) => handleCellChange(idx, 'email', e.target.value)}
                              className={result.errors.some(e => e.field === 'email') ? 'has-error' : ''}
                            />
                            {result.autoFixes.some(f => f.field === 'email') && (
                              <button 
                                className="inline-fix-btn"
                                onClick={() => applyAutoFix(idx, 'email', result.autoFixes.find(f => f.field === 'email').fixed)}
                                title="Apply auto-fix"
                              >
                                Fix
                              </button>
                            )}
                          </td>
                          <td>
                            <select
                              value={data.role || ''}
                              onChange={(e) => handleCellChange(idx, 'role', e.target.value)}
                              className={result.errors.some(e => e.field === 'role') ? 'has-error' : ''}
                            >
                              <option value="">Select Role</option>
                              <option value="Employee">Employee</option>
                              <option value="HOD">HOD</option>
                              <option value="Management">Management</option>
                              <option value="General Administration">General Administration</option>
                            </select>
                          </td>
                          <td>
                            <select
                              value={data.instituteCode || ''}
                              onChange={(e) => handleCellChange(idx, 'instituteCode', e.target.value)}
                              className={result.errors.some(e => e.field === 'instituteCode') ? 'has-error' : ''}
                            >
                              <option value="">Select</option>
                              {institutes.map(i => (
                                <option key={i._id} value={i.code}>{i.code}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              value={data.branchCode || ''}
                              onChange={(e) => handleCellChange(idx, 'branchCode', e.target.value)}
                              className={result.errors.some(e => e.field === 'branchCode') ? 'has-error' : ''}
                              disabled={!['Employee', 'HOD'].includes(data.role)}
                            >
                              <option value="">Select</option>
                              {branches
                                .filter(b => {
                                  const inst = institutes.find(i => i.code === data.instituteCode);
                                  return inst && (b.institute === inst._id || b.institute?._id === inst._id);
                                })
                                .map(b => (
                                  <option key={b._id} value={b.code}>{b.code}</option>
                                ))}
                            </select>
                          </td>
                          <td>
                            <select
                              value={data.reportingTo || ''}
                              onChange={(e) => handleCellChange(idx, 'reportingTo', e.target.value)}
                              className={result.errors.some(e => e.field === 'reportingTo') ? 'has-error' : ''}
                              disabled={data.role !== 'Employee'}
                            >
                              <option value="">Select HOD</option>
                              {reportingRoles
                                .filter(r => {
                                  // Filter by institute and branch if available
                                  const inst = institutes.find(i => i.code === data.instituteCode);
                                  const instId = inst?._id;
                                  // Match by institute, and optionally branch
                                  if (instId && r.institute === instId) {
                                    if (data.branchCode) {
                                      const br = branches.find(b => b.code === data.branchCode && (b.institute === instId || b.institute?._id === instId));
                                      return br && r.branch === br._id;
                                    }
                                    return true;
                                  }
                                  return false;
                                })
                                .map(r => (
                                  <option key={r._id} value={r.employeeId}>{r.name} ({r.employeeId})</option>
                                ))}
                            </select>
                          </td>
                          <td>
                            <input
                              type="text"
                              value={data.joiningDate || ''}
                              onChange={(e) => handleCellChange(idx, 'joiningDate', e.target.value)}
                              placeholder="YYYY-MM-DD"
                              className={result.errors.some(e => e.field === 'joiningDate') ? 'has-error' : ''}
                            />
                            {result.autoFixes.some(f => f.field === 'joiningDate') && (
                              <button 
                                className="inline-fix-btn"
                                onClick={() => applyAutoFix(idx, 'joiningDate', result.autoFixes.find(f => f.field === 'joiningDate').fixed)}
                                title="Apply auto-fix"
                              >
                                Fix
                              </button>
                            )}
                          </td>
                          <td className="issues-col">
                            {result.errors.length > 0 && (
                              <div className="error-tags">
                                {result.errors.slice(0, 2).map((err, i) => (
                                  <span key={i} className="error-tag" title={err.suggestion || ''}>
                                    {err.field}: {err.message}
                                  </span>
                                ))}
                                {result.errors.length > 2 && (
                                  <span className="more-errors">+{result.errors.length - 2} more</span>
                                )}
                              </div>
                            )}
                            {result.warnings.length > 0 && (
                              <div className="warning-tags">
                                {result.warnings.map((w, i) => (
                                  <span key={i} className="warning-tag">{w.message}</span>
                                ))}
                              </div>
                            )}
                            {result.isValid && result.errors.length === 0 && (
                              <span className="ready-tag">✓ Ready</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              
              {/* Actions */}
              <div className="preview-actions">
                <button className="back-btn" onClick={() => setStep(1)}>
                  ← Upload Different File
                </button>
                <button className="revalidate-btn" onClick={revalidate}>
                  🔄 Re-validate
                </button>
                <button 
                  className="create-btn"
                  onClick={handleBulkCreate}
                  disabled={selectedRows.size === 0}
                >
                  🚀 Create {selectedRows.size} Employee{selectedRows.size !== 1 ? 's' : ''}
                </button>
              </div>
            </div>
          )}
          
          {/* Step 3: Complete */}
          {step === 3 && uploadProgress.results && (
            <div className="step-complete">
              <div className="success-animation">
                <div className="success-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="16 8 10 14 8 12" />
                  </svg>
                </div>
                <h3>Bulk Upload Complete! 🎉</h3>
                <p>{uploadProgress.results.success?.length || 0} employees created successfully</p>
              </div>
              
              {uploadProgress.results.errors?.length > 0 && (
                <div className="completion-errors">
                  <h4>⚠️ {uploadProgress.results.errors.length} Failed</h4>
                  <div className="error-list">
                    {uploadProgress.results.errors.map((err, idx) => (
                      <div key={idx} className="error-item">
                        <span className="error-row">Row {err.row}</span>
                        <span className="error-id">{err.employeeId}</span>
                        <span className="error-msg">{err.errors?.join(', ')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="complete-actions">
                <button className="done-btn" onClick={onClose}>
                  ✓ Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulkUploadWizard;
