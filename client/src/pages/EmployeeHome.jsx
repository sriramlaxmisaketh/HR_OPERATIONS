import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileAPI } from '../services/api';
import EmployeeLayout from '../components/EmployeeLayout';
import { ChartIcon, BookIcon, TrophyIcon, ClipboardIcon, EditIcon, DocumentIcon, GraduationIcon, BriefcaseIcon, ChevronRightIcon } from '../components/icons/Icons';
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

    useEffect(() => {
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        setUser(userData);
        fetchProfileData();
    }, []);

    const fetchProfileData = async () => {
        try {
            const response = await profileAPI.getMe();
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

        // If profile is approved, it's 100% complete
        let completion = 0;
        if (profile.status === 'approved') {
            completion = 100;
        } else {
            // Calculate profile completion based on required fields
            let filledFields = 0;
            let totalFields = 0;

            const checkSection = (section, requiredFields = null) => {
                if (!section) return;
                const fieldsToCheck = requiredFields || Object.keys(section);
                fieldsToCheck.forEach(field => {
                    const val = section[field];
                    totalFields++;
                    if (val && val.toString().trim() !== '') filledFields++;
                });
            };

            // Check important sections with required fields
            checkSection(profile.basicInfo, ['name', 'surname', 'dateOfBirth', 'gender']);
            checkSection(profile.contactInfo, ['mobile', 'personalEmail']);
            checkSection(profile.professionalInfo, ['designation', 'departmentName']);

            completion = totalFields > 0 ? Math.round((filledFields / totalFields) * 100) : 0;
        }

        // Count publications and certifications
        const publications = (profile.journalArticles?.filter(j => j.journalName)?.length || 0) +
            (profile.patents?.filter(p => p.patentTitle)?.length || 0) +
            (profile.books?.filter(b => b.bookTitle)?.length || 0);
        const certifications = (profile.moocsCertifications?.filter(m => m.courseName)?.length || 0) +
            (profile.certifications?.nptelCourses?.filter(n => n.name)?.length || 0) +
            (profile.certifications?.additionalCourses?.filter(a => a.name)?.length || 0);
        const experience = profile.professionalExperience?.filter(e => e.organizationName)?.length || 0;
        const participations = profile.participations?.filter(p => p.eventTitle)?.length || 0;

        setStats({
            profileCompletion: Math.min(completion, 100),
            pendingItems: profile.status === 'pending' || profile.status === 'revision' ? 1 : 0,
            publications,
            certifications,
            experience,
            participations
        });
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

    const getStatusBg = (status) => {
        switch (status) {
            case 'approved': return 'rgba(34, 197, 94, 0.1)';
            case 'pending': return 'rgba(234, 179, 8, 0.1)';
            case 'revision': return 'rgba(239, 68, 68, 0.1)';
            default: return 'rgba(107, 114, 128, 0.1)';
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
        <EmployeeLayout user={user} profilePicture={profileData?.basicInfo?.profilePicture}>
            <div className="dashboard-content">
                {/* Welcome Banner */}
                <section className="welcome-banner">
                    <div className="welcome-content">
                        <div className="welcome-text">
                            <h1>{getGreeting()}, {profileData?.basicInfo?.name || user.username}! 👋</h1>
                            <p>Your profile is {stats.profileCompletion}% complete. {stats.profileCompletion < 100 ? 'Keep going!' : 'Great job!'}</p>
                            {stats.profileCompletion < 100 && (
                                <button className="complete-profile-btn" onClick={() => navigate('/employee-profile')}>
                                    Complete Profile
                                    <ChevronRightIcon size={18} />
                                </button>
                            )}
                        </div>
                        <div className="welcome-progress">
                            <div className="circular-progress">
                                <svg viewBox="0 0 100 100">
                                    <circle className="progress-bg" cx="50" cy="50" r="42" />
                                    <circle 
                                        className="progress-fill" 
                                        cx="50" cy="50" r="42"
                                        strokeDasharray={2 * Math.PI * 42}
                                        strokeDashoffset={2 * Math.PI * 42 * (1 - stats.profileCompletion / 100)}
                                        transform="rotate(-90 50 50)"
                                    />
                                </svg>
                                <span className="progress-text">{stats.profileCompletion}%</span>
                            </div>
                            <span className="progress-label">Profile Complete</span>
                        </div>
                    </div>
                </section>

                {/* Profile Summary - Moved to top priority position */}
                <section className="profile-summary-section">
                    <h2 className="section-title">
                        <span className="title-icon">📋</span>
                        Profile Summary
                    </h2>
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
                                <span className="label">Emergency:</span>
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

                {/* Widget Cards - Real Data Only */}
                <section className="widget-grid">
                    <div className="widget-card experience-card">
                        <div className="widget-icon">
                            <BriefcaseIcon size={28} />
                        </div>
                        <div className="widget-content">
                            <span className="widget-value">{stats.experience}</span>
                            <span className="widget-label">Experience</span>
                        </div>
                        <span className="widget-sublabel">Organizations worked</span>
                    </div>

                    <div className="widget-card certifications-card">
                        <div className="widget-icon">
                            <GraduationIcon size={28} />
                        </div>
                        <div className="widget-content">
                            <span className="widget-value">{stats.certifications}</span>
                            <span className="widget-label">Certifications</span>
                        </div>
                        <span className="widget-sublabel">Courses completed</span>
                    </div>

                    <div className="widget-card publications-card">
                        <div className="widget-icon">
                            <BookIcon size={28} />
                        </div>
                        <div className="widget-content">
                            <span className="widget-value">{stats.publications}</span>
                            <span className="widget-label">Publications</span>
                        </div>
                        <span className="widget-sublabel">Journals, Patents, Books</span>
                    </div>

                    <div className="widget-card status-card" style={{ '--status-color': getStatusColor(profileData?.status), '--status-bg': getStatusBg(profileData?.status) }}>
                        <div className="widget-icon">
                            <ClipboardIcon size={28} />
                        </div>
                        <div className="widget-content">
                            <span className="widget-value status-value">
                                {profileData?.status?.charAt(0).toUpperCase() + profileData?.status?.slice(1) || 'Draft'}
                            </span>
                            <span className="widget-label">Profile Status</span>
                        </div>
                        <span className="widget-sublabel">Current state</span>
                    </div>
                </section>

                {/* Two Column Layout */}
                <section className="two-column-section">
                    {/* Quick Actions */}
                    <div className="quick-actions-card">
                        <h2 className="section-title">
                            <span className="title-icon">⚡</span>
                            Quick Actions
                        </h2>
                        <div className="actions-list">
                            <button className="action-item" onClick={() => navigate('/employee-profile')}>
                                <div className="action-icon-wrapper">
                                    <EditIcon size={22} />
                                </div>
                                <div className="action-text">
                                    <h3>{profileData?.status === 'approved' ? 'View Profile' : 'Edit Profile'}</h3>
                                    <p>{profileData?.status === 'approved' ? 'Your verified information' : 'Update your personal info'}</p>
                                </div>
                                <ChevronRightIcon size={20} />
                            </button>

                            <button className="action-item" onClick={() => navigate('/employee-profile')}>
                                <div className="action-icon-wrapper">
                                    <DocumentIcon size={22} />
                                </div>
                                <div className="action-text">
                                    <h3>{profileData?.status === 'approved' ? 'View Documents' : 'Upload Documents'}</h3>
                                    <p>{profileData?.status === 'approved' ? 'Your verified documents' : 'Add certificates & files'}</p>
                                </div>
                                <ChevronRightIcon size={20} />
                            </button>

                            <button className="action-item" onClick={() => navigate('/employee-profile')}>
                                <div className="action-icon-wrapper">
                                    <GraduationIcon size={22} />
                                </div>
                                <div className="action-text">
                                    <h3>{profileData?.status === 'approved' ? 'View Qualifications' : 'Add Qualifications'}</h3>
                                    <p>{profileData?.status === 'approved' ? 'Your education details' : 'Update education details'}</p>
                                </div>
                                <ChevronRightIcon size={20} />
                            </button>

                            <button className="action-item" onClick={() => navigate('/employee-profile')}>
                                <div className="action-icon-wrapper">
                                    <BookIcon size={22} />
                                </div>
                                <div className="action-text">
                                    <h3>Add R&D Contributions</h3>
                                    <p>Add new publications & research</p>
                                </div>
                                <ChevronRightIcon size={20} />
                            </button>
                        </div>
                    </div>

                    {/* Announcements */}
                    <div className="announcements-card">
                        <h2 className="section-title">
                            <span className="title-icon">📢</span>
                            Announcements
                        </h2>
                        <div className="announcements-list">
                            <div className="announcement-item">
                                <div className="announcement-dot new"></div>
                                <div className="announcement-content">
                                    <p>Welcome to the new Employee Portal!</p>
                                    <span className="announcement-time">Today</span>
                                </div>
                            </div>
                            <div className="announcement-item">
                                <div className="announcement-dot"></div>
                                <div className="announcement-content">
                                    <p>Profile update deadline: January 15, 2025</p>
                                    <span className="announcement-time">Yesterday</span>
                                </div>
                            </div>
                            <div className="announcement-item">
                                <div className="announcement-dot"></div>
                                <div className="announcement-content">
                                    <p>Republic Day Holiday - January 26</p>
                                    <span className="announcement-time">Dec 26</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </EmployeeLayout>
    );
};

export default EmployeeHome;
