/**
 * HRLayout - Minimal Sidebar Layout Wrapper
 * 
 * This component provides a clean sidebar navigation shell
 * that wraps around the existing HRDashboard content.
 * 
 * NO functionality is changed - this is purely visual.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './HRLayout.css';
import { BASE_URL } from '../services/api';
import { formatDisplayName } from '../utils/formatDisplayName';

// Navigation items - these map to existing activeTab values
const navItems = [
  {
    id: 'overview',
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
    id: 'list',
    label: 'All Employees',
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
    id: 'pending',
    label: 'Pending Verification',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
    badgeKey: 'pendingCount',
  },
  {
    id: 'create',
    label: 'Add Employee',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <line x1="20" y1="8" x2="20" y2="14" />
        <line x1="23" y1="11" x2="17" y2="11" />
      </svg>
    ),
  },
];

const settingsItems = [

  {
    id: 'hierarchy',
    label: 'Hierarchy',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="3" width="6" height="6" rx="1" />
        <rect x="3" y="15" width="6" height="6" rx="1" />
        <rect x="15" y="15" width="6" height="6" rx="1" />
        <path d="M12 9v3" />
        <path d="M12 12h0" />
        <path d=" M12 12L6 15" />
        <path d="M12 12l6 3" />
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
  },
  {
    id: 'auditlog',
    label: 'User Audit Log',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    ),
  },
  {
    id: 'hrProfile',
    label: 'HR Profile',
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
    routePath: '/hr-settings',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];


const HRLayout = ({
  children,
  activeTab,
  setActiveTab,
  pendingCount = 0,
  user = {},
  userProfile = null,
  logo = null,
  instituteName = 'HR Portal',
  onSearch = null,
  searchQuery = '',
  setSearchQuery = null,
  pendingList = [],
  onAddEmployee = null
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const [imgError, setImgError] = useState(false);

  // Reset image error state when profile picture changes
  useEffect(() => {
    setImgError(false);
  }, [userProfile?.personalInfo?.profilePicture]);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setLocalSearchQuery(value);
    if (setSearchQuery) {
      setSearchQuery(value);
    }
    if (value && activeTab !== 'list') {
      setActiveTab('list');
    }
    if (onSearch) {
      onSearch(value);
    }
  };
  const [darkMode, setDarkMode] = useState(() => {
    // Initialize from localStorage or system preference
    const saved = localStorage.getItem('hr-theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('hr-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(!darkMode);

  const getBadgeCount = (badgeKey) => {
    if (badgeKey === 'pendingCount') return pendingCount;
    return 0;
  };

  const navigate = useNavigate();

  const handleNavClick = (tabId) => {
    // Find the item to check for route navigation
    const item = [...navItems, ...settingsItems].find(i => i.id === tabId);
    
    // Handle route-based navigation (like Settings)
    if (item?.isRoute && item?.routePath) {
      navigate(item.routePath);
      setMobileOpen(false);
      return;
    }
    
    // Special handling for HR Profile - navigate to route
    if (tabId === 'hrProfile') {
      navigate('/hr-profile');
      return;
    }
    // Special handling for Add Employee - open modal if callback provided
    if (tabId === 'create' && onAddEmployee) {
      onAddEmployee();
      setMobileOpen(false);
      return;
    }
    setActiveTab(tabId);
    setMobileOpen(false);
  };

  return (
    <div className="hr-layout">
      {/* Sidebar */}
      <aside className={`hr-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'open' : ''}`}>
        {/* User Profile - Center of Attraction */}
        <div className="sidebar-profile">
          {/* Collapse Toggle - Inside Sidebar */}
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
            onClick={() => handleNavClick('hrProfile')}
            style={{ cursor: 'pointer' }}
          >
            {!imgError && userProfile?.personalInfo?.profilePicture ? (
              <img
                src={(() => {
                  const pic = userProfile.personalInfo.profilePicture;
                  if (pic.startsWith('http')) return pic;
                  // Ensure we don't end up with double slashes or missing slash
                  const baseUrl = BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL;
                  const path = pic.startsWith('/') ? pic : `/${pic}`;
                  return `${baseUrl}${path}`;
                })()}
                alt="Profile"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="sidebar-avatar-fallback">
                {user?.username?.charAt(0)?.toUpperCase() || 'H'}
              </div>
            )}
          </div>

          {/* User Info */}
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">{formatDisplayName(userProfile, user?.username || 'HR Admin')}</span>
            <span className="sidebar-user-role">{user?.role || 'Human Resources'}</span>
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
      <main className="hr-main">
        {/* Header */}
        <header className="hr-header">
          <div className="hr-header-left">
            {/* Mobile menu toggle */}
            <button
              className="hr-header-action"
              onClick={() => setMobileOpen(!mobileOpen)}
              style={{ display: 'none' }} // Show on mobile via CSS
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            {/* Logo & Branding */}
            <div className="hr-header-brand">
              {logo && <img src={logo} alt="Logo" className="hr-header-logo" />}
              <span className="hr-header-brand-title">HR Portal</span>
            </div>

            <div className="hr-header-divider"></div>

            <h1 className="hr-header-title">
              {activeTab === 'overview' && 'Dashboard'}
              {activeTab === 'list' && 'Employee Directory'}
              {activeTab === 'pending' && 'Pending Verifications'}
              {activeTab === 'create' && 'Add New Employee'}
              {activeTab === 'detail' && 'Employee Profile'}
              {activeTab === 'manage' && 'Manage Roles'}
              {activeTab === 'hierarchy' && 'Hierarchy Management'}
              {activeTab === 'appraisals' && 'Appraisals'}
              {activeTab === 'auditlog' && 'User Audit Log'}
              {activeTab === 'hrProfile' && 'HR Profile'}
            </h1>
          </div>

          <div className="hr-header-right">
            {/* Search */}
            <div className="hr-search">
              <svg className="hr-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="hr-search-input"
                placeholder="Search employees..."
                value={localSearchQuery}
                onChange={handleSearchChange}
              />
            </div>

            {/* Notifications Dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                className="hr-header-action"
                onClick={() => setNotificationOpen(!notificationOpen)}
                style={{ position: 'relative' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {pendingCount > 0 && (
                  <span className="hr-header-action-badge badge-pulse" style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    width: 10,
                    height: 10,
                    background: '#ef4444',
                    borderRadius: '50%',
                    border: '2px solid var(--header-bg, #fff)'
                  }} />
                )}
              </button>

              {/* Dropdown Panel */}
              {notificationOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: -10,
                    marginTop: 12,
                    width: 320,
                    background: 'var(--card-bg, #fff)',
                    borderRadius: 12,
                    boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                    border: '1px solid var(--neutral-200)',
                    zIndex: 200,
                    animation: 'fadeIn 0.2s ease',
                    overflow: 'visible'
                  }}
                >
                  <div style={{
                    position: 'absolute',
                    top: -6,
                    right: 20,
                    width: 12,
                    height: 12,
                    background: 'var(--card-bg, #fff)',
                    transform: 'rotate(45deg)',
                    borderTop: '1px solid var(--neutral-200)',
                    borderLeft: '1px solid var(--neutral-200)',
                    zIndex: 201
                  }} />
                  <div style={{ padding: '16px', borderBottom: '1px solid var(--neutral-200)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, color: 'var(--neutral-800)' }}>Notifications</span>
                    {pendingCount > 0 && (
                      <span style={{ background: '#ef4444', color: '#fff', padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 600 }}>{pendingCount} pending</span>
                    )}
                  </div>
                  <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                    {pendingList.length === 0 ? (
                      <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--neutral-500)' }}>
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ margin: '0 auto 8px', opacity: 0.5 }}>
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                          <polyline points="22 4 12 14.01 9 11.01" />
                        </svg>
                        <p style={{ margin: 0, fontSize: '0.875rem' }}>All caught up!</p>
                      </div>
                    ) : (
                      pendingList.slice(0, 5).map((emp, idx) => (
                        <div
                          key={emp._id || idx}
                          onClick={() => { setNotificationOpen(false); setActiveTab('pending'); }}
                          style={{
                            padding: '12px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            cursor: 'pointer',
                            borderBottom: '1px solid var(--neutral-100)',
                            transition: 'background 0.2s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--neutral-50)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <div style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#fff',
                            fontWeight: 600,
                            fontSize: '0.875rem'
                          }}>
                            {emp.username?.charAt(0)?.toUpperCase() || '?'}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ margin: 0, fontWeight: 500, fontSize: '0.875rem', color: 'var(--neutral-800)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{emp.username || 'Unknown'}</p>
                            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--neutral-500)' }}>Awaiting verification</p>
                          </div>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--neutral-400)" strokeWidth="2">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </div>
                      ))
                    )}
                  </div>
                  {pendingList.length > 5 && (
                    <div
                      onClick={() => { setNotificationOpen(false); setActiveTab('pending'); }}
                      style={{ padding: '12px 16px', textAlign: 'center', color: '#3b82f6', fontSize: '0.875rem', fontWeight: 500, cursor: 'pointer', borderTop: '1px solid var(--neutral-200)' }}
                    >
                      View all {pendingCount} pending →
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Dark Mode Toggle */}
            <button
              className="hr-header-action"
              onClick={toggleDarkMode}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              style={{ transition: 'transform 0.3s ease' }}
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
              className="logout-btn"
              onClick={() => setShowLogoutModal(true)}
              title="Logout"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                background: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = '#fff'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'; e.currentTarget.style.color = '#ef4444'; }}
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
        <div className="hr-content">
          {children}
        </div>
      </main>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 99,
          }}
        />
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            animation: 'fadeIn 0.2s ease'
          }}
          onClick={() => setShowLogoutModal(false)}
        >
          <div
            style={{
              background: 'var(--card-bg, #fff)',
              borderRadius: '16px',
              padding: '32px',
              maxWidth: '400px',
              width: '90%',
              textAlign: 'center',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              animation: 'scaleIn 0.2s ease'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Warning Icon */}
            <div style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px'
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                <line x1="12" y1="2" x2="12" y2="12"></line>
              </svg>
            </div>

            <h3 style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 600, color: 'var(--neutral-800)' }}>
              Logout Confirmation
            </h3>
            <p style={{ margin: '0 0 24px', color: 'var(--neutral-500)', fontSize: '0.95rem' }}>
              Are you sure you want to logout? You'll need to login again to access the portal.
            </p>

            {/* Buttons */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={() => setShowLogoutModal(false)}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  border: '1px solid var(--neutral-200)',
                  background: 'transparent',
                  color: 'var(--neutral-600)',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('token');
                  localStorage.removeItem('userData');
                  navigate('/login');
                }}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#ef4444',
                  color: '#fff',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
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

export default HRLayout;
