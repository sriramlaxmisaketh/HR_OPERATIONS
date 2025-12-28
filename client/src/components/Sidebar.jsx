import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { appraisalAPI } from '../services/api';
import './Sidebar.css';

// Icons as SVG components for better performance
const MenuIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="3" y1="12" x2="21" y2="12"></line>
        <line x1="3" y1="6" x2="21" y2="6"></line>
        <line x1="3" y1="18" x2="21" y2="18"></line>
    </svg>
);

const CloseIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);

const HomeIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
        <polyline points="9 22 9 12 15 12 15 22"></polyline>
    </svg>
);

const ProfileIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
        <circle cx="12" cy="7" r="4"></circle>
    </svg>
);

const LeaveIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
        <path d="M15 5l4 4"></path>
    </svg>
);

const AttendanceIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
        <line x1="16" y1="2" x2="16" y2="6"></line>
        <line x1="8" y1="2" x2="8" y2="6"></line>
        <line x1="3" y1="10" x2="21" y2="10"></line>
    </svg>
);

const PayslipIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23"></line>
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
    </svg>
);

const DocumentIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
        <line x1="16" y1="13" x2="8" y2="13"></line>
        <line x1="16" y1="17" x2="8" y2="17"></line>
        <polyline points="10 9 9 9 8 9"></polyline>
    </svg>
);

const RDIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 2v7.31L4.89 20.61A2 2 0 0 0 6.61 24h10.78a2 2 0 0 0 1.72-3.39L14 9.31V2h-4z"></path>
        <line x1="8.5" y1="2" x2="15.5" y2="2"></line>
        <line x1="9" y1="14" x2="15" y2="14"></line>
    </svg>
);

const AppraisalIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
    </svg>
);

const SettingsIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
    </svg>
);

const LogoutIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
        <polyline points="16 17 21 12 16 7"></polyline>
        <line x1="21" y1="12" x2="9" y2="12"></line>
    </svg>
);

const Sidebar = ({ isExpanded, onToggle, onLogout }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [appraisalActive, setAppraisalActive] = useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    // Check if appraisal is active
    useEffect(() => {
        const checkAppraisalStatus = async () => {
            try {
                const response = await appraisalAPI.getMe();
                // Check isAppraisalActive in the response data
                if (response.data && response.data.isAppraisalActive) {
                    setAppraisalActive(true);
                }
            } catch (err) {
                // Appraisal not active or error - hide menu item
                setAppraisalActive(false);
            }
        };
        checkAppraisalStatus();
    }, []);

    const menuItems = [
        { id: 'home', label: 'Home', icon: <HomeIcon />, path: '/employee-dashboard' },
        { id: 'profile', label: 'My Profile', icon: <ProfileIcon />, path: '/employee-profile' },
        { id: 'leave', label: 'Leave', icon: <LeaveIcon />, path: null, placeholder: true },
        { id: 'attendance', label: 'Attendance', icon: <AttendanceIcon />, path: null, placeholder: true },
        { id: 'payslips', label: 'Payslips', icon: <PayslipIcon />, path: null, placeholder: true },
        { id: 'documents', label: 'Documents', icon: <DocumentIcon />, path: null, placeholder: true },
        { id: 'rd', label: 'R&D', icon: <RDIcon />, path: null, placeholder: true },
    ];

    // Add Appraisal item conditionally
    if (appraisalActive) {
        menuItems.push({ 
            id: 'appraisal', 
            label: 'Appraisal', 
            icon: <AppraisalIcon />, 
            path: '/employee-profile', // Navigate to profile where appraisal is accessible
            state: { openAppraisal: true },
            hasNotification: true 
        });
    }

    const bottomMenuItems = [
        { id: 'settings', label: 'Settings', icon: <SettingsIcon />, path: null, placeholder: true },
        { id: 'logout', label: 'Logout', icon: <LogoutIcon />, path: null, isLogout: true },
    ];

    const handleNavigation = (item) => {
        if (item.isLogout) {
            setShowLogoutConfirm(true);
            return;
        }
        if (item.path) {
            navigate(item.path, { state: item.state });
        }
    };

    const handleLogoutConfirm = () => {
        setShowLogoutConfirm(false);
        if (onLogout) {
            onLogout();
        } else {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            navigate('/login');
        }
    };

    const isActive = (path) => {
        if (!path) return false;
        return location.pathname === path;
    };

    return (
        <>
            <aside className={`sidebar ${isExpanded ? 'expanded' : 'collapsed'}`}>
                {/* Toggle Button - Always visible at top of sidebar */}
                <div className="sidebar-header">
                    <button className="sidebar-toggle" onClick={onToggle} aria-label={isExpanded ? 'Close menu' : 'Open menu'}>
                        {isExpanded ? <CloseIcon /> : <MenuIcon />}
                    </button>
                </div>

                {/* Main Menu */}
                <nav className="sidebar-nav">
                    <ul className="menu-list">
                        {menuItems.map((item) => (
                            <li key={item.id}>
                                <button
                                    className={`menu-item ${isActive(item.path) ? 'active' : ''} ${item.placeholder ? 'placeholder' : ''}`}
                                    onClick={() => handleNavigation(item)}
                                    title={item.label}
                                >
                                    <span className="menu-icon">
                                        {item.icon}
                                        {item.hasNotification && <span className="notification-dot"></span>}
                                    </span>
                                    {isExpanded && <span className="menu-label">{item.label}</span>}
                                </button>
                            </li>
                        ))}
                    </ul>

                    {/* Divider */}
                    <div className="menu-divider"></div>

                    {/* Bottom Menu */}
                    <ul className="menu-list bottom-menu">
                        {bottomMenuItems.map((item) => (
                            <li key={item.id}>
                                <button
                                    className={`menu-item ${item.isLogout ? 'logout-item' : ''} ${item.placeholder ? 'placeholder' : ''}`}
                                    onClick={() => handleNavigation(item)}
                                    title={item.label}
                                >
                                    <span className="menu-icon">{item.icon}</span>
                                    {isExpanded && <span className="menu-label">{item.label}</span>}
                                </button>
                            </li>
                        ))}
                    </ul>
                </nav>
            </aside>

            {/* Logout Confirmation Modal */}
            {showLogoutConfirm && (
                <div className="logout-modal-overlay" onClick={() => setShowLogoutConfirm(false)}>
                    <div className="logout-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Confirm Logout</h3>
                        <p>Are you sure you want to logout?</p>
                        <div className="logout-modal-actions">
                            <button className="cancel-btn" onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
                            <button className="confirm-btn" onClick={handleLogoutConfirm}>Logout</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Overlay for mobile when sidebar is expanded */}
            {isExpanded && <div className="sidebar-overlay" onClick={onToggle}></div>}
        </>
    );
};

export default Sidebar;
