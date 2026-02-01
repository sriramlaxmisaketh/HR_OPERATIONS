/**
 * HODHome - Main HOD Portal Page
 * 
 * Features:
 * - Dashboard with department statistics
 * - Faculty directory with search and filter
 * - Appraisal review workflow
 * - Department analytics
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { hodAPI, profileAPI, dataAPI, BASE_URL } from '../services/api';
import HODLayout from '../components/HODLayout';
import { formatDisplayName } from '../utils/formatDisplayName';
import './HODHome.css';

const HODHome = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // User data
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [userProfile, setUserProfile] = useState(null);
  const [departmentName, setDepartmentName] = useState('');

  // Dashboard stats
  const [stats, setStats] = useState({
    totalFaculty: 0,
    verifiedProfiles: 0,
    pendingProfiles: 0,
    needsRevisionProfiles: 0,
    pendingDetailsProfiles: 0,
    pendingAppraisals: 0
  });
  const [recentAppraisals, setRecentAppraisals] = useState([]);
  const [recentSubmissions, setRecentSubmissions] = useState([]);

  // Faculty list
  const [faculty, setFaculty] = useState([]);
  const [facultySearch, setFacultySearch] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('');
  const [employeeTypeFilter, setEmployeeTypeFilter] = useState(''); // New Filter
  const [designationFilter, setDesignationFilter] = useState(''); // New Filter
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [facultyDetail, setFacultyDetail] = useState(null);

  // Appraisals
  const [appraisals, setAppraisals] = useState([]);
  const [appraisalFilter, setAppraisalFilter] = useState('submitted');
  const [selectedAppraisal, setSelectedAppraisal] = useState(null);
  const [appraisalDetail, setAppraisalDetail] = useState(null);
  const [reviewComments, setReviewComments] = useState('');
  // HOD authority points for appraisal review
  const [sectionAAuthorityPoints, setSectionAAuthorityPoints] = useState([]);
  const [sectionBAuthorityPoints, setSectionBAuthorityPoints] = useState([]);

  // Analytics
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    if (user.role !== 'HOD') {
      navigate('/login');
      return;
    }
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [profileRes, dashboardRes, analyticsRes] = await Promise.all([
        profileAPI.getMe(),
        hodAPI.getDashboardStats(),
        hodAPI.getAnalytics() // Fetch analytics for designations
      ]);

      setUserProfile(profileRes.data);
      setStats(dashboardRes.data.stats);
      setRecentAppraisals(dashboardRes.data.recentAppraisals || []);
      setRecentSubmissions(dashboardRes.data.recentSubmissions || []);
      setAnalytics(analyticsRes.data); // Set analytics data

      // Get branch name
      if (profileRes.data?.userId?.branch?.name) {
        setDepartmentName(profileRes.data.userId.branch.name);
      }
    } catch (err) {
      console.error('Error fetching initial data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchFaculty = async () => {
    try {
      setLoading(true);
      const res = await hodAPI.getFaculty({
        search: facultySearch,
        status: facultyFilter,
        employeeType: employeeTypeFilter,
        designation: designationFilter
      });
      setFaculty(res.data.faculty || []);
    } catch (err) {
      console.error('Error fetching faculty:', err);
      setError('Failed to load faculty list');
    } finally {
      setLoading(false);
    }
  };

  const fetchFacultyDetail = async (id) => {
    try {
      setLoading(true);
      const res = await hodAPI.getFacultyById(id);
      setFacultyDetail(res.data);
      setSelectedFaculty(id);
      setActiveTab('facultyDetail');
    } catch (err) {
      console.error('Error fetching faculty detail:', err);
      setError('Failed to load faculty profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchAppraisals = async () => {
    try {
      setLoading(true);
      const res = await hodAPI.getAppraisals({
        status: appraisalFilter,
        employeeType: employeeTypeFilter,
        designation: designationFilter
      });
      setAppraisals(res.data.appraisals || []);
    } catch (err) {
      console.error('Error fetching appraisals:', err);
      setError('Failed to load appraisals');
    } finally {
      setLoading(false);
    }
  };

  const fetchAppraisalDetail = async (id) => {
    try {
      setLoading(true);
      const res = await hodAPI.getAppraisalById(id);
      setAppraisalDetail(res.data);
      setSelectedAppraisal(id);
      setActiveTab('appraisalDetail');
    } catch (err) {
      console.error('Error fetching appraisal detail:', err);
      setError('Failed to load appraisal');
    } finally {
      setLoading(false);
    }
  };

  const handleReviewAppraisal = async (action) => {
    if (!selectedAppraisal) return;

    try {
      setLoading(true);
      await hodAPI.reviewAppraisal(selectedAppraisal, {
        action,
        comments: reviewComments,
        sectionAAuthorityPoints,
        sectionBAuthorityPoints
      });
      setSuccess(`Appraisal ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'sent for revision'} successfully!`);
      setActiveTab('appraisals');
      setSelectedAppraisal(null);
      setAppraisalDetail(null);
      setReviewComments('');
      setSectionAAuthorityPoints([]);
      setSectionBAuthorityPoints([]);
      fetchAppraisals();
    } catch (err) {
      console.error('Error reviewing appraisal:', err);
      setError('Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await hodAPI.getAnalytics();
      setAnalytics(res.data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'faculty') {
      fetchFaculty();
    } else if (activeTab === 'appraisals') {
      fetchAppraisals();
    } else if (activeTab === 'analytics') {
      fetchAnalytics();
    }
  }, [activeTab, facultySearch, facultyFilter, appraisalFilter, employeeTypeFilter, designationFilter]);

  // Initialize authority points when appraisal detail is loaded
  useEffect(() => {
    if (appraisalDetail) {
      // Initialize with existing authority points or faculty points as default
      const initA = appraisalDetail.sectionA?.map(row => row.creditPointsAuthority || row.creditPointsFaculty || 0) || [];
      const initB = appraisalDetail.sectionB?.map(row => row.creditPointsAuthority || row.creditPointsFaculty || 0) || [];
      setSectionAAuthorityPoints(initA);
      setSectionBAuthorityPoints(initB);
    }
  }, [appraisalDetail]);

  // Helper function to update authority points
  const handleAuthorityPointChange = (section, index, value) => {
    const points = Math.max(0, Math.min(5, parseFloat(value) || 0));
    if (section === 'A') {
      setSectionAAuthorityPoints(prev => {
        const updated = [...prev];
        updated[index] = points;
        return updated;
      });
    } else {
      setSectionBAuthorityPoints(prev => {
        const updated = [...prev];
        updated[index] = points;
        return updated;
      });
    }
  };

  // Calculate authority totals
  const sectionAAuthorityTotal = Math.min(sectionAAuthorityPoints.reduce((sum, p) => sum + p, 0), 10);
  const sectionBAuthorityTotal = Math.min(sectionBAuthorityPoints.reduce((sum, p) => sum + p, 0), 10);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending_details: { label: 'Pending Details', class: 'status-pending' },
      submitted: { label: 'Submitted', class: 'status-submitted' },
      verified: { label: 'Verified', class: 'status-verified' },
      needs_revision: { label: 'Needs Revision', class: 'status-revision' },
      draft: { label: 'Draft', class: 'status-draft' },
      under_review: { label: 'Under Review', class: 'status-review' },
      approved: { label: 'Approved', class: 'status-verified' },
      rejected: { label: 'Rejected', class: 'status-rejected' }
    };
    const config = statusConfig[status] || { label: status, class: '' };
    return <span className={`hod-status-badge ${config.class}`}>{config.label}</span>;
  };

  // Loading screen
  if (loading && !stats.totalFaculty && faculty.length === 0) {
    return (
      <div className="hod-loading-screen">
        <div className="hod-loader">
          <div className="loader-ring"></div>
          <div className="loader-ring"></div>
          <div className="loader-ring"></div>
          <div className="loader-logo">
            <img src="/logo.png" alt="Loading..." />
          </div>
        </div>
        <p className="loader-text">Loading HOD Portal...</p>
      </div>
    );
  }

  return (
    <HODLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      user={user}
      userProfile={userProfile}
      departmentName={departmentName}
      pendingAppraisals={stats.pendingAppraisals}
      logo="/logo.png"
    >
      <div className="hod-container">
        {/* Messages */}
        {error && (
          <div className="hod-message error">
            ⚠️ {error}
            <button onClick={() => setError('')}>×</button>
          </div>
        )}
        {success && (
          <div className="hod-message success">
            ✅ {success}
            <button onClick={() => setSuccess('')}>×</button>
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="hod-dashboard fade-in">
            {/* Hero Section */}
            <div className="hod-hero">
              <div className="hero-content">
                <div className="hero-text">
                  <span className="hero-date">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                  <h1 className="hero-title">
                    Welcome back, <span className="hero-highlight">{formatDisplayName(userProfile, user?.username || 'HOD')}</span>! 👋
                  </h1>
                  <p className="hero-subtitle">Here's your department overview for today.</p>
                </div>
                <div className="hero-stats">
                  <div className="hero-stat-item">
                    <div className="hero-stat-value">{stats.totalFaculty}</div>
                    <div className="hero-stat-label">Faculty</div>
                  </div>
                  <div className="hero-stat-divider"></div>
                  <div className="hero-stat-item">
                    <div className="hero-stat-value hero-stat-warning">{stats.pendingAppraisals}</div>
                    <div className="hero-stat-label">Appraisals</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="hod-stats-grid">
              <div className="hod-stat-card stat-purple" onClick={() => setActiveTab('faculty')}>
                <div className="stat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </div>
                <div className="stat-info">
                  <p className="stat-label">Total Faculty</p>
                  <h2 className="stat-value">{stats.totalFaculty}</h2>
                  <span className="stat-link">View all →</span>
                </div>
              </div>

              <div className="hod-stat-card stat-green">
                <div className="stat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                </div>
                <div className="stat-info">
                  <p className="stat-label">Verified Profiles</p>
                  <h2 className="stat-value">{stats.verifiedProfiles}</h2>
                  <span className="stat-trend positive">Ready for review</span>
                </div>
              </div>

              <div className="hod-stat-card stat-orange" onClick={() => setActiveTab('appraisals')}>
                <div className="stat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
                <div className="stat-info">
                  <p className="stat-label">Pending Appraisals</p>
                  <h2 className="stat-value">{stats.pendingAppraisals}</h2>
                  <span className="stat-link">Review now →</span>
                </div>
              </div>

              <div className="hod-stat-card stat-blue">
                <div className="stat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </div>
                <div className="stat-info">
                  <p className="stat-label">Pending Submissions</p>
                  <h2 className="stat-value">{stats.pendingProfiles}</h2>
                  <span className="stat-trend">Awaiting completion</span>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="hod-activity-grid">
              {/* Recent Appraisals */}
              <div className="hod-activity-card">
                <div className="activity-header">
                  <h3>Recent Appraisal Submissions</h3>
                  <button className="view-all-btn" onClick={() => setActiveTab('appraisals')}>View All</button>
                </div>
                <div className="activity-list">
                  {recentAppraisals.length === 0 ? (
                    <div className="empty-state">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                      <p>No pending appraisals</p>
                    </div>
                  ) : (
                    recentAppraisals.map((appraisal, idx) => (
                      <div key={appraisal._id || idx} className="activity-item" onClick={() => fetchAppraisalDetail(appraisal._id)}>
                        <div className="activity-avatar">
                          {appraisal.employeeId?.personalInfo?.fullName?.charAt(0) || appraisal.userId?.username?.charAt(0) || '?'}
                        </div>
                        <div className="activity-info">
                          <p className="activity-name">{appraisal.employeeId?.personalInfo?.fullName || appraisal.userId?.username || 'Unknown'}</p>
                          <p className="activity-meta">{appraisal.academicYear} • Submitted {formatDate(appraisal.submittedAt)}</p>
                        </div>
                        <svg className="activity-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Recent Profile Submissions */}
              <div className="hod-activity-card">
                <div className="activity-header">
                  <h3>Recent Profile Submissions</h3>
                  <button className="view-all-btn" onClick={() => setActiveTab('faculty')}>View All</button>
                </div>
                <div className="activity-list">
                  {recentSubmissions.length === 0 ? (
                    <div className="empty-state">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      <p>No pending submissions</p>
                    </div>
                  ) : (
                    recentSubmissions.map((submission, idx) => (
                      <div key={submission._id || idx} className="activity-item" onClick={() => fetchFacultyDetail(submission.userId?._id)}>
                        <div className="activity-avatar">
                          {submission.personalInfo?.fullName?.charAt(0) || submission.userId?.username?.charAt(0) || '?'}
                        </div>
                        <div className="activity-info">
                          <p className="activity-name">{submission.personalInfo?.fullName || submission.userId?.username || 'Unknown'}</p>
                          <p className="activity-meta">Profile submitted for verification</p>
                        </div>
                        <svg className="activity-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Faculty Tab */}
        {activeTab === 'faculty' && (
          <div className="hod-faculty fade-in">
            {/* Search and Filter */}
            <div className="hod-toolbar">
              <div className="hod-search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  placeholder="Search faculty..."
                  value={facultySearch}
                  onChange={(e) => setFacultySearch(e.target.value)}
                />
              </div>
              
              <select
                className="hod-filter"
                value={employeeTypeFilter}
                onChange={(e) => setEmployeeTypeFilter(e.target.value)}
              >
                <option value="">All Types</option>
                <option value="Teaching">Teaching</option>
                <option value="Non Teaching">Non Teaching</option>
                <option value="Technical">Technical</option>
              </select>

              <select
                className="hod-filter"
                value={designationFilter}
                onChange={(e) => setDesignationFilter(e.target.value)}
              >
                <option value="">All Designations</option>
                {analytics?.designationDistribution && Object.keys(analytics.designationDistribution).map(desig => (
                  <option key={desig} value={desig}>{desig}</option>
                ))}
              </select>

              <select
                className="hod-filter"
                value={facultyFilter}
                onChange={(e) => setFacultyFilter(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="verified">Verified</option>
                <option value="submitted">Submitted</option>
                <option value="pending_details">Pending Details</option>
                <option value="needs_revision">Needs Revision</option>
              </select>
            </div>

            {/* Faculty Table */}
            <div className="hod-table-container">
              <table className="hod-table">
                <thead>
                  <tr>
                    <th>Faculty</th>
                    <th>Employee ID</th>
                    <th>Designation</th>
                    <th>Joining Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {faculty.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="empty-cell">
                        <div className="empty-state">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                          </svg>
                          <p>No faculty found</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    faculty.map((member) => (
                      <tr key={member._id}>
                        <td>
                          <div className="faculty-cell">
                            <div className="faculty-avatar">
                              {member.profile?.fullName?.charAt(0) || member.username?.charAt(0) || '?'}
                            </div>
                            <div>
                              <p className="faculty-name">{member.profile?.fullName || member.username}</p>
                              <p className="faculty-email">{member.username}</p>
                            </div>
                          </div>
                        </td>
                        <td>{member.profile?.empId || '-'}</td>
                        <td>{member.profile?.designation || '-'}</td>
                        <td>{formatDate(member.profile?.doj)}</td>
                        <td>{getStatusBadge(member.profile?.verificationStatus?.status)}</td>
                        <td>
                          <button className="hod-action-btn" onClick={() => fetchFacultyDetail(member._id)}>
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Faculty Detail */}
        {activeTab === 'facultyDetail' && facultyDetail && (
          <div className="hod-detail fade-in">
            <button className="back-btn" onClick={() => { setActiveTab('faculty'); setSelectedFaculty(null); setFacultyDetail(null); }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              Back to Faculty
            </button>

            <div className="detail-header">
              <div className="detail-avatar">
                {facultyDetail.profile?.personalInfo?.profilePicture ? (
                  <img 
                    src={(() => {
                      const pic = facultyDetail.profile.personalInfo.profilePicture;
                      if (pic.startsWith('http')) return pic;
                      const baseUrl = BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL;
                      const path = pic.startsWith('/') ? pic : `/${pic}`;
                      return `${baseUrl}${path}`;
                    })()} 
                    alt="Profile"
                    onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                  />
                ) : (
                  <span>{facultyDetail.profile?.personalInfo?.fullName?.charAt(0) || facultyDetail.user?.username?.charAt(0) || '?'}</span>
                )}
              </div>
              <div className="detail-info">
                <h2>{facultyDetail.profile?.personalInfo?.fullName || facultyDetail.user?.username || 'Faculty'}</h2>
                <p>{facultyDetail.profile?.professionalInfo?.designation || 'Designation not set'}</p>
                {getStatusBadge(facultyDetail.profile?.verificationStatus?.status)}
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-section">
                <h3>Personal Information</h3>
                <div className="detail-row"><span>Employee ID</span><span>{facultyDetail.profile?.basicInfo?.empId || '-'}</span></div>
                <div className="detail-row"><span>Date of Birth</span><span>{formatDate(facultyDetail.profile?.personalInfo?.dateOfBirth)}</span></div>
                <div className="detail-row"><span>Gender</span><span>{facultyDetail.profile?.personalInfo?.gender || '-'}</span></div>
                <div className="detail-row"><span>Email</span><span>{facultyDetail.profile?.contactInfo?.personalEmail || '-'}</span></div>
                <div className="detail-row"><span>Mobile</span><span>{facultyDetail.profile?.contactInfo?.mobile || '-'}</span></div>
              </div>

              <div className="detail-section">
                <h3>Professional Information</h3>
                <div className="detail-row"><span>Joining Date</span><span>{formatDate(facultyDetail.profile?.professionalInfo?.doj)}</span></div>
                <div className="detail-row"><span>Department</span><span>{facultyDetail.profile?.professionalInfo?.departmentName || '-'}</span></div>
                <div className="detail-row"><span>Employment Type</span><span>{facultyDetail.profile?.professionalInfo?.employmentType || '-'}</span></div>
                <div className="detail-row"><span>Qualification</span><span>{facultyDetail.profile?.certifications?.highestQualification || '-'}</span></div>
              </div>
            </div>
          </div>
        )}

        {/* Appraisals Tab */}
        {activeTab === 'appraisals' && (
          <div className="hod-appraisals fade-in">
            <div className="hod-toolbar">
              <h2 className="toolbar-title">Appraisal Review Queue</h2>
              
              <select
                className="hod-filter"
                value={employeeTypeFilter}
                onChange={(e) => setEmployeeTypeFilter(e.target.value)}
              >
                <option value="">All Types</option>
                <option value="Teaching">Teaching</option>
                <option value="Non Teaching">Non Teaching</option>
                <option value="Technical">Technical</option>
              </select>

              <select
                className="hod-filter"
                value={designationFilter}
                onChange={(e) => setDesignationFilter(e.target.value)}
              >
                <option value="">All Designations</option>
                {analytics?.designationDistribution && Object.keys(analytics.designationDistribution).map(desig => (
                  <option key={desig} value={desig}>{desig}</option>
                ))}
              </select>

              <select
                className="hod-filter"
                value={appraisalFilter}
                onChange={(e) => setAppraisalFilter(e.target.value)}
              >
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="draft">Activated (Draft)</option>
                <option value="all">All</option>
              </select>
            </div>

            <div className="hod-table-container">
              <table className="hod-table">
                <thead>
                  <tr>
                    <th>Faculty</th>
                    <th>Academic Year</th>
                    <th>Submitted On</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {appraisals.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="empty-cell">
                        <div className="empty-state">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                          </svg>
                          <p>No appraisals found</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    appraisals.map((appraisal) => (
                      <tr key={appraisal._id}>
                        <td>
                          <div className="faculty-cell">
                            <div className="faculty-avatar">
                              {appraisal.employeeId?.personalInfo?.fullName?.charAt(0) || appraisal.userId?.username?.charAt(0) || '?'}
                            </div>
                            <div>
                              <p className="faculty-name">{appraisal.employeeId?.personalInfo?.fullName || appraisal.userId?.username}</p>
                              <p className="faculty-email">{appraisal.employeeId?.basicInfo?.empId || '-'}</p>
                            </div>
                          </div>
                        </td>
                        <td>{appraisal.academicYear}</td>
                        <td>{formatDate(appraisal.submittedAt)}</td>
                        <td>{getStatusBadge(appraisal.status)}</td>
                        <td>
                          <button className="hod-action-btn primary" onClick={() => fetchAppraisalDetail(appraisal._id)}>
                            Review
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Appraisal Detail */}
        {activeTab === 'appraisalDetail' && appraisalDetail && (
          <div className="hod-detail fade-in">
            <button className="back-btn" onClick={() => { setActiveTab('appraisals'); setSelectedAppraisal(null); setAppraisalDetail(null); setReviewComments(''); }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              Back to Appraisals
            </button>

            <div className="detail-header">
              <div className="detail-avatar">
                <span>{appraisalDetail.employeeId?.personalInfo?.fullName?.charAt(0) || appraisalDetail.userId?.username?.charAt(0) || '?'}</span>
              </div>
              <div className="detail-info">
                <h2>{appraisalDetail.employeeId?.personalInfo?.fullName || appraisalDetail.userId?.username || 'Faculty'}</h2>
                <p>Academic Year: {appraisalDetail.academicYear}</p>
                {getStatusBadge(appraisalDetail.status)}
              </div>
            </div>

            {/* Section A */}
            <div className="appraisal-section">
              <h3>Section A - Institute Level Responsibilities</h3>
              <div className="appraisal-table-container">
                <table className="appraisal-table">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th>Semester</th>
                      <th>Activity</th>
                      <th>Criteria</th>
                      <th>Faculty Points</th>
                      <th>HOD Points</th>
                      <th>Document</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(!appraisalDetail.sectionA || appraisalDetail.sectionA.length === 0) ? (
                      <tr><td colSpan="7" className="empty-cell">No entries</td></tr>
                    ) : (
                      appraisalDetail.sectionA.map((entry, idx) => (
                        <tr key={idx}>
                          <td>{entry.year || '-'}</td>
                          <td>{entry.semester || '-'}</td>
                          <td>{entry.activity || '-'}</td>
                          <td>{entry.criteria || '-'}</td>
                          <td className="points-cell">{entry.creditPointsFaculty || 0}</td>
                          <td>
                            {appraisalDetail.status === 'submitted' ? (
                              <input
                                type="number"
                                min="0"
                                max="5"
                                step="0.5"
                                value={sectionAAuthorityPoints[idx] ?? 0}
                                onChange={(e) => handleAuthorityPointChange('A', idx, e.target.value)}
                                className="authority-points-input"
                              />
                            ) : (
                              <span className="authority-points-display">{entry.creditPointsAuthority || 0}</span>
                            )}
                          </td>
                          <td>
                            {entry.supportingDoc ? (
                              <a href={entry.supportingDoc} target="_blank" rel="noopener noreferrer" className="doc-link">View</a>
                            ) : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="section-totals">
                <p className="section-total">Faculty Total: {appraisalDetail.sectionAAverageWeightage || 0} / 10</p>
                <p className="section-total hod">HOD Total: {sectionAAuthorityTotal.toFixed(1)} / 10</p>
              </div>
            </div>

            {/* Section B */}
            <div className="appraisal-section">
              <h3>Section B - Department Level Responsibilities</h3>
              <div className="appraisal-table-container">
                <table className="appraisal-table">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th>Semester</th>
                      <th>Activity</th>
                      <th>Criteria</th>
                      <th>Faculty Points</th>
                      <th>HOD Points</th>
                      <th>Document</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(!appraisalDetail.sectionB || appraisalDetail.sectionB.length === 0) ? (
                      <tr><td colSpan="7" className="empty-cell">No entries</td></tr>
                    ) : (
                      appraisalDetail.sectionB.map((entry, idx) => (
                        <tr key={idx}>
                          <td>{entry.year || '-'}</td>
                          <td>{entry.semester || '-'}</td>
                          <td>{entry.activity || '-'}</td>
                          <td>{entry.criteria || '-'}</td>
                          <td className="points-cell">{entry.creditPointsFaculty || 0}</td>
                          <td>
                            {appraisalDetail.status === 'submitted' ? (
                              <input
                                type="number"
                                min="0"
                                max="5"
                                step="0.5"
                                value={sectionBAuthorityPoints[idx] ?? 0}
                                onChange={(e) => handleAuthorityPointChange('B', idx, e.target.value)}
                                className="authority-points-input"
                              />
                            ) : (
                              <span className="authority-points-display">{entry.creditPointsAuthority || 0}</span>
                            )}
                          </td>
                          <td>
                            {entry.supportingDoc ? (
                              <a href={entry.supportingDoc} target="_blank" rel="noopener noreferrer" className="doc-link">View</a>
                            ) : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="section-totals">
                <p className="section-total">Faculty Total: {appraisalDetail.sectionBAverageWeightage || 0} / 10</p>
                <p className="section-total hod">HOD Total: {sectionBAuthorityTotal.toFixed(1)} / 10</p>
              </div>
            </div>

            {/* Review Form */}
            {appraisalDetail.status === 'submitted' && (
              <div className="review-form">
                <h3>Submit Review</h3>
                <textarea
                  placeholder="Enter your review comments (optional)..."
                  value={reviewComments}
                  onChange={(e) => setReviewComments(e.target.value)}
                  rows={4}
                />
                <div className="review-actions">
                  <button className="review-btn reject" onClick={() => handleReviewAppraisal('reject')}>
                    Reject
                  </button>
                  <button className="review-btn revision" onClick={() => handleReviewAppraisal('request_revision')}>
                    Request Revision
                  </button>
                  <button className="review-btn approve" onClick={() => handleReviewAppraisal('approve')}>
                    Approve
                  </button>
                </div>
              </div>
            )}

            {/* Previous Review */}
            {appraisalDetail.reviewComments && (
              <div className="previous-review">
                <h4>Previous Review Comments</h4>
                <p>{appraisalDetail.reviewComments}</p>
                <p className="review-meta">Reviewed by: {appraisalDetail.reviewedBy?.username || 'Unknown'} on {formatDate(appraisalDetail.reviewedAt)}</p>
              </div>
            )}
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="hod-analytics fade-in">
            <h2 className="analytics-title">Department Analytics</h2>

            {analytics ? (
              <>
                {/* Summary Cards */}
                <div className="analytics-summary">
                  <div className="analytics-card">
                    <h4>Total Faculty</h4>
                    <p className="analytics-value">{analytics.totalFaculty}</p>
                  </div>
                  <div className="analytics-card">
                    <h4>Publications</h4>
                    <p className="analytics-value">{analytics.researchMetrics?.publications || 0}</p>
                  </div>
                  <div className="analytics-card">
                    <h4>Patents</h4>
                    <p className="analytics-value">{analytics.researchMetrics?.patents || 0}</p>
                  </div>
                  <div className="analytics-card">
                    <h4>Grants</h4>
                    <p className="analytics-value">{analytics.researchMetrics?.grants || 0}</p>
                  </div>
                </div>

                {/* Designation Distribution */}
                <div className="analytics-section">
                  <h3>Designation Distribution</h3>
                  <div className="distribution-chart">
                    {Object.entries(analytics.designationDistribution || {}).map(([designation, count]) => (
                      <div key={designation} className="chart-bar-row">
                        <span className="chart-label">{designation}</span>
                        <div className="chart-bar-container">
                          <div
                            className="chart-bar"
                            style={{ width: `${(count / analytics.totalFaculty) * 100}%` }}
                          />
                        </div>
                        <span className="chart-value">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Experience Distribution */}
                <div className="analytics-section">
                  <h3>Experience Distribution</h3>
                  <div className="distribution-chart">
                    {Object.entries(analytics.experienceDistribution || {}).map(([range, count]) => (
                      <div key={range} className="chart-bar-row">
                        <span className="chart-label">{range}</span>
                        <div className="chart-bar-container">
                          <div
                            className="chart-bar experience"
                            style={{ width: `${(count / analytics.totalFaculty) * 100}%` }}
                          />
                        </div>
                        <span className="chart-value">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Appraisal Stats */}
                <div className="analytics-section">
                  <h3>Appraisal Statistics</h3>
                  <div className="appraisal-stats-grid">
                    <div className="appraisal-stat">
                      <span className="stat-number">{analytics.appraisalStats?.draft || 0}</span>
                      <span className="stat-label">Draft</span>
                    </div>
                    <div className="appraisal-stat">
                      <span className="stat-number submitted">{analytics.appraisalStats?.submitted || 0}</span>
                      <span className="stat-label">Submitted</span>
                    </div>
                    <div className="appraisal-stat">
                      <span className="stat-number review">{analytics.appraisalStats?.underReview || 0}</span>
                      <span className="stat-label">Under Review</span>
                    </div>
                    <div className="appraisal-stat">
                      <span className="stat-number approved">{analytics.appraisalStats?.approved || 0}</span>
                      <span className="stat-label">Approved</span>
                    </div>
                    <div className="appraisal-stat">
                      <span className="stat-number rejected">{analytics.appraisalStats?.rejected || 0}</span>
                      <span className="stat-label">Rejected</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
                <p>Loading analytics...</p>
              </div>
            )}
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="hod-profile fade-in">
            <div className="profile-header-card">
              <div className="profile-avatar-large">
                {(userProfile?.basicInfo?.profilePicture || userProfile?.personalInfo?.profilePicture) ? (
                  <img 
                    src={userProfile?.basicInfo?.profilePicture || userProfile?.personalInfo?.profilePicture} 
                    alt="Profile" 
                  />
                ) : (
                  <span>{user?.username?.charAt(0)?.toUpperCase() || 'H'}</span>
                )}
              </div>
              <div className="profile-header-info">
                <h2>{formatDisplayName(userProfile, user?.username || 'HOD')}</h2>
                <p className="profile-designation">{userProfile?.professionalInfo?.designation || 'Head of Department'}</p>
                <p className="profile-dept">{departmentName || 'Department'}</p>
                <div className="profile-status-badge">
                  {getStatusBadge(userProfile?.verificationStatus?.status || 'pending_details')}
                </div>
              </div>
              <button 
                className="edit-profile-btn"
                onClick={() => navigate('/employee-profile')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                </svg>
                Edit Full Profile
              </button>
            </div>

            <div className="profile-sections-grid">
              {/* Personal Info */}
              <div className="profile-section-card">
                <h3>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  Personal Information
                </h3>
                <div className="profile-info-grid">
                  <div className="info-item">
                    <span className="info-label">Employee ID</span>
                    <span className="info-value">{userProfile?.basicInfo?.empId || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Date of Birth</span>
                    <span className="info-value">{formatDate(userProfile?.basicInfo?.dateOfBirth)}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Gender</span>
                    <span className="info-value">{userProfile?.basicInfo?.gender || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Blood Group</span>
                    <span className="info-value">{userProfile?.identityInfo?.bloodGroup || '-'}</span>
                  </div>
                </div>
              </div>

              {/* Contact Info */}
              <div className="profile-section-card">
                <h3>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  Contact Information
                </h3>
                <div className="profile-info-grid">
                  <div className="info-item">
                    <span className="info-label">Mobile</span>
                    <span className="info-value">{userProfile?.contactInfo?.mobile || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Personal Email</span>
                    <span className="info-value">{userProfile?.contactInfo?.personalEmail || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Official Email</span>
                    <span className="info-value">{userProfile?.contactInfo?.officialEmail || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Emergency Contact</span>
                    <span className="info-value">{userProfile?.contactInfo?.emergencyContact || '-'}</span>
                  </div>
                </div>
              </div>

              {/* Professional Info */}
              <div className="profile-section-card">
                <h3>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  </svg>
                  Professional Information
                </h3>
                <div className="profile-info-grid">
                  <div className="info-item">
                    <span className="info-label">Date of Joining</span>
                    <span className="info-value">{formatDate(userProfile?.professionalInfo?.doj)}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Designation</span>
                    <span className="info-value">{userProfile?.professionalInfo?.designation || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Department</span>
                    <span className="info-value">{userProfile?.professionalInfo?.departmentName || departmentName || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Experience</span>
                    <span className="info-value">{userProfile?.professionalInfo?.yearsOfExperience || '-'} years</span>
                  </div>
                </div>
              </div>

              {/* Qualifications */}
              <div className="profile-section-card">
                <h3>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                  Qualifications
                </h3>
                <div className="profile-info-grid">
                  <div className="info-item">
                    <span className="info-label">Highest Qualification</span>
                    <span className="info-value">{userProfile?.certifications?.highestQualification || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">NET/SET/SLET</span>
                    <span className="info-value">{userProfile?.certifications?.netSetSlet || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">GATE</span>
                    <span className="info-value">{userProfile?.certifications?.gate || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">NPTEL Courses</span>
                    <span className="info-value">{userProfile?.certifications?.nptelCount || '0'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="profile-action-bar">
              <button className="secondary-btn" onClick={() => setActiveTab('dashboard')}>
                ← Back to Dashboard
              </button>
              <button className="primary-btn" onClick={() => navigate('/employee-profile')}>
                Edit Full Profile →
              </button>
            </div>
          </div>
        )}
      </div>
    </HODLayout>
  );
};

export default HODHome;
