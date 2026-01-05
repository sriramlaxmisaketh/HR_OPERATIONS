import './VerificationPanel.css';

/**
 * Modern Verification Action Panel Component
 * 
 * A clean, professional verification panel for HR/admin dashboard
 * with proper alignment, visual hierarchy, and modern styling.
 */
function VerificationPanel({ 
  onApprove, 
  onUnlock, 
  onRequestChanges, 
  commentText, 
  onCommentChange,
  loading = false 
}) {
  return (
    <div className="verification-panel">
      {/* Header with Status */}
      <div className="verification-panel-header">
        <div className="verification-status">
          <span className="status-icon">⚠️</span>
          <span className="status-text">Pending Verification</span>
        </div>
      </div>

      {/* Action Buttons Row */}
      <div className="verification-actions">
        <button 
          className="verification-btn verification-btn-approve"
          onClick={onApprove}
          disabled={loading}
        >
          <span className="btn-icon">✓</span>
          Approve & Verify
        </button>
        
        <button 
          className="verification-btn verification-btn-unlock"
          onClick={onUnlock}
          disabled={loading}
        >
          <span className="btn-icon">🔓</span>
          Unlock Profile
        </button>
      </div>

      {/* Feedback Section */}
      <div className="verification-feedback">
        <textarea
          className="verification-textarea"
          placeholder="Enter revision comments or feedback for the employee..."
          value={commentText}
          onChange={onCommentChange}
          rows={3}
        />
        
        <button 
          className="verification-btn verification-btn-changes"
          onClick={onRequestChanges}
          disabled={loading || !commentText?.trim()}
        >
          <span className="btn-icon">📝</span>
          Request Changes
        </button>
      </div>
    </div>
  );
}

export default VerificationPanel;
