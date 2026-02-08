import React, { useState, useEffect } from 'react';
import './InstitutionManagement.css';

const InstitutionManagement = ({ institutes, branches, onUpdate, apiService }) => {
  const [activeInstitute, setActiveInstitute] = useState(null);
  const [isAddingInstitute, setIsAddingInstitute] = useState(false);
  const [isAddingBranch, setIsAddingBranch] = useState(null);
  const [editingInstitute, setEditingInstitute] = useState(null);
  const [editingBranch, setEditingBranch] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  
  const [instituteForm, setInstituteForm] = useState({
    name: '', code: '', type: 'GNI', category: 'Teaching'
  });
  
  const [branchForm, setBranchForm] = useState({
    name: '', code: '', category: 'Teaching'
  });

  const instituteTypes = ['GNI', 'GNU', 'GNITC', 'GNIT', 'GNHMMCH'];
  const categories = ['Teaching', 'Labs', 'Non-Teaching', 'Support', 'Hospital'];

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const resetForms = () => {
    setInstituteForm({ name: '', code: '', type: 'GNI', category: 'Teaching' });
    setBranchForm({ name: '', code: '', category: 'Teaching' });
    setIsAddingInstitute(false);
    setIsAddingBranch(null);
    setEditingInstitute(null);
    setEditingBranch(null);
  };

  const handleCreateInstitute = async (e) => {
    e.preventDefault();
    if (!instituteForm.name || !instituteForm.code) {
      showToast('Please fill all required fields', 'error');
      return;
    }
    setLoading(true);
    try {
      await apiService.post('/data/institutes', instituteForm);
      showToast('Institute created successfully!');
      resetForms();
      onUpdate && onUpdate();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to create institute', 'error');
    }
    setLoading(false);
  };

  const handleUpdateInstitute = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiService.put(`/data/institutes/${editingInstitute._id}`, instituteForm);
      showToast('Institute updated successfully!');
      resetForms();
      onUpdate && onUpdate();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to update institute', 'error');
    }
    setLoading(false);
  };

  const handleDeleteInstitute = async (id) => {
    if (!window.confirm('Are you sure you want to delete this institute? This action cannot be undone.')) {
      return;
    }
    setLoading(true);
    try {
      await apiService.delete(`/data/institutes/${id}`);
      showToast('Institute deleted successfully!');
      setActiveInstitute(null);
      onUpdate && onUpdate();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to delete institute', 'error');
    }
    setLoading(false);
  };

  const handleCreateBranch = async (e, instituteId) => {
    e.preventDefault();
    if (!branchForm.name || !branchForm.code) {
      showToast('Please fill all required fields', 'error');
      return;
    }
    setLoading(true);
    try {
      await apiService.post('/data/branches', { ...branchForm, institute: instituteId });
      showToast('Branch created successfully!');
      resetForms();
      onUpdate && onUpdate();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to create branch', 'error');
    }
    setLoading(false);
  };

  const handleUpdateBranch = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiService.put(`/data/branches/${editingBranch._id}`, branchForm);
      showToast('Branch updated successfully!');
      resetForms();
      onUpdate && onUpdate();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to update branch', 'error');
    }
    setLoading(false);
  };

  const handleDeleteBranch = async (id) => {
    if (!window.confirm('Are you sure you want to delete this branch?')) {
      return;
    }
    setLoading(true);
    try {
      await apiService.delete(`/data/branches/${id}`);
      showToast('Branch deleted successfully!');
      onUpdate && onUpdate();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to delete branch', 'error');
    }
    setLoading(false);
  };

  const startEditInstitute = (institute) => {
    setEditingInstitute(institute);
    setInstituteForm({
      name: institute.name,
      code: institute.code,
      type: institute.type,
      category: institute.category || 'Teaching'
    });
  };

  const startEditBranch = (branch) => {
    setEditingBranch(branch);
    setBranchForm({
      name: branch.name,
      code: branch.code,
      category: branch.category || 'Teaching'
    });
  };

  const getBranchesForInstitute = (instituteId) => {
    return branches.filter(b => 
      b.institute === instituteId || 
      b.institute?._id === instituteId
    );
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'GNITC': return '🏛️';
      case 'GNIT': return '🎓';
      case 'GNHMMCH': return '🏥';
      case 'GNI': return '📚';
      case 'GNU': return '🌟';
      default: return '🏫';
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'Teaching': return 'linear-gradient(135deg, #2563eb, #3b82f6)';
      case 'Labs': return 'linear-gradient(135deg, #7c3aed, #8b5cf6)';
      case 'Non-Teaching': return 'linear-gradient(135deg, #059669, #10b981)';
      case 'Support': return 'linear-gradient(135deg, #d97706, #f59e0b)';
      case 'Hospital': return 'linear-gradient(135deg, #dc2626, #ef4444)';
      default: return 'linear-gradient(135deg, #6b7280, #9ca3af)';
    }
  };

  return (
    <div className="institution-management">
      {/* Toast Notification */}
      {toast && (
        <div className={`im-toast ${toast.type}`}>
          <span>{toast.type === 'success' ? '✓' : '✕'}</span>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="im-header">
        <div className="im-header-content">
          <h2>🏛️ Institutions & Departments</h2>
          <p>Manage your organization structure with ease</p>
        </div>
        <button 
          className="im-add-btn primary"
          onClick={() => { resetForms(); setIsAddingInstitute(true); }}
          disabled={loading}
        >
          <span>+</span> Add Institute
        </button>
      </div>

      {/* Stats Row */}
      <div className="im-stats">
        <div className="im-stat-card">
          <div className="stat-icon">🏫</div>
          <div className="stat-content">
            <span className="stat-value">{institutes.length}</span>
            <span className="stat-label">Institutes</span>
          </div>
        </div>
        <div className="im-stat-card">
          <div className="stat-icon">🔬</div>
          <div className="stat-content">
            <span className="stat-value">{branches.length}</span>
            <span className="stat-label">Branches</span>
          </div>
        </div>
        <div className="im-stat-card">
          <div className="stat-icon">📖</div>
          <div className="stat-content">
            <span className="stat-value">{branches.filter(b => b.category === 'Teaching').length}</span>
            <span className="stat-label">Teaching Depts</span>
          </div>
        </div>
      </div>

      {/* Add Institute Modal */}
      {(isAddingInstitute || editingInstitute) && (
        <div className="im-modal-overlay" onClick={() => resetForms()}>
          <div className="im-modal" onClick={e => e.stopPropagation()}>
            <div className="im-modal-header">
              <h3>{editingInstitute ? '✏️ Edit Institute' : '➕ Add New Institute'}</h3>
              <button className="im-close-btn" onClick={() => resetForms()}>×</button>
            </div>
            <form onSubmit={editingInstitute ? handleUpdateInstitute : handleCreateInstitute}>
              <div className="im-form-grid">
                <div className="im-form-group">
                  <label>Institute Name *</label>
                  <input
                    type="text"
                    value={instituteForm.name}
                    onChange={e => setInstituteForm({ ...instituteForm, name: e.target.value })}
                    placeholder="e.g., Guru Nanak Institute of Technology"
                    required
                  />
                </div>
                <div className="im-form-group">
                  <label>Code *</label>
                  <input
                    type="text"
                    value={instituteForm.code}
                    onChange={e => setInstituteForm({ ...instituteForm, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., GNIT"
                    required
                    maxLength={10}
                  />
                </div>
                <div className="im-form-group">
                  <label>Type *</label>
                  <select
                    value={instituteForm.type}
                    onChange={e => setInstituteForm({ ...instituteForm, type: e.target.value })}
                  >
                    {instituteTypes.map(t => (
                      <option key={t} value={t}>{getTypeIcon(t)} {t}</option>
                    ))}
                  </select>
                </div>
                <div className="im-form-group">
                  <label>Category</label>
                  <select
                    value={instituteForm.category}
                    onChange={e => setInstituteForm({ ...instituteForm, category: e.target.value })}
                  >
                    {categories.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="im-modal-actions">
                <button type="button" className="im-btn secondary" onClick={() => resetForms()}>
                  Cancel
                </button>
                <button type="submit" className="im-btn primary" disabled={loading}>
                  {loading ? 'Saving...' : (editingInstitute ? 'Update Institute' : 'Create Institute')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Branch Modal */}
      {(isAddingBranch || editingBranch) && (
        <div className="im-modal-overlay" onClick={() => resetForms()}>
          <div className="im-modal" onClick={e => e.stopPropagation()}>
            <div className="im-modal-header">
              <h3>{editingBranch ? '✏️ Edit Branch' : '➕ Add New Branch'}</h3>
              <button className="im-close-btn" onClick={() => resetForms()}>×</button>
            </div>
            <form onSubmit={editingBranch ? handleUpdateBranch : (e) => handleCreateBranch(e, isAddingBranch)}>
              <div className="im-form-grid">
                <div className="im-form-group full-width">
                  <label>Branch/Department Name *</label>
                  <input
                    type="text"
                    value={branchForm.name}
                    onChange={e => setBranchForm({ ...branchForm, name: e.target.value })}
                    placeholder="e.g., Computer Science & Engineering"
                    required
                  />
                </div>
                <div className="im-form-group">
                  <label>Code *</label>
                  <input
                    type="text"
                    value={branchForm.code}
                    onChange={e => setBranchForm({ ...branchForm, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., CSE"
                    required
                    maxLength={10}
                  />
                </div>
                <div className="im-form-group">
                  <label>Category</label>
                  <select
                    value={branchForm.category}
                    onChange={e => setBranchForm({ ...branchForm, category: e.target.value })}
                  >
                    {categories.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="im-modal-actions">
                <button type="button" className="im-btn secondary" onClick={() => resetForms()}>
                  Cancel
                </button>
                <button type="submit" className="im-btn primary" disabled={loading}>
                  {loading ? 'Saving...' : (editingBranch ? 'Update Branch' : 'Create Branch')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Institutes Grid */}
      <div className="im-grid">
        {institutes.map(institute => (
          <div 
            key={institute._id} 
            className={`im-card ${activeInstitute === institute._id ? 'expanded' : ''}`}
          >
            <div className="im-card-header" onClick={() => setActiveInstitute(activeInstitute === institute._id ? null : institute._id)}>
              <div className="im-card-icon" style={{ background: getCategoryColor(institute.category) }}>
                {getTypeIcon(institute.type)}
              </div>
              <div className="im-card-info">
                <h4>{institute.name}</h4>
                <div className="im-card-meta">
                  <span className="im-badge code">{institute.code}</span>
                  <span className="im-badge type">{institute.type}</span>
                  {institute.category && <span className="im-badge category">{institute.category}</span>}
                </div>
              </div>
              <div className="im-card-actions">
                <button 
                  className="im-icon-btn edit" 
                  onClick={(e) => { e.stopPropagation(); startEditInstitute(institute); }}
                  title="Edit"
                >
                  ✏️
                </button>
                <button 
                  className="im-icon-btn delete" 
                  onClick={(e) => { e.stopPropagation(); handleDeleteInstitute(institute._id); }}
                  title="Delete"
                >
                  🗑️
                </button>
                <span className={`im-expand-icon ${activeInstitute === institute._id ? 'open' : ''}`}>▼</span>
              </div>
            </div>

            {activeInstitute === institute._id && (
              <div className="im-card-body">
                <div className="im-branches-header">
                  <h5>🔬 Branches/Departments ({getBranchesForInstitute(institute._id).length})</h5>
                  <button 
                    className="im-add-btn small"
                    onClick={() => setIsAddingBranch(institute._id)}
                  >
                    + Add Branch
                  </button>
                </div>
                
                <div className="im-branches-grid">
                  {getBranchesForInstitute(institute._id).length === 0 ? (
                    <div className="im-empty-state">
                      <span>📭</span>
                      <p>No branches yet. Add your first branch!</p>
                    </div>
                  ) : (
                    getBranchesForInstitute(institute._id).map(branch => (
                      <div key={branch._id} className="im-branch-card">
                        <div className="im-branch-info">
                          <span className="im-branch-code">{branch.code}</span>
                          <span className="im-branch-name">{branch.name}</span>
                          {branch.category && (
                            <span className="im-badge small" style={{ background: getCategoryColor(branch.category) }}>
                              {branch.category}
                            </span>
                          )}
                        </div>
                        <div className="im-branch-actions">
                          <button onClick={() => startEditBranch(branch)} title="Edit">✏️</button>
                          <button onClick={() => handleDeleteBranch(branch._id)} title="Delete">🗑️</button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {institutes.length === 0 && (
          <div className="im-empty-state large">
            <span>🏫</span>
            <h4>No Institutes Yet</h4>
            <p>Get started by adding your first institute</p>
            <button className="im-btn primary" onClick={() => setIsAddingInstitute(true)}>
              + Add Institute
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default InstitutionManagement;
