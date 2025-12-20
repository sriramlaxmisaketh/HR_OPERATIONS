import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { employeeAPI, dataAPI, hrProfileAPI } from '../services/api';

const HRDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userProfile, setUserProfile] = useState(null);

  // Data states
  const [employees, setEmployees] = useState([]);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [branches, setBranches] = useState([]);
  const [institutes, setInstitutes] = useState([]);

  // Create employee form state
  const [createForm, setCreateForm] = useState({
    employeeId: '',
    username: '',
    role: '',
    institute: '',
    branch: ''
  });

  // Available roles
  const roles = ['Employee', 'HOD', 'Director', 'R&D'];

  // Institute toggle state (GNI or GNU) for Create Employee
  const [selectedInstitute, setSelectedInstitute] = useState('GNI');
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Default password for all new employees
  const DEFAULT_PASSWORD = 'Welcome@123';

  // Selected employee for detail view
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeDetail, setEmployeeDetail] = useState(null);
  const [commentText, setCommentText] = useState('');

  // Get current user
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    if (user.role !== 'HR') {
      navigate('/login');
      return;
    }
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [branchRes, instituteRes, employeesRes, pendingRes, profileRes] = await Promise.all([
        dataAPI.getBranches(),
        dataAPI.getInstitutes(),
        employeeAPI.getAll(),
        employeeAPI.getPending(),
        hrProfileAPI.getProfile()
      ]);
      setBranches(branchRes.data);
      setInstitutes(instituteRes.data);
      setEmployees(employeesRes.data);
      setPendingVerifications(pendingRes.data);
      setUserProfile(profileRes.data); // Need to add state for this
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Branch is required only for Employee and HOD roles
    const requiresBranch = createForm.role === 'Employee' || createForm.role === 'HOD';
    
    if (!createForm.employeeId || !createForm.username || !createForm.role || !createForm.institute) {
      setError('Please fill all required fields');
      return;
    }
    
    if (requiresBranch && !createForm.branch) {
      setError('Branch is required for Employee and HOD roles');
      return;
    }

    try {
      setLoading(true);
      const employeeData = {
        employeeId: createForm.employeeId,
        username: createForm.username,
        password: DEFAULT_PASSWORD,
        role: createForm.role,
        institute: createForm.institute
      };
      
      // Only include branch if role requires it
      if (requiresBranch && createForm.branch) {
        employeeData.branch = createForm.branch;
      }
      
      await employeeAPI.create(employeeData);
      setSuccess(`Employee created successfully! Default password: ${DEFAULT_PASSWORD}`);
      setCreateForm({ employeeId: '', username: '', role: '', institute: '', branch: '' });
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create employee');
    } finally {
      setLoading(false);
    }
  };

  const handleViewEmployee = async (userId) => {
    try {
      setLoading(true);
      const res = await employeeAPI.getById(userId);
      setEmployeeDetail(res.data);
      setSelectedEmployee(userId);
      setActiveTab('detail');
    } catch (err) {
      setError('Failed to load employee details');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmployee = async (userId) => {
    try {
      setLoading(true);
      await employeeAPI.verify(userId);
      setSuccess('Employee verified successfully!');
      fetchInitialData();
      setActiveTab('pending');
      setSelectedEmployee(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to verify employee');
    } finally {
      setLoading(false);
    }
  };

  const handleSendComment = async (userId) => {
    if (!commentText.trim()) {
      setError('Please enter a comment');
      return;
    }

    try {
      setLoading(true);
      await employeeAPI.sendComment(userId, commentText);
      setSuccess('Comment sent successfully!');
      setCommentText('');
      fetchInitialData();
      handleViewEmployee(userId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send comment');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async (userId) => {
    if (!window.confirm('Are you sure you want to deactivate this employee?')) return;

    try {
      setLoading(true);
      await employeeAPI.delete(userId);
      setSuccess('Employee deactivated successfully!');
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to deactivate employee');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending_details: { label: 'Pending Details', class: 'status-pending' },
      submitted: { label: 'Submitted', class: 'status-submitted' },
      verified: { label: 'Verified', class: 'status-verified' },
      needs_revision: { label: 'Needs Revision', class: 'status-revision' }
    };
    const config = statusConfig[status] || { label: status, class: '' };
    return <span className={`status-badge ${config.class}`}>{config.label}</span>;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Show loading screen with logo while data loads initially
  if (loading && employees.length === 0) {
    return (
      <div className="dashboard-loading-screen">
        <div className="dashboard-loader">
          <div className="loader-ring"></div>
          <div className="loader-ring"></div>
          <div className="loader-ring"></div>
          <div className="loader-logo">
            <img src="/logo.png" alt="Loading..." />
          </div>
        </div>
        <p className="loader-text">Loading HR Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Header with Logo */}
      <header className="dashboard-header logo-header">
        <div className="header-brand">
          <img src="/logo.png" alt="GNI Logo" className="header-logo-img" />
          <div className="brand-text">
            <h1>HR Dashboard</h1>
            <p>Employee Management System</p>
          </div>
        </div>
        <div className="header-controls">
          <span className="user-info">Welcome, <strong>{user.username}</strong></span>
          <button onClick={() => navigate('/hr-profile')} className="profile-btn" style={{ marginRight: '1rem', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white' }}>
            {userProfile?.personalInfo?.profilePicture ? (
              <img
                src={`http://localhost:5000${userProfile.personalInfo.profilePicture}`}
                alt="Profile"
                style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover', border: '2px solid white' }}
                onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }}
              />
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            )}
            <span style={{ display: userProfile?.personalInfo?.profilePicture ? 'none' : 'block' }}></span>
            HR Profile
          </button>
          <button onClick={handleLogout} className="logout-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            Logout
          </button>
        </div>
      </header>

      {/* Messages */}
      {error && <div className="message error-message">{error}</div>}
      {success && <div className="message success-message">{success}</div>}

      {/* Navigation Tabs - Desktop (Top) / Mobile (Bottom) */}
      <nav className="dashboard-nav glass-nav">
        <div className="nav-container">
          <button
            className={`nav-tab nav-pill ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1"></rect>
              <rect x="14" y="3" width="7" height="7" rx="1"></rect>
              <rect x="14" y="14" width="7" height="7" rx="1"></rect>
              <rect x="3" y="14" width="7" height="7" rx="1"></rect>
            </svg>
            <span className="nav-label">Overview</span>
          </button>
          <button
            className={`nav-tab nav-pill ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <line x1="19" y1="8" x2="19" y2="14"></line>
              <line x1="22" y1="11" x2="16" y2="11"></line>
            </svg>
            <span className="nav-label">Create Employee</span>
          </button>
          <button
            className={`nav-tab nav-pill ${activeTab === 'list' ? 'active' : ''}`}
            onClick={() => setActiveTab('list')}
          >
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            <span className="nav-label">All Employees</span>
          </button>
          <button
            className={`nav-tab nav-pill ${activeTab === 'pending' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span className="nav-label">Pending</span>
            {pendingVerifications.length > 0 && (
              <span className="nav-badge">{pendingVerifications.length}</span>
            )}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="dashboard-main">
        {loading && <div className="loading-overlay">Loading...</div>}

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="overview-section">
            <h2>Dashboard Overview</h2>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">👥</div>
                <div className="stat-content">
                  <h3>Total Employees</h3>
                  <p className="stat-number">{employees.length}</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">⏳</div>
                <div className="stat-content">
                  <h3>Pending Verifications</h3>
                  <p className="stat-number">{pendingVerifications.length}</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">✅</div>
                <div className="stat-content">
                  <h3>Verified</h3>
                  <p className="stat-number">
                    {employees.filter(e => e.profile?.verificationStatus?.status === 'verified').length}
                  </p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📝</div>
                <div className="stat-content">
                  <h3>Pending Details</h3>
                  <p className="stat-number">
                    {employees.filter(e => e.profile?.verificationStatus?.status === 'pending_details').length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Create Employee Tab */}
        {activeTab === 'create' && (
          <div className={`create-section ${selectedInstitute.toLowerCase()}-theme`}>
            {/* Institute Transition Loader */}
            {isTransitioning && (
              <div className="create-transition-overlay">
                <div className="transition-loader">
                  <div className="loader-ring"></div>
                  <div className="loader-ring"></div>
                  <div className="loader-ring"></div>
                  <p className="loader-text">Switching to {selectedInstitute}...</p>
                </div>
              </div>
            )}

            <h2>Create New Employee Account</h2>

            <form className="create-form enhanced-form" onSubmit={handleCreateEmployee}>
              {/* GNI / GNU Toggle Pills */}
              <div className="institute-toggle-section">
                <label className="toggle-label">Select Institute Type</label>
                <div className="institute-pills">
                  <button
                    type="button"
                    className={`institute-pill gni-pill ${selectedInstitute === 'GNI' ? 'active' : ''}`}
                    onClick={() => {
                      if (selectedInstitute !== 'GNI' && !isTransitioning) {
                        setIsTransitioning(true);
                        setTimeout(() => {
                          setSelectedInstitute('GNI');
                          setCreateForm({ ...createForm, institute: '', branch: '' });
                          setIsTransitioning(false);
                        }, 600);
                      }
                    }}
                    disabled={isTransitioning || loading}
                  >
                    <span className="pill-icon">🏛️</span>
                    GNI
                  </button>
                  <button
                    type="button"
                    className={`institute-pill gnu-pill ${selectedInstitute === 'GNU' ? 'active' : ''}`}
                    onClick={() => {
                      if (selectedInstitute !== 'GNU' && !isTransitioning) {
                        setIsTransitioning(true);
                        setTimeout(() => {
                          setSelectedInstitute('GNU');
                          setCreateForm({ ...createForm, institute: '', branch: '' });
                          setIsTransitioning(false);
                        }, 600);
                      }
                    }}
                    disabled={isTransitioning || loading}
                  >
                    <span className="pill-icon">🎓</span>
                    GNU
                  </button>
                </div>
              </div>

              {/* Employee ID */}
              <div className="form-group">
                <label htmlFor="employeeId">Employee ID *</label>
                <input
                  type="text"
                  id="employeeId"
                  value={createForm.employeeId}
                  onChange={(e) => setCreateForm({ ...createForm, employeeId: e.target.value })}
                  placeholder="Enter employee ID (e.g., EMP001)"
                  disabled={loading || isTransitioning}
                />
              </div>

              {/* Username */}
              <div className="form-group">
                <label htmlFor="username">Username *</label>
                <input
                  type="text"
                  id="username"
                  value={createForm.username}
                  onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                  placeholder="Enter username"
                  disabled={loading || isTransitioning}
                />
              </div>

              {/* Role Selection */}
              <div className="form-group">
                <label htmlFor="role">Role *</label>
                <select
                  id="role"
                  value={createForm.role}
                  onChange={(e) => setCreateForm({...createForm, role: e.target.value})}
                  disabled={loading || isTransitioning}
                >
                  <option value="">-- Select Role --</option>
                  {roles.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>

              {/* Institute Selection */}
              <div className="form-group">
                <label htmlFor="institute">Institute *</label>
                <select
                  id="institute"
                  value={createForm.institute}
                  onChange={(e) => setCreateForm({ ...createForm, institute: e.target.value, branch: '' })}
                  disabled={loading || isTransitioning}
                >
                  <option value="">-- Select Institute --</option>
                  {institutes
                    .filter(i => i.type === selectedInstitute)
                    .map(i => (
                      <option key={i._id} value={i._id}>{i.name} ({i.code})</option>
                    ))}
                </select>
              </div>

              {/* Branch Selection - Only show for Employee and HOD roles */}
              {(createForm.role === 'Employee' || createForm.role === 'HOD') && (
                <div className="form-group">
                  <label htmlFor="branch">Branch *</label>
                  <select
                    id="branch"
                    value={createForm.branch}
                    onChange={(e) => setCreateForm({...createForm, branch: e.target.value})}
                    disabled={loading || isTransitioning || !createForm.institute}
                  >
                    <option value="">-- Select Branch --</option>
                    {branches
                      .filter(b => b.institute === createForm.institute || b.institute?._id === createForm.institute)
                      .map(b => (
                        <option key={b._id} value={b._id}>{b.name} ({b.code})</option>
                      ))}
                  </select>
                </div>
              )}

              {/* Default Password Info */}
              <div className="password-info">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
                <span>Default password for all new employees: <strong>{DEFAULT_PASSWORD}</strong></span>
              </div>

              <button type="submit" className="submit-btn" disabled={loading || isTransitioning}>
                {loading ? 'Creating...' : 'Create Employee'}
              </button>
            </form>

            {/* Info Panel - Right Side */}
            <div className="create-info-panel">
              <div className="info-card">
                <div className="info-icon-container">
                  <img src="/logo.png" alt="GNI" className="info-logo" />
                </div>
                <h3>Welcome to HR Portal</h3>
                <p>Create and manage employee accounts efficiently with our streamlined system.</p>
              </div>

              <div className="info-features">
                <h4>Quick Guide</h4>
                <div className="feature-list">
                  <div className="feature-item">
                    <span className="feature-number">1</span>
                    <span>Select Institute Type (GNI/GNU)</span>
                  </div>
                  <div className="feature-item">
                    <span className="feature-number">2</span>
                    <span>Enter unique Employee ID</span>
                  </div>
                  <div className="feature-item">
                    <span className="feature-number">3</span>
                    <span>Add username &amp; select branch</span>
                  </div>
                  <div className="feature-item">
                    <span className="feature-number">4</span>
                    <span>Employee gets default password</span>
                  </div>
                </div>
              </div>

              <div className="info-stats">
                <div className="mini-stat">
                  <span className="mini-stat-number">{employees.length}</span>
                  <span className="mini-stat-label">Total Employees</span>
                </div>
                <div className="mini-stat">
                  <span className="mini-stat-number">{pendingVerifications.length}</span>
                  <span className="mini-stat-label">Pending</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Employees List Tab */}
        {activeTab === 'list' && (
          <div className="list-section">
            <h2>All Employees</h2>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Created By</th>
                    <th>Username</th>
                    <th>Branch</th>
                    <th>Institute</th>
                    <th>Created At</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp._id} className={!emp.isActive ? 'inactive-row' : ''}>
                      <td>{emp.creationLog?.createdBy || '-'}</td>
                      <td>{emp.username}</td>
                      <td>{emp.branch?.name || '-'}</td>
                      <td>{emp.institute?.name || '-'}</td>
                      <td>{formatDate(emp.creationLog?.createdAt)}</td>
                      <td>{getStatusBadge(emp.profile?.verificationStatus?.status || 'pending_details')}</td>
                      <td>
                        <button
                          className="action-btn view-btn"
                          onClick={() => handleViewEmployee(emp._id)}
                        >
                          View
                        </button>
                        {emp.isActive && (
                          <button
                            className="action-btn delete-btn"
                            onClick={() => handleDeleteEmployee(emp._id)}
                          >
                            Deactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {employees.length === 0 && (
                    <tr>
                      <td colSpan="7" className="no-data">No employees found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pending Verifications Tab */}
        {activeTab === 'pending' && (
          <div className="pending-section">
            <h2>Pending Verifications</h2>
            <div className="pending-list">
              {pendingVerifications.map((profile) => (
                <div key={profile._id} className="pending-card">
                  <div className="pending-info">
                    <h3>{profile.personalInfo?.fullName || profile.userId?.username}</h3>
                    <p>Username: {profile.userId?.username}</p>
                    <p>Submitted: {formatDate(profile.verificationStatus?.lastSubmittedAt)}</p>
                    <p>Created by: {profile.createdBy?.username}</p>
                  </div>
                  <div className="pending-actions">
                    <button
                      className="action-btn view-btn"
                      onClick={() => handleViewEmployee(profile.userId?._id)}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))}
              {pendingVerifications.length === 0 && (
                <div className="no-data">No pending verifications</div>
              )}
            </div>
          </div>
        )}

        {/* Employee Detail View */}
        {activeTab === 'detail' && employeeDetail && (
          <div className="detail-section">
            <button
              className="back-btn"
              onClick={() => { setActiveTab('list'); setSelectedEmployee(null); }}
            >
              ← Back to List
            </button>

            <h2>Employee Details</h2>

            <div className="detail-grid">
              {/* Account Info */}
              <div className="detail-card">
                <h3>Account Information</h3>
                <div className="detail-row">
                  <span className="label">Username:</span>
                  <span className="value">{employeeDetail.profile?.userId?.username}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Branch:</span>
                  <span className="value">{employeeDetail.profile?.userId?.branch?.name}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Institute:</span>
                  <span className="value">{employeeDetail.profile?.userId?.institute?.name}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Created By:</span>
                  <span className="value">{employeeDetail.creationLog?.createdByName}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Status:</span>
                  {getStatusBadge(employeeDetail.profile?.verificationStatus?.status)}
                </div>
                {employeeDetail.profile?.verificationStatus?.verifiedBy && (
                  <div className="detail-row">
                    <span className="label">Verified By:</span>
                    <span className="value">{employeeDetail.profile?.verificationStatus?.verifiedBy?.username}</span>
                  </div>
                )}
              </div>

              {/* Personal Info */}
              <div className="detail-card">
                <h3>Personal Information</h3>
                <div className="detail-row">
                  <span className="label">Full Name:</span>
                  <span className="value">{employeeDetail.profile?.personalInfo?.fullName || '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Date of Birth:</span>
                  <span className="value">{employeeDetail.profile?.personalInfo?.dateOfBirth ? new Date(employeeDetail.profile.personalInfo.dateOfBirth).toLocaleDateString() : '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Gender:</span>
                  <span className="value">{employeeDetail.profile?.personalInfo?.gender || '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Phone:</span>
                  <span className="value">{employeeDetail.profile?.personalInfo?.phone || '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Email:</span>
                  <span className="value">{employeeDetail.profile?.personalInfo?.email || '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Address:</span>
                  <span className="value">{employeeDetail.profile?.personalInfo?.address || '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Emergency Contact:</span>
                  <span className="value">{employeeDetail.profile?.personalInfo?.emergencyContact || '-'}</span>
                </div>
              </div>

              {/* Professional Info */}
              <div className="detail-card">
                <h3>Professional Information</h3>
                <div className="detail-row">
                  <span className="label">Employee ID:</span>
                  <span className="value">{employeeDetail.profile?.professionalInfo?.employeeId || '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Department:</span>
                  <span className="value">{employeeDetail.profile?.professionalInfo?.department || '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Designation:</span>
                  <span className="value">{employeeDetail.profile?.professionalInfo?.designation || '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Joining Date:</span>
                  <span className="value">{employeeDetail.profile?.professionalInfo?.joiningDate ? new Date(employeeDetail.profile.professionalInfo.joiningDate).toLocaleDateString() : '-'}</span>
                </div>
              </div>
            </div>

            {/* Verification Actions */}
            {employeeDetail.profile?.verificationStatus?.status === 'submitted' && (
              <div className="verification-actions">
                <h3>Verification Actions</h3>
                <div className="action-buttons">
                  <button
                    className="verify-btn"
                    onClick={() => handleVerifyEmployee(selectedEmployee)}
                    disabled={loading}
                  >
                    ✅ Verify This Employee
                  </button>
                </div>
                <div className="comment-section">
                  <h4>Or Send Revision Comment</h4>
                  <textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Enter your comment for the employee..."
                    rows="3"
                  />
                  <button
                    className="comment-btn"
                    onClick={() => handleSendComment(selectedEmployee)}
                    disabled={loading || !commentText.trim()}
                  >
                    Send Comment
                  </button>
                </div>
              </div>
            )}

            {/* Comments History */}
            {employeeDetail.comments && employeeDetail.comments.length > 0 && (
              <div className="comments-history">
                <h3>Comments History</h3>
                <div className="comments-list">
                  {employeeDetail.comments.map((comment) => (
                    <div key={comment._id} className="comment-item">
                      <div className="comment-header">
                        <span className="comment-from">From: {comment.fromHRName}</span>
                        <span className="comment-date">{formatDate(comment.createdAt)}</span>
                      </div>
                      <p className="comment-text">{comment.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default HRDashboard;
