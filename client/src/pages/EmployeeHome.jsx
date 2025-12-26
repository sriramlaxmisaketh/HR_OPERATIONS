import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileAPI } from '../services/api';
import './EmployeeHome.css';

const EmployeeHome = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState({});
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        profileCompletion: 0,
        pendingItems: 0,
        publications: 0,
        certifications: 0
    });
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    useEffect(() => {
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        setUser(userData);
        fetchProfileData();
    }, []);

    const fetchProfileData = async () => {
        try {
            const response = await profileAPI.get();
            const profile = response.data;
            setProfileData(profile);
            calculateStats(profile);
        } catch (err) {
            console.error('Error fetching profile:', err);
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (profile) => {
        if (!profile) return;

        // Calculate profile completion
        let filledFields = 0;
        let totalFields = 0;

        const checkSection = (section) => {
            if (!section) return;
            Object.values(section).forEach(val => {
                totalFields++;
                if (val && val.toString().trim() !== '') filledFields++;
            });
        };

        checkSection(profile.basicInfo);
        checkSection(profile.contactInfo);
        checkSection(profile.identityInfo);

        const completion = totalFields > 0 ? Math.round((filledFields / totalFields) * 100) : 0;

        // Count publications and certifications
        const publications = (profile.journalArticles?.length || 0) +
            (profile.patents?.length || 0) +
            (profile.books?.length || 0);
        const certifications = profile.moocsCertifications?.length || 0;

        setStats({
            profileCompletion: Math.min(completion, 100),
            pendingItems: profile.status === 'pending' || profile.status === 'revision' ? 1 : 0,
            publications,
            certifications
        });
    };

    const handleLogout = () => {
        setShowLogoutConfirm(true);
    };

    const confirmLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const cancelLogout = () => {
        setShowLogoutConfirm(false);
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 17) return 'Good Afternoon';
        return 'Good Evening';
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'approved': return '#22c55e';
            case 'pending': return '#eab308';
            case 'revision': return '#ef4444';
            default: return '#6b7280';
        }
    };

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loader">
                    <div className="loader-spinner"></div>
                    <p>Loading dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="employee-home">
            {/* Top Navigation */}
            <nav className="home-nav">
                <div className="nav-brand">
                    <img src="/logo.png" alt="Logo" className="nav-logo" />
                    <div className="brand-text">
                        <h1>Employee Portal</h1>
                        <p>Dashboard</p>
                    </div>
                </div>

                <div className="nav-links">
                    <button className="nav-link active">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                            <polyline points="9 22 9 12 15 12 15 22" />
                        </svg>
                        Home
                    </button>
                    <button className="nav-link" onClick={() => navigate('/employee-profile')}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                        </svg>
                        My Profile
                    </button>
                </div>

                <div className="nav-user">
                    {profileData?.basicInfo?.profilePicture ? (
                        <img src={profileData.basicInfo.profilePicture} alt="Profile" className="user-avatar-img" />
                    ) : (
                        <div className="user-avatar">{user.username?.charAt(0).toUpperCase()}</div>
                    )}
                    <span className="user-name">{user.username}</span>
                    <div className="logout-container">
                        <button onClick={handleLogout} className="logout-btn" title="Logout">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                <polyline points="16 17 21 12 16 7" />
                                <line x1="21" y1="12" x2="9" y2="12" />
                            </svg>
                        </button>
                        {showLogoutConfirm && (
                            <div className="logout-popover">
                                <div className="logout-popover-content">
                                    <p>Are you sure you want to logout?</p>
                                    <div className="logout-popover-actions">
                                        <button className="logout-cancel-btn" onClick={cancelLogout}>Cancel</button>
                                        <button className="logout-confirm-btn" onClick={confirmLogout}>Logout</button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="home-content">
                {/* Welcome Section */}
                <section className="welcome-section">
                    <div className="welcome-text">
                        <div className="greeting-row">
                            {profileData?.basicInfo?.profilePicture ? (
                                <img src={profileData.basicInfo.profilePicture} alt="Profile" className="greeting-profile-img" />
                            ) : (
                                <div className="greeting-avatar">{(profileData?.basicInfo?.name || user.username)?.charAt(0).toUpperCase()}</div>
                            )}
                            <h1>{getGreeting()}, {profileData?.basicInfo?.name || user.username}! 👋</h1>
                        </div>
                        <p>Welcome to your employee dashboard. Here's an overview of your profile.</p>
                    </div>
                    <div className="welcome-illustration">
                        {profileData?.basicInfo?.profilePicture ? (
                            <img src={profileData.basicInfo.profilePicture} alt="Profile" className="welcome-profile-img" />
                        ) : (
                            <div className="illustration-circle">
                                <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                    <circle cx="12" cy="7" r="4" />
                                </svg>
                            </div>
                        )}
                    </div>
                </section>

                {/* Stats Cards */}
                <section className="stats-section">
                    <div className="stat-card profile-completion">
                        <div className="stat-icon">📊</div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.profileCompletion}%</span>
                            <span className="stat-label">Profile Complete</span>
                        </div>
                        <div className="stat-progress">
                            <div className="progress-bar" style={{ width: `${stats.profileCompletion}%` }}></div>
                        </div>
                    </div>

                    <div className="stat-card publications">
                        <div className="stat-icon">📚</div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.publications}</span>
                            <span className="stat-label">Publications</span>
                        </div>
                    </div>

                    <div className="stat-card certifications">
                        <div className="stat-icon">🏆</div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.certifications}</span>
                            <span className="stat-label">Certifications</span>
                        </div>
                    </div>

                    <div className="stat-card status">
                        <div className="stat-icon">📋</div>
                        <div className="stat-info">
                            <span className="stat-value" style={{ color: getStatusColor(profileData?.status) }}>
                                {profileData?.status?.charAt(0).toUpperCase() + profileData?.status?.slice(1) || 'Draft'}
                            </span>
                            <span className="stat-label">Profile Status</span>
                        </div>
                    </div>
                </section>

                {/* Quick Actions */}
                <section className="quick-actions">
                    <h2>Quick Actions</h2>
                    <div className="actions-grid">
                        <button className="action-card" onClick={() => navigate('/employee-profile')}>
                            <div className="action-icon">✏️</div>
                            <div className="action-text">
                                <h3>Edit Profile</h3>
                                <p>Update your personal and professional information</p>
                            </div>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="9 18 15 12 9 6" />
                            </svg>
                        </button>

                        <button className="action-card" onClick={() => navigate('/employee-profile')}>
                            <div className="action-icon">📄</div>
                            <div className="action-text">
                                <h3>Add Publications</h3>
                                <p>Add journal articles, patents, or books</p>
                            </div>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="9 18 15 12 9 6" />
                            </svg>
                        </button>

                        <button className="action-card" onClick={() => navigate('/employee-profile')}>
                            <div className="action-icon">🎓</div>
                            <div className="action-text">
                                <h3>Upload Certificates</h3>
                                <p>Add your qualifications and certifications</p>
                            </div>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="9 18 15 12 9 6" />
                            </svg>
                        </button>

                        <button className="action-card" onClick={() => navigate('/employee-profile')}>
                            <div className="action-icon">💼</div>
                            <div className="action-text">
                                <h3>Work Experience</h3>
                                <p>Update your professional experience</p>
                            </div>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="9 18 15 12 9 6" />
                            </svg>
                        </button>
                    </div>
                </section>

                {/* Profile Summary */}
                <section className="profile-summary">
                    <h2>Profile Summary</h2>
                    <div className="summary-grid">
                        <div className="summary-card">
                            <h3>Personal Info</h3>
                            <div className="summary-item">
                                <span className="label">Name:</span>
                                <span className="value">{profileData?.basicInfo?.name || '-'} {profileData?.basicInfo?.surname || ''}</span>
                            </div>
                            <div className="summary-item">
                                <span className="label">Employee ID:</span>
                                <span className="value">{profileData?.basicInfo?.empId || '-'}</span>
                            </div>
                            <div className="summary-item">
                                <span className="label">Date of Birth:</span>
                                <span className="value">{profileData?.basicInfo?.dateOfBirth ? new Date(profileData.basicInfo.dateOfBirth).toLocaleDateString() : '-'}</span>
                            </div>
                        </div>

                        <div className="summary-card">
                            <h3>Professional Info</h3>
                            <div className="summary-item">
                                <span className="label">Department:</span>
                                <span className="value">{profileData?.professionalInfo?.departmentName || '-'}</span>
                            </div>
                            <div className="summary-item">
                                <span className="label">Designation:</span>
                                <span className="value">{profileData?.professionalInfo?.designation || '-'}</span>
                            </div>
                            <div className="summary-item">
                                <span className="label">Date of Joining:</span>
                                <span className="value">{profileData?.professionalInfo?.doj ? new Date(profileData.professionalInfo.doj).toLocaleDateString() : '-'}</span>
                            </div>
                        </div>

                        <div className="summary-card">
                            <h3>Contact Info</h3>
                            <div className="summary-item">
                                <span className="label">Email:</span>
                                <span className="value">{profileData?.contactInfo?.officialEmail || profileData?.contactInfo?.personalEmail || '-'}</span>
                            </div>
                            <div className="summary-item">
                                <span className="label">Phone:</span>
                                <span className="value">{profileData?.contactInfo?.mobile || '-'}</span>
                            </div>
                            <div className="summary-item">
                                <span className="label">Emergency Contact:</span>
                                <span className="value">{profileData?.contactInfo?.emergencyContact || '-'}</span>
                            </div>
                        </div>

                        <div className="summary-card">
                            <h3>R&D Contributions</h3>
                            <div className="summary-item">
                                <span className="label">Journal Articles:</span>
                                <span className="value">{profileData?.journalArticles?.filter(j => j.journalName).length || 0}</span>
                            </div>
                            <div className="summary-item">
                                <span className="label">Patents:</span>
                                <span className="value">{profileData?.patents?.filter(p => p.patentTitle).length || 0}</span>
                            </div>
                            <div className="summary-item">
                                <span className="label">Books:</span>
                                <span className="value">{profileData?.books?.filter(b => b.bookTitle).length || 0}</span>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
};

export default EmployeeHome;
