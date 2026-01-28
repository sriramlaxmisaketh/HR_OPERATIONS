import { useState, useEffect } from 'react';
import { hierarchyAPI } from '../services/api';
import HierarchyEditor from '../components/HierarchyEditor';
import './Hierarchy.css';

const Hierarchy = () => {
  const [step, setStep] = useState('purpose'); // 'purpose', 'selection', 'mode', 'editor'
  const [purpose, setPurpose] = useState('');
  const [mode, setMode] = useState(''); // 'blank' or 'template'
  const [currentHierarchy, setCurrentHierarchy] = useState(null);
  const [savedHierarchies, setSavedHierarchies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showNameModal, setShowNameModal] = useState(false);
  const [newHierarchyName, setNewHierarchyName] = useState('');
  const [tempMode, setTempMode] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [hierarchyToDelete, setHierarchyToDelete] = useState(null);

  // Load saved hierarchies when purpose changes
  useEffect(() => {
    if (purpose) {
      loadSavedHierarchies();
    }
  }, [purpose]);

  const loadSavedHierarchies = async () => {
    try {
      setLoading(true);
      const response = await hierarchyAPI.getAll(purpose);
      if (response.data.hierarchies && response.data.hierarchies.length > 0) {
        setSavedHierarchies(response.data.hierarchies);
        setStep('selection');
      } else {
        // No existing hierarchies, go straight to creation mode
        setStep('mode');
      }
    } catch (err) {
      console.error('Error loading hierarchies:', err);
      // Fallback to mode selection on error
      setStep('mode');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectHierarchy = (hierarchy) => {
    setCurrentHierarchy(hierarchy);
    setStep('editor');
  };

  const handleDeleteHierarchy = (e, hierarchy) => {
    e.stopPropagation();
    setHierarchyToDelete(hierarchy);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!hierarchyToDelete) return;

    try {
      setLoading(true);
      await hierarchyAPI.delete(hierarchyToDelete._id);
      setShowDeleteModal(false);
      setHierarchyToDelete(null);
      // Reload list
      await loadSavedHierarchies();
    } catch (err) {
      console.error('Error deleting hierarchy:', err);
      alert(err.response?.data?.error || 'Failed to delete hierarchy');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    setStep('mode');
  };

  const handlePurposeSelect = (selectedPurpose) => {
    setPurpose(selectedPurpose);
    setStep('mode');
  };

  const handleModeSelect = (selectedMode) => {
    setTempMode(selectedMode);
    setNewHierarchyName(`${purpose.charAt(0).toUpperCase() + purpose.slice(1)} Hierarchy ${new Date().getFullYear()}`);
    setShowNameModal(true);
  };

  const handleCreateConfirmed = async () => {
    if (!newHierarchyName.trim()) {
      alert('Please enter a hierarchy name');
      return;
    }

    setShowNameModal(false);
    setMode(tempMode);
    setLoading(true);
    setError(null);

    try {
      // Create new hierarchy
      const response = await hierarchyAPI.create({
        name: newHierarchyName,
        purpose,
        fromTemplate: true  // Always create with VC and MD
      });

      setCurrentHierarchy(response.data.hierarchy);
      setStep('editor');
    } catch (err) {
      console.error('Error creating hierarchy:', err);
      setError(err.response?.data?.error || 'Failed to create hierarchy');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToPurpose = () => {
    setStep('purpose');
    setPurpose('');
    setMode('');
    setCurrentHierarchy(null);
    setSavedHierarchies([]);
  };

  const handleBackToSelection = () => {
    setStep('selection');
    loadSavedHierarchies(); // Reload to get updates
    setCurrentHierarchy(null);
  };

  if (step === 'editor' && currentHierarchy) {
    return (
      <HierarchyEditor
        hierarchy={currentHierarchy}
        purpose={purpose}
        onBack={handleBackToSelection}
      />
    );
  }

  return (
    <div className="hierarchy-container">
      {/* Purpose Selection */}
      {step === 'purpose' && (
        <div className="hierarchy-welcome">
          <div className="hierarchy-welcome-content">
            <div className="hierarchy-icon-container">
              <svg className="hierarchy-main-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="9" y="3" width="6" height="6" rx="1" />
                <rect x="3" y="15" width="6" height="6" rx="1" />
                <rect x="15" y="15" width="6" height="6" rx="1" />
                <path d="M12 9v3" />
                <path d="M12 12L6 15" />
                <path d="M12 12l6 3" />
              </svg>
            </div>
            
            <h1 className="hierarchy-welcome-title">
              Hierarchy Management
            </h1>
            <p className="hierarchy-welcome-subtitle">
              Create and manage organizational reporting structures
            </p>

            <div className="purpose-selection">
              <h2 className="purpose-title">Select Hierarchy Purpose</h2>
              
              <div className="purpose-cards">
                <button
                  className="purpose-card appraisal"
                  onClick={() => handlePurposeSelect('appraisal')}
                >
                  <div className="purpose-card-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </div>
                  <h3>Appraisal Hierarchy</h3>
                  <p>Manage appraisal approval and review workflows</p>
                  <div className="purpose-card-arrow">→</div>
                </button>

                <button
                  className="purpose-card reporting"
                  onClick={() => handlePurposeSelect('reporting')}
                >
                  <div className="purpose-card-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </div>
                  <h3>Reporting Hierarchy</h3>
                  <p>Define organizational reporting structures</p>
                  <div className="purpose-card-arrow">→</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hierarchy Selection (Saved Drafts) */}
      {step === 'selection' && (
        <div className="hierarchy-mode-selection">
          <button className="back-button" onClick={handleBackToPurpose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <div className="mode-content">
            <h2 className="mode-title">
              Existing Hierarchies
            </h2>
            <p className="mode-subtitle">
              Select an existing hierarchy to edit or create a new one
            </p>

            <div className="saved-hierarchies-list">
              {savedHierarchies.map(h => (

                <div 
                  key={h._id} 
                  className={`saved-hierarchy-card ${h.isActive ? 'active-hierarchy' : ''}`}
                  onClick={() => handleSelectHierarchy(h)}
                  role="article"
                  aria-label={`Select hierarchy ${h.name}`}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      handleSelectHierarchy(h);
                    }
                  }}
                >
                  <button 
                    className="card-delete-btn"
                    onClick={(e) => handleDeleteHierarchy(e, h)}
                    title="Delete Hierarchy"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2-2h2" />
                    </svg>
                  </button>
                  <div className="hierarchy-card-header">
                    <div className="hierarchy-status">
                      {h.isActive ? (
                        <span className="status-badge active">Active</span>
                      ) : (
                        <span className="status-badge draft">Draft</span>
                      )}
                      <span className="version-tag">v{h.version}</span>
                    </div>
                    <span className="hierarchy-date">
                      {new Date(h.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3>{h.name}</h3>
                  <p className="hierarchy-desc">
                    {h.description || 'No description'}
                  </p>
                </div>
              ))}

              <button className="saved-hierarchy-card create-new" onClick={handleCreateNew}>
                <div className="create-new-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </div>
                <h3>Create New</h3>
                <p>Start a new hierarchy version</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mode Selection */}
      {step === 'mode' && (
        <div className="hierarchy-mode-selection">
          <button className="back-button" onClick={savedHierarchies.length > 0 ? handleBackToSelection : handleBackToPurpose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <div className="mode-content">
            <h2 className="mode-title">
              Choose How to Start
            </h2>
            <p className="mode-subtitle">
              Create your {purpose} hierarchy from scratch or use a template
            </p>

            {error && (
              <div className="error-message">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {error}
              </div>
            )}

            <div className="mode-cards">
              <button
                className="mode-card blank"
                onClick={() => handleModeSelect('blank')}
                disabled={loading}
              >
                <div className="mode-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <line x1="12" y1="8" x2="12" y2="16" />
                    <line x1="8" y1="12" x2="16" y2="12" />
                  </svg>
                </div>
                <h3>Start Fresh</h3>
                <p>Begin with VC and MD structure, customize from there</p>
                <ul className="mode-features">
                  <li>Pre-configured VC & MD</li>
                  <li>Add custom roles</li>
                  <li>Full flexibility</li>
                </ul>
              </button>

              <button
                className="mode-card template"
                onClick={() => handleModeSelect('template')}
                disabled={loading}
              >
                <div className="mode-card-badge">Same Structure</div>
                <div className="mode-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <path d="M12 18v-6M9 15l3 3 3-3" />
                  </svg>
                </div>
                <h3>Use Template</h3>
                <p>Start with VC and MD (same as fresh start)</p>
                <ul className="mode-features">
                  <li>Pre-configured VC & MD</li>
                  <li>Quick setup</li>
                  <li>Fully customizable</li>
                </ul>
              </button>
            </div>

            {loading && (
              <div className="loading-overlay">
                <div className="loading-spinner"></div>
                <p>Creating hierarchy...</p>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Delete Confirmation Modal */}
      {showDeleteModal && hierarchyToDelete && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{
              width: '64px',
              height: '64px',
              margin: '0 auto 20px',
              background: '#fef2f2',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" style={{ width: '32px', height: '32px' }}>
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>
            
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '8px', color: '#1e293b', textAlign: 'center' }}>
              Delete Hierarchy?
            </h2>
            <p style={{ color: '#64748b', textAlign: 'center', marginBottom: '8px' }}>
              You are about to delete <strong style={{ color: '#1e293b' }}>"{hierarchyToDelete.name}"</strong>
            </p>
            <p style={{ color: '#ef4444', fontSize: '0.9rem', textAlign: 'center', marginBottom: '24px' }}>
              This action cannot be undone.
            </p>
            
            <div className="modal-actions">
              <button 
                onClick={() => {
                  setShowDeleteModal(false);
                  setHierarchyToDelete(null);
                }}
                style={{ 
                  padding: '12px 24px', 
                  borderRadius: '12px', 
                  border: 'none', 
                  background: '#f1f5f9', 
                  color: '#475569', 
                  fontWeight: '600', 
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.target.style.background = '#e2e8f0'}
                onMouseOut={(e) => e.target.style.background = '#f1f5f9'}
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                disabled={loading}
                style={{ 
                  padding: '12px 24px', 
                  borderRadius: '12px', 
                  border: 'none', 
                  background: '#ef4444', 
                  color: 'white', 
                  fontWeight: '600', 
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.6 : 1,
                  boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => !loading && (e.target.style.transform = 'translateY(-2px)')}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
              >
                {loading ? 'Deleting...' : 'Delete Hierarchy'}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Name Input Modal */}
      {showNameModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '8px', color: '#1e293b' }}>Name Your Hierarchy</h2>
            <p style={{ color: '#64748b' }}>Give this new version a descriptive name to identify it easily.</p>
            
            <input
              type="text"
              className="modal-input"
              value={newHierarchyName}
              onChange={(e) => setNewHierarchyName(e.target.value)}
              placeholder="e.g. Engineering Hierarchy Draft 1"
              autoFocus
            />
            
            <div className="modal-actions">
              <button 
                onClick={() => setShowNameModal(false)}
                style={{ 
                  padding: '12px 24px', 
                  borderRadius: '12px', 
                  border: 'none', 
                  background: '#f1f5f9', 
                  color: '#475569', 
                  fontWeight: '600', 
                  cursor: 'pointer' 
                }}
              >
                Cancel
              </button>
              <button 
                onClick={handleCreateConfirmed}
                style={{ 
                  padding: '12px 24px', 
                  borderRadius: '12px', 
                  border: 'none', 
                  background: '#8b5cf6', 
                  color: 'white', 
                  fontWeight: '600', 
                  cursor: 'pointer' 
                }}
              >
                Create Hierarchy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Hierarchy;
