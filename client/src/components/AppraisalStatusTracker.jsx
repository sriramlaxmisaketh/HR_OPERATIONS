/**
 * AppraisalStatusTracker - Component to show appraisal submission status
 * 
 * Shows employees their appraisal status after submission:
 * - Status timeline (Draft → Submitted → Approved/Rejected)
 * - HOD review comments
 * - Credit points comparison (Faculty vs HOD assigned)
 */

import { useState } from 'react';
import './AppraisalStatusTracker.css';

const AppraisalStatusTracker = ({ appraisalData, employeeInfo, academicYear, onClose, onEdit }) => {
  const [activeSection, setActiveSection] = useState('A');

  if (!appraisalData) return null;

  const status = appraisalData.status;
  const isApproved = status === 'approved';
  const isRejected = status === 'rejected';
  const isUnderReview = status === 'under_review';
  const isSubmitted = status === 'submitted';

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusConfig = () => {
    switch (status) {
      case 'submitted':
        return {
          label: 'Submitted',
          icon: '📤',
          color: '#3b82f6',
          bgColor: 'rgba(59, 130, 246, 0.1)',
          message: 'Your appraisal has been submitted and is awaiting HOD review.'
        };
      case 'under_review':
        return {
          label: 'Under Review',
          icon: '🔍',
          color: '#f59e0b',
          bgColor: 'rgba(245, 158, 11, 0.1)',
          message: 'HOD is currently reviewing your appraisal.'
        };
      case 'approved':
        return {
          label: 'Approved',
          icon: '✅',
          color: '#10b981',
          bgColor: 'rgba(16, 185, 129, 0.1)',
          message: 'Your appraisal has been approved by HOD.'
        };
      case 'rejected':
        return {
          label: 'Rejected',
          icon: '❌',
          color: '#ef4444',
          bgColor: 'rgba(239, 68, 68, 0.1)',
          message: 'Your appraisal was not approved. Please review the comments below.'
        };
      default:
        return {
          label: status,
          icon: '📋',
          color: '#6b7280',
          bgColor: 'rgba(107, 114, 128, 0.1)',
          message: ''
        };
    }
  };

  const statusConfig = getStatusConfig();

  // Calculate totals
  const sectionATotalFaculty = appraisalData.sectionA?.reduce((sum, row) => sum + (row.creditPointsFaculty || 0), 0) || 0;
  const sectionATotalAuthority = appraisalData.sectionA?.reduce((sum, row) => sum + (row.creditPointsAuthority || 0), 0) || 0;
  const sectionBTotalFaculty = appraisalData.sectionB?.reduce((sum, row) => sum + (row.creditPointsFaculty || 0), 0) || 0;
  const sectionBTotalAuthority = appraisalData.sectionB?.reduce((sum, row) => sum + (row.creditPointsAuthority || 0), 0) || 0;

  const currentSection = activeSection === 'A' ? appraisalData.sectionA : appraisalData.sectionB;
  const currentTotalFaculty = activeSection === 'A' ? sectionATotalFaculty : sectionBTotalFaculty;
  const currentTotalAuthority = activeSection === 'A' ? sectionATotalAuthority : sectionBTotalAuthority;

  return (
    <div className="status-tracker-container">
      {/* Header */}
      <div className="status-tracker-header">
        <div className="header-info">
          <h2>Appraisal Status</h2>
          <p>Academic Year: {academicYear}</p>
        </div>
        <button className="btn-close-tracker" onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back to Dashboard
        </button>
      </div>

      {/* Status Card */}
      <div 
        className="status-card"
        style={{ 
          background: statusConfig.bgColor,
          borderColor: statusConfig.color
        }}
      >
        <div className="status-icon" style={{ color: statusConfig.color }}>
          {statusConfig.icon}
        </div>
        <div className="status-info">
          <h3 style={{ color: statusConfig.color }}>{statusConfig.label}</h3>
          <p>{statusConfig.message}</p>
          {appraisalData.submittedAt && (
            <span className="status-date">Submitted: {formatDate(appraisalData.submittedAt)}</span>
          )}
          {appraisalData.reviewedAt && (
            <span className="status-date">Reviewed: {formatDate(appraisalData.reviewedAt)}</span>
          )}
        </div>
      </div>

      {/* Timeline */}
      <div className="status-timeline">
        <div className={`timeline-step ${['draft'].includes(status) ? '' : 'completed'}`}>
          <div className="timeline-dot">1</div>
          <span>Draft</span>
        </div>
        <div className="timeline-line"></div>
        <div className={`timeline-step ${['submitted', 'under_review', 'approved', 'rejected'].includes(status) ? 'completed' : ''}`}>
          <div className="timeline-dot">2</div>
          <span>Submitted</span>
        </div>
        <div className="timeline-line"></div>
        <div className={`timeline-step ${['under_review', 'approved', 'rejected'].includes(status) ? 'completed' : ''}`}>
          <div className="timeline-dot">3</div>
          <span>Review</span>
        </div>
        <div className="timeline-line"></div>
        <div className={`timeline-step ${isApproved ? 'completed success' : isRejected ? 'completed rejected' : ''}`}>
          <div className="timeline-dot">4</div>
          <span>{isRejected ? 'Rejected' : 'Approved'}</span>
        </div>
      </div>

      {/* Review Comments */}
      {appraisalData.reviewComments && (
        <div className="review-comments-section">
          <h4>📝 HOD Review Comments</h4>
          <div className="review-comments-content">
            {appraisalData.reviewComments}
          </div>
        </div>
      )}

      {/* Section Tabs */}
      <div className="section-tabs">
        <button 
          className={`section-tab ${activeSection === 'A' ? 'active' : ''}`}
          onClick={() => setActiveSection('A')}
        >
          Section A - Institute Level
        </button>
        <button 
          className={`section-tab ${activeSection === 'B' ? 'active' : ''}`}
          onClick={() => setActiveSection('B')}
        >
          Section B - Department Level
        </button>
      </div>

      {/* Points Table */}
      <div className="points-table-container">
        <table className="points-table">
          <thead>
            <tr>
              <th>Year</th>
              <th>Sem</th>
              <th>Activity</th>
              <th>Criteria</th>
              <th>Your Points</th>
              {(isApproved || isRejected) && <th>HOD Points</th>}
              <th>Document</th>
            </tr>
          </thead>
          <tbody>
            {currentSection?.map((row, idx) => (
              <tr key={idx}>
                <td>{row.year || '-'}</td>
                <td>{row.semester || '-'}</td>
                <td>{row.activity || '-'}</td>
                <td>{row.criteria || '-'}</td>
                <td className="points-cell">{row.creditPointsFaculty || 0}</td>
                {(isApproved || isRejected) && (
                  <td className={`points-cell authority ${row.creditPointsAuthority !== row.creditPointsFaculty ? 'different' : ''}`}>
                    {row.creditPointsAuthority || 0}
                  </td>
                )}
                <td>
                  {row.supportingDoc ? (
                    <a href={row.supportingDoc} target="_blank" rel="noopener noreferrer" className="doc-link">
                      View 📄
                    </a>
                  ) : '-'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan="4" className="total-label">Total Points:</td>
              <td className="points-cell total">{Math.min(currentTotalFaculty, 10).toFixed(1)}</td>
              {(isApproved || isRejected) && (
                <td className="points-cell total authority">{Math.min(currentTotalAuthority, 10).toFixed(1)}</td>
              )}
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Summary */}
      {(isApproved || isRejected) && (
        <div className="points-summary">
          <div className="summary-card">
            <span className="summary-label">Section A Total (HOD)</span>
            <span className="summary-value">{Math.min(sectionATotalAuthority, 10).toFixed(1)} / 10</span>
          </div>
          <div className="summary-card">
            <span className="summary-label">Section B Total (HOD)</span>
            <span className="summary-value">{Math.min(sectionBTotalAuthority, 10).toFixed(1)} / 10</span>
          </div>
          <div className="summary-card total">
            <span className="summary-label">Grand Total</span>
            <span className="summary-value">
              {(Math.min(sectionATotalAuthority, 10) + Math.min(sectionBTotalAuthority, 10)).toFixed(1)} / 20
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppraisalStatusTracker;
