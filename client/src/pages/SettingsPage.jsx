import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import { isNotificationSoundEnabled, toggleNotificationSound } from '../utils/notificationSound';
import './SettingsPage.css';

const SettingsPage = ({ portalType = 'employee' }) => {
  const navigate = useNavigate();
  
  // Theme state
  const themeKey = portalType === 'hr' ? 'hr-theme' : portalType === 'hod' ? 'hod-theme' : 'emp-theme';
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem(themeKey);
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  
  // Notification settings
  const [soundEnabled, setSoundEnabled] = useState(isNotificationSoundEnabled());
  
  // Password change modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  
  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem(themeKey, darkMode ? 'dark' : 'light');
  }, [darkMode, themeKey]);
  
  // Get portal-specific back path
  const getBackPath = () => {
    switch (portalType) {
      case 'hr': return '/hr-dashboard';
      case 'hod': return '/hod-dashboard';
      default: return '/employee-dashboard';
    }
  };
  
  // Get portal name
  const getPortalName = () => {
    switch (portalType) {
      case 'hr': return 'HR Portal';
      case 'hod': return 'HOD Portal';
      default: return 'Employee Portal';
    }
  };
  
  // Password strength calculator
  const getPasswordStrength = (password) => {
    if (!password) return { level: 0, text: '', color: '' };
    
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;
    
    if (strength <= 2) return { level: strength, text: 'Weak', color: '#ef4444' };
    if (strength <= 3) return { level: strength, text: 'Medium', color: '#f59e0b' };
    if (strength <= 4) return { level: strength, text: 'Strong', color: '#22c55e' };
    return { level: 5, text: 'Very Strong', color: '#10b981' };
  };
  
  const passwordStrength = getPasswordStrength(passwordForm.newPassword);
  
  // Handle password change
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordError('');
    
    if (!passwordForm.currentPassword) {
      setPasswordError('Please enter your current password');
      return;
    }
    
    if (!passwordForm.newPassword) {
      setPasswordError('Please enter a new password');
      return;
    }
    
    if (passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }
    
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    
    setPasswordLoading(true);
    
    try {
      await authAPI.updatePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      
      setPasswordSuccess(true);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      
      // Close modal after success animation
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordSuccess(false);
      }, 2000);
      
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Failed to update password');
    } finally {
      setPasswordLoading(false);
    }
  };
  
  // Handle sound toggle
  const handleSoundToggle = () => {
    const newState = toggleNotificationSound();
    setSoundEnabled(newState);
  };
  
  // Close modal
  const closePasswordModal = () => {
    if (!passwordLoading) {
      setShowPasswordModal(false);
      setPasswordError('');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    }
  };
  
  return (
    <div className="settings-page" data-theme={darkMode ? 'dark' : 'light'}>
      {/* Header */}
      <header className="settings-header">
        <button className="settings-back-btn" onClick={() => navigate(getBackPath())}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Back to Dashboard
        </button>
        <div className="settings-header-info">
          <h1>⚙️ Settings</h1>
          <p>{getPortalName()}</p>
        </div>
      </header>

      {/* Settings Content */}
      <div className="settings-content">
        {/* Security Section */}
        <section className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon security">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
            <div>
              <h2>Security</h2>
              <p>Manage your account security settings</p>
            </div>
          </div>
          
          <div className="settings-card">
            <div className="settings-item">
              <div className="settings-item-info">
                <h3>Change Password</h3>
                <p>Update your account password regularly for better security</p>
              </div>
              <button className="settings-action-btn" onClick={() => setShowPasswordModal(true)}>
                Change
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </button>
            </div>
            
            <div className="settings-divider" />
            
            <div className="settings-item">
              <div className="settings-item-info">
                <h3>Two-Factor Authentication</h3>
                <p>Add an extra layer of security to your account</p>
              </div>
              <button className="settings-action-btn disabled" disabled>
                Coming Soon
              </button>
            </div>
          </div>
        </section>

        {/* Appearance Section */}
        <section className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon appearance">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
            </div>
            <div>
              <h2>Appearance</h2>
              <p>Customize how the portal looks</p>
            </div>
          </div>
          
          <div className="settings-card">
            <div className="settings-item">
              <div className="settings-item-info">
                <h3>Theme</h3>
                <p>Choose between light and dark mode</p>
              </div>
              <div className="settings-theme-toggle">
                <button 
                  className={`theme-btn ${!darkMode ? 'active' : ''}`}
                  onClick={() => setDarkMode(false)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="5"/>
                    <line x1="12" y1="1" x2="12" y2="3"/>
                    <line x1="12" y1="21" x2="12" y2="23"/>
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                    <line x1="1" y1="12" x2="3" y2="12"/>
                    <line x1="21" y1="12" x2="23" y2="12"/>
                  </svg>
                  Light
                </button>
                <button 
                  className={`theme-btn ${darkMode ? 'active' : ''}`}
                  onClick={() => setDarkMode(true)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                  </svg>
                  Dark
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Notifications Section */}
        <section className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon notifications">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
            </div>
            <div>
              <h2>Notifications</h2>
              <p>Control how you receive notifications</p>
            </div>
          </div>
          
          <div className="settings-card">
            <div className="settings-item">
              <div className="settings-item-info">
                <h3>Sound Alerts</h3>
                <p>Play a sound when new notifications arrive</p>
              </div>
              <label className="settings-toggle">
                <input 
                  type="checkbox" 
                  checked={soundEnabled} 
                  onChange={handleSoundToggle}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            
            <div className="settings-divider" />
            
            <div className="settings-item">
              <div className="settings-item-info">
                <h3>Email Notifications</h3>
                <p>Receive important updates via email</p>
              </div>
              <label className="settings-toggle">
                <input type="checkbox" defaultChecked disabled />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>
        </section>
      </div>

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="settings-modal-overlay" onClick={closePasswordModal}>
          <div className="settings-modal" onClick={e => e.stopPropagation()}>
            {!passwordSuccess ? (
              <>
                <button className="settings-modal-close" onClick={closePasswordModal}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
                
                <div className="settings-modal-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                </div>
                
                <h2>Change Password</h2>
                <p>Enter your current password and choose a new one</p>
                
                {passwordError && (
                  <div className="settings-modal-error">{passwordError}</div>
                )}
                
                <form onSubmit={handlePasswordChange}>
                  <div className="settings-modal-input">
                    <label>Current Password</label>
                    <input
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                      placeholder="Enter current password"
                      disabled={passwordLoading}
                    />
                  </div>
                  
                  <div className="settings-modal-input">
                    <label>New Password</label>
                    <input
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                      placeholder="Enter new password"
                      disabled={passwordLoading}
                    />
                    {passwordForm.newPassword && (
                      <div className="password-strength-bar">
                        <div 
                          className="strength-fill"
                          style={{ 
                            width: `${(passwordStrength.level / 5) * 100}%`,
                            backgroundColor: passwordStrength.color
                          }}
                        />
                        <span style={{ color: passwordStrength.color }}>{passwordStrength.text}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="settings-modal-input">
                    <label>Confirm New Password</label>
                    <input
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={e => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                      placeholder="Confirm new password"
                      disabled={passwordLoading}
                    />
                    {passwordForm.confirmPassword && passwordForm.newPassword && (
                      <div className={`password-match ${passwordForm.newPassword === passwordForm.confirmPassword ? 'match' : 'no-match'}`}>
                        {passwordForm.newPassword === passwordForm.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                      </div>
                    )}
                  </div>
                  
                  <div className="settings-modal-actions">
                    <button type="button" className="modal-btn-cancel" onClick={closePasswordModal} disabled={passwordLoading}>
                      Cancel
                    </button>
                    <button type="submit" className="modal-btn-submit" disabled={passwordLoading}>
                      {passwordLoading ? (
                        <>
                          <span className="modal-spinner"></span>
                          Updating...
                        </>
                      ) : (
                        'Update Password'
                      )}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="settings-modal-success">
                <div className="success-checkmark">
                  <svg viewBox="0 0 52 52">
                    <circle className="checkmark-circle" cx="26" cy="26" r="25" fill="none"/>
                    <path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
                  </svg>
                </div>
                <h2>Password Updated!</h2>
                <p>Your password has been changed successfully.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
