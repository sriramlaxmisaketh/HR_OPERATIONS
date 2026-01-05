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
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [darkMode, setDarkMode] = useState(() => {
        const saved = localStorage.getItem('emp-theme');
        if (saved) return saved === 'dark';
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    });

    // Apply theme to document
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
        localStorage.setItem('emp-theme', darkMode ? 'dark' : 'light');
    }, [darkMode]);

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
        
        // Poll for notifications every 15 seconds for real-time updates
        const interval = setInterval(checkNotifications, 15000);
        return () => clearInterval(interval);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const getPageTitle = () => {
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
                user={user}
                profilePicture={profilePicture}
            />

            {/* Main Container */}
            <div className="layout-main-container">
                {/* Top Header */}
                <header className="emp-header">
                    <div className="emp-header-left">
                        {/* Logo & Branding */}
                        <div className="emp-header-brand">
                            <img src="/logo.png" alt="GNI Logo" className="emp-header-logo" />
                            <span className="emp-header-brand-title">Employee Portal</span>
                        </div>

                        <div className="emp-header-divider"></div>

                        <h1 className="emp-header-title">{pageInfo.title}</h1>
                    </div>

                    <div className="emp-header-right">
                        {/* Notifications */}
                        <NotificationBell notifications={notifications} />

                        {/* Dark Mode Toggle */}
                        <button
                            className="emp-header-action"
                            onClick={() => setDarkMode(!darkMode)}
                            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                        >
                            {darkMode ? (
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="5" />
                                    <line x1="12" y1="1" x2="12" y2="3" />
                                    <line x1="12" y1="21" x2="12" y2="23" />
                                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                                    <line x1="1" y1="12" x2="3" y2="12" />
                                    <line x1="21" y1="12" x2="23" y2="12" />
                                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                                </svg>
                            ) : (
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                                </svg>
                            )}
                        </button>

                        {/* Logout Button */}
                        <button
                            className="emp-logout-btn"
                            onClick={() => setShowLogoutModal(true)}
                            title="Logout"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                                <line x1="12" y1="2" x2="12" y2="12"></line>
                            </svg>
                            Logout
                        </button>
                    </div>
                </header>

                {/* Page Content */}
                <main className="layout-content">
                    {children}
                </main>
            </div>

            {/* Logout Confirmation Modal */}
            {showLogoutModal && (
                <div className="emp-logout-modal-overlay" onClick={() => setShowLogoutModal(false)}>
                    <div className="emp-logout-modal" onClick={(e) => e.stopPropagation()}>
                        {/* Warning Icon */}
                        <div className="emp-logout-modal-icon">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                                <line x1="12" y1="2" x2="12" y2="12"></line>
                            </svg>
                        </div>

                        <h3>Logout Confirmation</h3>
                        <p>Are you sure you want to logout? You'll need to login again to access the portal.</p>

                        {/* Buttons */}
                        <div className="emp-logout-modal-actions">
                            <button className="cancel-btn" onClick={() => setShowLogoutModal(false)}>
                                Cancel
                            </button>
                            <button className="confirm-btn" onClick={handleLogout}>
                                Yes, Logout
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmployeeLayout;
