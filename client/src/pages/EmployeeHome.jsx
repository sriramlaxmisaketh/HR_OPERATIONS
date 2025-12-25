import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileAPI } from '../services/api';
import './EmployeeHome.css';

const EmployeeHome = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [profile, setProfile] = useState(null);
    const [comments, setComments] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [userAccountInfo, setUserAccountInfo] = useState(null);

    // Get current user
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    useEffect(() => {
        if (user.role !== 'Employee') {
            navigate('/login');
            return;
        }
        fetchProfile();
        fetchComments();
    }, []);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const res = await profileAPI.getMe();
            setProfile(res.data);

            // Store user account info
            if (res.data.userId) {
                setUserAccountInfo({
                    institute: res.data.userId.institute,
                    branch: res.data.userId.branch,
                    role: res.data.userId.role
                });
            }
        } catch (err) {
            console.error('Error fetching profile:', err);
            setError('Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const fetchComments = async () => {
        try {
            const [commentsRes, unreadRes] = await Promise.all([
                profileAPI.getComments(),
                profileAPI.getUnreadCount()
            ]);
            setComments(commentsRes.data);
            setUnreadCount(unreadRes.data.unreadCount);
        } catch (err) {
            console.error('Error fetching comments:', err);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
    };

    const getStatusInfo = () => {
        const status = profile?.verificationStatus?.status;
        const statusConfig = {
            pending_details: { label: 'Pending Details', class: 'status-pending', message: 'Please fill in your details and submit for verification.', icon: '📝' },
            submitted: { label: 'Submitted', class: 'status-submitted', message: 'Your profile is under review by HR.', icon: '⏳' },
            verified: { label: 'Verified', class: 'status-verified', message: 'Your profile has been verified.', icon: '✅' },
            needs_revision: { label: 'Needs Revision', class: 'status-revision', message: 'HR has requested changes. Please review the comments.', icon: '⚠️' }
        };
        return statusConfig[status] || statusConfig.pending_details;
    };

    // Calculate profile completion percentage
    const getProfileCompletion = () => {
        if (!profile) return 0;
        let filled = 0;
        let total = 5;

        // Basic info
        if (profile.basicInfo?.name && profile.basicInfo?.surname && profile.basicInfo?.dateOfBirth) filled++;
        // Contact info
        if (profile.contactInfo?.mobile && profile.contactInfo?.personalEmail) filled++;
        // Professional info
        if (profile.professionalInfo?.departmentName && profile.professionalInfo?.designation) filled++;
        // Bank info
        if (profile.bankInfo?.bankName && profile.bankInfo?.accountNo) filled++;
        // Education
        if (profile.educationMatriculation?.schoolName || profile.educationIntermediate?.collegeName) filled++;

        return Math.round((filled / total) * 100);
    };

    // Get uploaded documents count
    const getDocumentsCount = () => {
        let count = 0;
        if (profile?.documents?.aadhar) count++;
        if (profile?.documents?.pan) count++;
        if (profile?.documents?.voterId) count++;
        if (profile?.documents?.passport) count++;
        if (profile?.certificates?.matriculation) count++;
        if (profile?.certificates?.intermediate) count++;
        return count;
    };

    const statusInfo = getStatusInfo();

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loader">
                    <div className="loader-spinner"></div>
                    <p>Loading your dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="employee-home">
            {/* Top Navigation */}
            <nav className="employee-nav-top">
                <div className="nav-brand">
                    <img src="/logo.png" alt="Logo" className="nav-logo" />
                    <div className="brand-text">
                        <h1>Employee Portal</h1>
                        <p>Dashboard</p>
                    </div>
                </div>

                <div className="nav-pills-container">
                    <button className="nav-pill active">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
                        </svg>
                        <span>Dashboard</span>
                    </button>
                    <button className="nav-pill" onClick={() => navigate('/employee-profile')}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                        </svg>
                        <span>My Profile</span>
                    </button>
                    <button className="nav-pill" disabled>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                        </svg>
                        <span>Documents</span>
                    </button>
                </div>

                <div className="nav-user">
                    <button className="profile-pill-btn" onClick={() => navigate('/employee-profile')}>
                        <div className="profile-avatar">
                            {profile?.basicInfo?.profilePicture
                                ? <img src={profile.basicInfo.profilePicture} alt="Profile" className="avatar-img" />
                                : (profile?.basicInfo?.name?.charAt(0) || user.username?.charAt(0) || 'U').toUpperCase()}
                        </div>
                        <span className="profile-name">{user.username}</span>
                    </button>
                    <button onClick={handleLogout} className="logout-pill-btn" title="Logout">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                    </button>
                </div>
            </nav>

            {/* Mobile Bottom Navigation */}
            <div className="mobile-bottom-nav">
                <button className="mobile-nav-item active">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                    Dashboard
                </button>
                <button className="mobile-nav-item" onClick={() => navigate('/employee-profile')}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                    </svg>
                    Profile
                </button>
                <button className="mobile-nav-item" disabled>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                    </svg>
                    Documents
                </button>
            </div>

            {/* Status Banner */}
            <div className={`status-banner ${statusInfo.class}`}>
                <span className="status-icon">{statusInfo.icon}</span>
                <div className="status-content">
                    <strong>{statusInfo.label}</strong>
                    <p>{statusInfo.message}</p>
                </div>
                {(statusInfo.class === 'status-pending' || statusInfo.class === 'status-revision') && (
                    <button className="status-action-btn" onClick={() => navigate('/employee-profile')}>
                        Complete Profile →
                    </button>
                )}
            </div>

            {/* Messages */}
            {error && <div className="message error-message">⚠️ {error}</div>}

            {/* Dashboard Overview */}
            <section className="dashboard-overview">
                {/* Header with greeting */}
                <div className="overview-header">
                    <h2>
                        👋 Welcome back, {profile?.basicInfo?.name || user.username}!
                        <span className="greeting">Here's your profile overview</span>
                    </h2>
                    <div className="overview-date">
                        📅 {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                </div>

                {/* Quick Stats Cards */}
                <div className="stats-grid">
                    {/* Profile Status Card */}
                    <div className="stat-card profile-card">
                        <div className="stat-card-header">
                            <div className="stat-card-icon">👤</div>
                            <span className={`stat-card-badge ${profile?.verificationStatus?.status === 'verified' ? 'active' : 'pending'}`}>
                                {profile?.verificationStatus?.status === 'verified' ? 'Verified' : 'Pending'}
                            </span>
                        </div>
                        <div className="stat-card-value">{getProfileCompletion()}%</div>
                        <div className="stat-card-label">Profile Completion</div>
                        <div className="stat-card-sublabel">{getProfileCompletion() < 100 ? 'Complete your profile' : 'All sections filled'}</div>
                    </div>

                    {/* Department Card */}
                    <div className="stat-card department-card">
                        <div className="stat-card-header">
                            <div className="stat-card-icon">🏢</div>
                        </div>
                        <div className="stat-card-value truncate">{profile?.professionalInfo?.departmentName || 'Not Set'}</div>
                        <div className="stat-card-label">Department</div>
                        <div className="stat-card-sublabel">{profile?.professionalInfo?.designation || 'Role not specified'}</div>
                    </div>

                    {/* Experience Card */}
                    <div className="stat-card experience-card">
                        <div className="stat-card-header">
                            <div className="stat-card-icon">⏱️</div>
                        </div>
                        <div className="stat-card-value">
                            {profile?.professionalInfo?.yearsOfExperience
                                ? `${profile.professionalInfo.yearsOfExperience} yrs`
                                : profile?.professionalInfo?.doj
                                    ? `${Math.floor((new Date() - new Date(profile.professionalInfo.doj)) / (365.25 * 24 * 60 * 60 * 1000))} yrs`
                                    : '-'}
                        </div>
                        <div className="stat-card-label">Experience</div>
                        <div className="stat-card-sublabel">
                            {profile?.professionalInfo?.doj
                                ? `Joined ${new Date(profile.professionalInfo.doj).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`
                                : 'Joining date not set'}
                        </div>
                    </div>

                    {/* Documents Card */}
                    <div className="stat-card documents-card">
                        <div className="stat-card-header">
                            <div className="stat-card-icon">📄</div>
                        </div>
                        <div className="stat-card-value">{getDocumentsCount()}/6</div>
                        <div className="stat-card-label">Documents Uploaded</div>
                        <div className="stat-card-sublabel">Core documents status</div>
                    </div>
                </div>

                {/* Quick Info Section */}
                <div className="quick-info-section">
                    {/* Profile Summary Card */}
                    <div className="profile-summary-card">
                        <div className="profile-summary-header">
                            <div className="profile-summary-avatar">
                                {profile?.basicInfo?.profilePicture
                                    ? <img src={profile.basicInfo.profilePicture} alt="Profile" />
                                    : (profile?.basicInfo?.name?.charAt(0) || user.username?.charAt(0) || 'U').toUpperCase()}
                            </div>
                            <div className="profile-summary-info">
                                <h3>{profile?.basicInfo?.salutation} {profile?.basicInfo?.name} {profile?.basicInfo?.surname}</h3>
                                <p>{profile?.professionalInfo?.workingDesignation || profile?.professionalInfo?.designation || 'Employee'}</p>
                                <span className="emp-id">🆔 {profile?.basicInfo?.empId || 'ID Pending'}</span>
                            </div>
                        </div>
                        <div className="profile-info-grid">
                            <div className="profile-info-item">
                                <span className="info-label">Email</span>
                                <span className="info-value">{profile?.contactInfo?.officialEmail || profile?.contactInfo?.personalEmail || '-'}</span>
                            </div>
                            <div className="profile-info-item">
                                <span className="info-label">Mobile</span>
                                <span className="info-value">{profile?.contactInfo?.mobile || '-'}</span>
                            </div>
                            <div className="profile-info-item">
                                <span className="info-label">Blood Group</span>
                                <span className="info-value">{profile?.basicInfo?.bloodGroup || '-'}</span>
                            </div>
                            <div className="profile-info-item">
                                <span className="info-label">Status</span>
                                <span className="info-value">{profile?.professionalInfo?.employmentStatus || 'Active'}</span>
                            </div>
                            <div className="profile-info-item">
                                <span className="info-label">Qualification</span>
                                <span className="info-value">{profile?.certifications?.highestQualification || '-'}</span>
                            </div>
                            <div className="profile-info-item">
                                <span className="info-label">Institute</span>
                                <span className="info-value">{userAccountInfo?.institute?.name || '-'}</span>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions Card */}
                    <div className="quick-actions-card">
                        <h4>⚡ Quick Actions</h4>
                        <button className="quick-action-btn" onClick={() => navigate('/employee-profile')}>
                            <span className="action-icon">👤</span>
                            <span className="action-text">
                                <span className="action-title">Edit Personal Info</span>
                                <span className="action-desc">Update your details</span>
                            </span>
                            <span className="action-arrow">→</span>
                        </button>
                        <button className="quick-action-btn" onClick={() => navigate('/employee-profile')}>
                            <span className="action-icon">🎓</span>
                            <span className="action-text">
                                <span className="action-title">Add Education</span>
                                <span className="action-desc">Degrees & certifications</span>
                            </span>
                            <span className="action-arrow">→</span>
                        </button>
                        <button className="quick-action-btn" onClick={() => navigate('/employee-profile')}>
                            <span className="action-icon">🏦</span>
                            <span className="action-text">
                                <span className="action-title">Bank Details</span>
                                <span className="action-desc">Update payment info</span>
                            </span>
                            <span className="action-arrow">→</span>
                        </button>
                    </div>
                </div>
            </section>

            {/* HR Comments */}
            {comments.length > 0 && (
                <div className="comments-section">
                    <h3>💬 HR Comments {unreadCount > 0 && <span className="unread-badge">{unreadCount} new</span>}</h3>
                    <div className="comments-list">
                        {comments.map((comment) => (
                            <div key={comment._id} className={`comment-item ${!comment.isRead ? 'unread' : ''}`}>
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
    );
};

export default EmployeeHome;
