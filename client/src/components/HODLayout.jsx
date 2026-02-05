/**
 * HODLayout - Sidebar Layout for HOD Portal
 * 
 * Premium dark sidebar with navigation for HOD functionalities
 * Consistent with HR Portal design language
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import NotificationBell from './NotificationBell';
import { notificationAPI } from '../services/api';
import { formatDisplayName } from '../utils/formatDisplayName';
import './HODLayout.css';

// Navigation items for HOD Portal
const navItems = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="9" />
        <rect x="14" y="3" width="7" height="5" />
        <rect x="14" y="12" width="7" height="9" />
        <rect x="3" y="16" width="7" height="5" />
      </svg>
    ),
  },
  {
    id: 'faculty',
    label: 'Faculty',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    id: 'appraisals',
    label: 'Appraisals',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
    badgeKey: 'pendingAppraisals',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
];

const settingsItems = [
  {
    id: 'profile',
    label: 'My Profile',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    id: 'settings',
    label: 'Settings',
    isRoute: true,
    routePath: '/hod-settings',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

const HODLayout = ({
  children,
  activeTab,
  setActiveTab,
  user = {},
  userProfile = null,
  departmentName = '',
  pendingAppraisals = 0,
  logo = null
}) => {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('hod-theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('hod-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const res = await notificationAPI.getAll();
      // Map API response to NotificationBell format
      const formattedNotifications = res.data.map(n => ({
        id: n._id,
        title: n.title,
        message: n.message,
        time: new Date(n.createdAt).toLocaleDateString(),
        read: n.read,
        type: n.type,
        icon: n.type === 'appraisal' ? '📝' : n.type === 'profile' ? '👤' : '🔔'
      }));
      setNotifications(formattedNotifications);
    } catch (error) {
      console.error('Error fetching notifications');
    }
  };

  useEffect(() => {
    fetchNotifications();
    
    // Poll for notifications every 15 seconds for more responsive updates
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications(notifications.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error('Error marking all read');
    }
  };

  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.read) {
        await notificationAPI.markAsRead(notification.id);
        setNotifications(notifications.map(n => 
          n.id === notification.id ? { ...n, read: true } : n
        ));
      }
      
      // Navigate based on type
      if (notification.type === 'appraisal') {
        setActiveTab('appraisals');
      } else if (notification.type === 'profile') {
        setActiveTab('faculty');
      }
    } catch (error) {
      console.error('Error handling notification click');
    }
  };

  const toggleDarkMode = () => setDarkMode(!darkMode);

  const getBadgeCount = (badgeKey) => {
    if (badgeKey === 'pendingAppraisals') return pendingAppraisals;
    return 0;
  };

  const handleNavClick = (tabId) => {
    // Find the item to check for route navigation
    const item = [...navItems, ...settingsItems].find(i => i.id === tabId);
    
    // Handle route-based navigation (like Settings)
    if (item?.isRoute && item?.routePath) {
      navigate(item.routePath);
      setMobileOpen(false);
      return;
    }
    
    setActiveTab(tabId);
    setMobileOpen(false);
  };

  const getPageTitle = () => {
    switch (activeTab) {
      case 'dashboard': return 'Department Dashboard';
      case 'faculty': return 'Faculty Directory';
      case 'appraisals': return 'Appraisal Review';
      case 'analytics': return 'Department Analytics';
      case 'facultyDetail': return 'Faculty Profile';
      case 'appraisalDetail': return 'Appraisal Details';
      case 'profile': return 'My Profile';
      default: return 'HOD Portal';
    }
  };

  return (
    <div className="hod-layout">
      {/* Sidebar */}
      <aside className={`hod-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'open' : ''}`}>
        {/* User Profile - Center of Attraction */}
        <div className="sidebar-profile">
          {/* Collapse Toggle */}
          <button
            className="sidebar-toggle-btn"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            )}
          </button>

          {/* Avatar */}
          <div
            className="sidebar-avatar"
            onClick={() => handleNavClick('profile')}
            style={{ cursor: 'pointer' }}
          >
            {(userProfile?.basicInfo?.profilePicture || userProfile?.personalInfo?.profilePicture) ? (
              <img
                src={userProfile?.basicInfo?.profilePicture || userProfile?.personalInfo?.profilePicture}
                alt="Profile"
                onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
              />
            ) : null}
            <div className="sidebar-avatar-fallback" style={{ display: (userProfile?.basicInfo?.profilePicture || userProfile?.personalInfo?.profilePicture) ? 'none' : 'flex' }}>
              {user?.username?.charAt(0)?.toUpperCase() || 'H'}
            </div>
          </div>

          {/* User Info */}
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">{formatDisplayName(userProfile, user?.username || 'HOD')}</span>
            <span className="sidebar-user-role">Head of Department</span>
            {departmentName && <span className="sidebar-dept-name">{departmentName}</span>}
          </div>
        </div>

        {/* Main Navigation */}
        <nav className="sidebar-nav">
          <div className="sidebar-nav-section">
            <div className="sidebar-nav-label">Main Menu</div>
            {navItems.map((item) => {
              const badgeCount = item.badgeKey ? getBadgeCount(item.badgeKey) : 0;
              return (
                <button
                  key={item.id}
                  className={`sidebar-nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="sidebar-nav-icon">{item.icon}</span>
                  <span className="sidebar-nav-text">{item.label}</span>
                  {badgeCount > 0 && (
                    <span className="sidebar-nav-badge">{badgeCount}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="sidebar-nav-section">
            <div className="sidebar-nav-label">Settings</div>
            {settingsItems.map((item) => (
              <button
                key={item.id}
                className={`sidebar-nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => handleNavClick(item.id)}
                title={collapsed ? item.label : undefined}
              >
                <span className="sidebar-nav-icon">{item.icon}</span>
                <span className="sidebar-nav-text">{item.label}</span>
              </button>
            ))}
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="hod-main">
        {/* Header */}
        <header className="hod-header">
          <div className="hod-header-left">
            {/* Mobile menu toggle */}
            <button
              className="hod-mobile-toggle"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            {/* Logo & Branding */}
            <div className="hod-header-brand">
              {logo && <img src={logo} alt="Logo" className="hod-header-logo" />}
              <span className="hod-header-brand-title">HOD Portal</span>
            </div>

            <div className="hod-header-divider"></div>

            <h1 className="hod-header-title">{getPageTitle()}</h1>
          </div>

          <div className="hod-header-right">
            {/* Notification Bell */}
             <NotificationBell 
              notifications={notifications}
              onMarkAllRead={handleMarkAllRead}
              onNotificationClick={handleNotificationClick}
            />

            {/* Dark Mode Toggle */}
            <button
              className="hod-header-action"
              onClick={toggleDarkMode}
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
              className="hod-logout-btn"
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

        {/* Content Area */}
        <div className="hod-content">
          {children}
        </div>
      </main>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="hod-modal-overlay" onClick={() => setShowLogoutModal(false)}>
          <div className="hod-modal" onClick={(e) => e.stopPropagation()}>
            <div className="hod-modal-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                <line x1="12" y1="2" x2="12" y2="12"></line>
              </svg>
            </div>
            <h3 className="hod-modal-title">Logout Confirmation</h3>
            <p className="hod-modal-text">Are you sure you want to logout?</p>
            <div className="hod-modal-actions">
              <button className="hod-modal-btn cancel" onClick={() => setShowLogoutModal(false)}>
                Cancel
              </button>
              <button
                className="hod-modal-btn confirm"
                onClick={() => {
                  localStorage.removeItem('token');
                  localStorage.removeItem('user');
                  navigate('/login');
                }}
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HODLayout;
