import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import NotificationBell from './NotificationBell';
import { appraisalAPI } from '../services/api';
import './EmployeeLayout.css';

const EmployeeLayout = ({ children, user, profilePicture }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarExpanded, setSidebarExpanded] = useState(false);
    const [notifications, setNotifications] = useState([]);

    // Check for active appraisal and set notification
    useEffect(() => {
        const checkNotifications = async () => {
            try {
                const response = await appraisalAPI.getMe();
                if (response.data && response.data.isAppraisalActive) {
                    setNotifications([{
                        id: 'appraisal-active',
                        type: 'appraisal',
                        title: 'Appraisal Cycle Active',
                        message: 'Teaching Appraisal Form is now open for submission.',
                        time: 'Just now',
                        read: false,
                        icon: <span>📋</span>
                    }]);
                }
            } catch (err) {
                console.error("Failed to check appraisal notifications", err);
            }
        };
        checkNotifications();
    }, []);

    const handleLogout = () => {
        // ... existing logout logic ...
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const getPageTitle = () => {
        // ... existing logic ...
        switch (location.pathname) {
            case '/employee-dashboard':
                return { title: 'Dashboard', subtitle: 'Welcome back to your portal' };
            case '/employee-profile':
                return { title: 'My Profile', subtitle: 'Update your personal information' };
            default:
                return { title: 'Employee Portal', subtitle: '' };
        }
    };

    const pageInfo = getPageTitle();

    return (
        <div className={`employee-layout ${sidebarExpanded ? 'sidebar-expanded' : 'sidebar-collapsed'}`}>
            {/* Sidebar */}
            <Sidebar 
                isExpanded={sidebarExpanded} 
                onToggle={() => setSidebarExpanded(!sidebarExpanded)}
                onLogout={handleLogout}
            />

            {/* Main Container */}
            <div className="layout-main-container">
                {/* Top Header with Logo */}
                <header className="layout-header">
                    <div className="header-brand">
                        <img src="/logo.png" alt="GNI Logo" className="header-logo" />
                        <div className="brand-info">
                            <h1 className="brand-title">Employee Portal</h1>
                            <span className="brand-subtitle">GNI</span>
                        </div>
                    </div>

                    <div className="header-center">
                        <h2 className="page-title">{pageInfo.title}</h2>
                        {pageInfo.subtitle && <p className="page-subtitle">{pageInfo.subtitle}</p>}
                    </div>

                    <div className="header-actions">
                        <NotificationBell notifications={notifications} />
                        <div className="user-profile-pill">
                            {profilePicture ? (
                                <img src={profilePicture} alt="Profile" className="user-avatar-img" />
                            ) : (
                                <div className="user-avatar">{user?.username?.charAt(0).toUpperCase() || 'U'}</div>
                            )}
                            <div className="user-details">
                                <span className="user-name">{user?.username || 'User'}</span>
                                <span className="user-role">Employee</span>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="layout-content">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default EmployeeLayout;
