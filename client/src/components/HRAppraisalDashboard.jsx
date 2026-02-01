import React, { useState } from 'react';
import './HRAppraisalDashboard.css';

const HRAppraisalDashboard = ({ employees, onToggleAppraisal, branches }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBranch, setFilterBranch] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All'); // Active / Inactive

  // Helper to check if appraisal is active for an employee
  const isAppraisalActive = (emp) => {
    // Check if the expectedAppraisalDate is set and in the future/present
    // OR if the system has a flag. 
    // Based on user's previous code, it seems 'expectedAppraisalDate' presence implies it's active/scheduled?
    // Or maybe we need to check a status. 
    // Let's assume if expectedAppraisalDate is set, it's active/scheduled.
    return emp.expectedAppraisalDate != null;
  };

  const getFilteredEmployees = () => {
    return employees.filter(emp => {
        // Search
        const searchMatch = 
            emp.username.toLowerCase().includes(searchTerm.toLowerCase()) || 
            (emp.employeeId && emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase()));
        
        // Branch Filter
        const branchMatch = filterBranch === 'All' || (emp.branch && emp.branch.name === filterBranch);

        // Status Filter
        let statusMatch = true;
        if (filterStatus === 'Active') {
            statusMatch = isAppraisalActive(emp);
        } else if (filterStatus === 'Inactive') {
            statusMatch = !isAppraisalActive(emp);
        }

        return searchMatch && branchMatch && statusMatch;
    });
  };

  const filteredEmployees = getFilteredEmployees();

  return (
    <div className="hr-appraisal-dashboard">
      <div className="had-header">
        <div className="had-title">
            <h2>Appraisal Management</h2>
            <p>Manage employee appraisal cycles and view status</p>
        </div>
      </div>

      {/* Filters */}
      <div className="had-filters">
        <div className="had-search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input 
                type="text" 
                placeholder="Search by name or ID..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
        
        <select 
            className="had-select"
            value={filterBranch}
            onChange={(e) => setFilterBranch(e.target.value)}
        >
            <option value="All">All Branches</option>
            {branches.map(b => (
                <option key={b._id} value={b.name}>{b.name}</option>
            ))}
        </select>

        <select 
            className="had-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
        >
            <option value="All">All Status</option>
            <option value="Active">Appraisal Active</option>
            <option value="Inactive">Appraisal Inactive</option>
        </select>
      </div>

        {/* Master List */}
        <div className="had-table-container">
            <table className="had-table">
                <thead>
                    <tr>
                        <th>Employee</th>
                        <th>Branch</th>
                        <th>Appraisal Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredEmployees.length > 0 ? (
                        filteredEmployees.map(emp => {
                            const active = isAppraisalActive(emp);
                            return (
                                <tr key={emp._id}>
                                    <td>
                                        <div className="had-user-cell">
                                            <div className="had-avatar">
                                                {emp.username.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="had-name">{emp.username}</div>
                                                <div className="had-id">{emp.employeeId || 'No ID'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>{emp.branch?.name || '-'}</td>
                                    <td>
                                        <span className={`had-status-badge ${active ? 'active' : 'inactive'}`}>
                                            {active ? 'Active' : 'Inactive'}
                                        </span>
                                        {active && emp.expectedAppraisalDate && (
                                            <div className="had-date-sub">
                                                Due: {new Date(emp.expectedAppraisalDate).toLocaleDateString()}
                                            </div>
                                        )}
                                    </td>
                                    <td>
                                        <button 
                                            className={`had-action-btn ${active ? 'disable' : 'enable'}`}
                                            onClick={() => onToggleAppraisal(emp._id)}
                                        >
                                            {active ? 'Stop / Disable' : 'Start Appraisal'}
                                        </button>
                                    </td>
                                </tr>
                            );
                        })
                    ) : (
                        <tr>
                            <td colSpan="4" className="had-empty">No employees found matching filters</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    </div>
  );
};

export default HRAppraisalDashboard;
