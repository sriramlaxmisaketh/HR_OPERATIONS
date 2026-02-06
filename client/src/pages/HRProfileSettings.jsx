/**
 * HRProfileSettings - Unified HR Profile + Settings Page
 * 
 * Combines profile management and settings into a single premium UI
 * with tabbed navigation: Profile | Account & Security | Preferences
 */

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { hrProfileAPI, BASE_URL, employeeAPI, authAPI } from '../services/api';
import { isNotificationSoundEnabled, toggleNotificationSound } from '../utils/notificationSound';
import HRLayout from './HRLayout';
import './HRProfileSettings.css';

const HRProfileSettings = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('profile');
  const [pendingCount, setPendingCount] = useState(0);
  const [isEditing, setIsEditing] = useState(false);

  // Get current user
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Theme state
  const themeKey = 'hr-theme';
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem(themeKey);
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Notification settings
  const [soundEnabled, setSoundEnabled] = useState(isNotificationSoundEnabled());

  // Profile state
  const [profile, setProfile] = useState({
    personalInfo: {
      fullName: '',
      contactNumber: '',
      email: '',
      profilePicture: ''
    },
    professionalInfo: {
      department: '',
      designation: '',
      employeeId: ''
    }
  });

  // Password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Email change state
  const [emailForm, setEmailForm] = useState({
    newEmail: '',
    otp: ['', '', '', '', '', '']
  });
  const [emailOTPSent, setEmailOTPSent] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const otpInputRefs = useRef([]);

  // Employee ID change warning
  const [showEmpIdWarning, setShowEmpIdWarning] = useState(false);
  const [originalEmpId, setOriginalEmpId] = useState('');

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem(themeKey, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    fetchProfile();
    fetchPendingCount();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await hrProfileAPI.getProfile();
      if (res.data) {
        setProfile(res.data);
        setOriginalEmpId(res.data.professionalInfo?.employeeId || '');
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingCount = async () => {
    try {
      const res = await employeeAPI.getPending();
      setPendingCount(res.data.length);
    } catch (err) {
      console.error("Error fetching pending count", err);
    }
  };

  const handleInputChange = (section, field, value) => {
    setProfile(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));

    // Check if Employee ID changed
    if (section === 'professionalInfo' && field === 'employeeId') {
      if (value !== originalEmpId && originalEmpId) {
        setShowEmpIdWarning(true);
      } else {
        setShowEmpIdWarning(false);
      }
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      setLoading(true);
      const res = await hrProfileAPI.uploadAvatar(formData);
      setProfile(prev => ({
        ...prev,
        personalInfo: {
          ...prev.personalInfo,
          profilePicture: res.data.profilePicture
        }
      }));
      setSuccess('Profile picture updated!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
      setError('Failed to upload image');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      setLoading(true);
      const res = await hrProfileAPI.updateProfile({
        personalInfo: profile.personalInfo,
        professionalInfo: profile.professionalInfo
      });
      setProfile(res.data);
      setOriginalEmpId(res.data.professionalInfo?.employeeId || '');
      setShowEmpIdWarning(false);
      
      if (showEmpIdWarning) {
        setSuccess('Profile updated! Note: You will need to use your new Employee ID for future logins.');
      } else {
        setSuccess('Profile updated successfully!');
      }
      setIsEditing(false);
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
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

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');

    if (!passwordForm.currentPassword) {
      setError('Please enter your current password');
      return;
    }

    if (!passwordForm.newPassword || passwordForm.newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setPasswordLoading(true);
    try {
      await authAPI.updatePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setSuccess('Password updated successfully!');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password');
    } finally {
      setPasswordLoading(false);
    }
  };

  // Email OTP handling
  const handleSendEmailOTP = async () => {
    if (!emailForm.newEmail) {
      setError('Please enter the new email address');
      return;
    }

    // Supports modern TLDs like .technology, .education, .info
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(emailForm.newEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    setEmailLoading(true);
    setError('');

    try {
      await authAPI.sendEmailOTP(emailForm.newEmail);
      setEmailOTPSent(true);
      setSuccess(`OTP sent to ${emailForm.newEmail}. Check your inbox.`);
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleOTPChange = (index, value) => {
    if (value.length > 1) value = value.slice(-1);
    if (!/^\d*$/.test(value)) return;

    const newOTP = [...emailForm.otp];
    newOTP[index] = value;
    setEmailForm(prev => ({ ...prev, otp: newOTP }));

    // Auto-focus next input
    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOTPKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !emailForm.otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyEmail = async () => {
    const otp = emailForm.otp.join('');
    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit OTP');
      return;
    }

    setEmailLoading(true);
    setError('');

    try {
      await authAPI.verifyEmailChange(emailForm.newEmail, otp);
      setSuccess('Email updated successfully!');
      setEmailOTPSent(false);
      setEmailForm({ newEmail: '', otp: ['', '', '', '', '', ''] });
      fetchProfile(); // Refresh profile
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to verify OTP');
    } finally {
      setEmailLoading(false);
    }
  };

  // Sound toggle
  const handleSoundToggle = () => {
    const newState = toggleNotificationSound();
    setSoundEnabled(newState);
  };

  // Handle sidebar navigation
  const handleNavClick = (tabId) => {
    if (tabId !== 'hrProfile') {
      navigate(`/hr-dashboard?tab=${tabId}`);
    }
  };

  const renderProfileTab = () => (
    <div className="hrps-tab-content">
      {/* Header Card */}
      <div className="hrps-header-card">
        <div className="hrps-header-bg">
          {/* Avatar */}
          <div className="hrps-avatar-wrapper" onClick={() => fileInputRef.current?.click()}>
            <img
              src={
                profile.personalInfo?.profilePicture
                  ? (profile.personalInfo.profilePicture.startsWith('http')
                    ? profile.personalInfo.profilePicture
                    : `${BASE_URL}${profile.personalInfo.profilePicture}`)
                  : '/default-avatar.png'
              }
              alt="Profile"
              onError={(e) => { e.target.src = '/default-avatar.png'; }}
            />
            <div className="hrps-avatar-overlay">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
            </div>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            style={{ display: 'none' }}
            accept="image/*"
          />

          {/* Name & Role */}
          <div className="hrps-header-info">
            <h1>{profile.personalInfo?.fullName || 'HR Administrator'}</h1>
            <p>{profile.professionalInfo?.designation || 'Human Resources'}</p>
            {profile.professionalInfo?.employeeId && (
              <span className="hrps-emp-badge">
                ID: {profile.professionalInfo.employeeId}
              </span>
            )}
          </div>

          {/* Edit Button */}
          <button
            className={`hrps-edit-btn ${isEditing ? 'cancel' : ''}`}
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? '✕ Cancel' : '✎ Edit Profile'}
          </button>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleProfileSubmit}>
        {/* Personal Info Card */}
        <div className="hrps-card">
          <div className="hrps-card-header">
            <span className="hrps-card-icon personal">👤</span>
            <h3>Personal Information</h3>
          </div>
          <div className="hrps-card-body">
            <div className="hrps-form-grid">
              <div className="hrps-form-group full-width">
                <label>Full Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.personalInfo?.fullName || ''}
                    onChange={(e) => handleInputChange('personalInfo', 'fullName', e.target.value)}
                    placeholder="Enter your full name"
                  />
                ) : (
                  <div className="hrps-field-value">{profile.personalInfo?.fullName || '-'}</div>
                )}
              </div>

              <div className="hrps-form-group">
                <label>Contact Number</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.personalInfo?.contactNumber || ''}
                    onChange={(e) => handleInputChange('personalInfo', 'contactNumber', e.target.value)}
                    placeholder="+91 XXXXX XXXXX"
                  />
                ) : (
                  <div className="hrps-field-value">{profile.personalInfo?.contactNumber || '-'}</div>
                )}
              </div>

              <div className="hrps-form-group">
                <label>
                  Email Address
                  {!isEditing && (
                    <span className="hrps-label-hint">(Change in Account tab)</span>
                  )}
                </label>
                <div className="hrps-field-value email">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                  {profile.personalInfo?.email || '-'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Professional Info Card */}
        <div className="hrps-card">
          <div className="hrps-card-header">
            <span className="hrps-card-icon professional">💼</span>
            <h3>Professional Details</h3>
          </div>
          <div className="hrps-card-body">
            <div className="hrps-form-grid">
              <div className="hrps-form-group">
                <label>Department</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.professionalInfo?.department || ''}
                    onChange={(e) => handleInputChange('professionalInfo', 'department', e.target.value)}
                    placeholder="e.g., Human Resources"
                  />
                ) : (
                  <div className="hrps-field-value">{profile.professionalInfo?.department || '-'}</div>
                )}
              </div>

              <div className="hrps-form-group">
                <label>Designation</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.professionalInfo?.designation || ''}
                    onChange={(e) => handleInputChange('professionalInfo', 'designation', e.target.value)}
                    placeholder="e.g., HR Manager"
                  />
                ) : (
                  <div className="hrps-field-value">{profile.professionalInfo?.designation || '-'}</div>
                )}
              </div>

              <div className="hrps-form-group">
                <label>
                  Employee ID
                  {isEditing && <span className="hrps-label-warning">⚠️ Changes login</span>}
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profile.professionalInfo?.employeeId || ''}
                    onChange={(e) => handleInputChange('professionalInfo', 'employeeId', e.target.value)}
                    placeholder="e.g., EMP001"
                    className={showEmpIdWarning ? 'warning' : ''}
                  />
                ) : (
                  <div className="hrps-field-value">{profile.professionalInfo?.employeeId || '-'}</div>
                )}
              </div>
            </div>

            {/* Employee ID Warning */}
            {showEmpIdWarning && isEditing && (
              <div className="hrps-warning-box">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/>
                  <line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                <div>
                  <strong>Important:</strong> Changing your Employee ID will update your login credentials.
                  You will need to use <strong>{profile.professionalInfo?.employeeId}</strong> for future logins.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Save Button */}
        {isEditing && (
          <div className="hrps-form-actions">
            <button
              type="submit"
              className="hrps-save-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="hrps-spinner"></span>
                  Saving...
                </>
              ) : (
                '✓ Save Changes'
              )}
            </button>
          </div>
        )}
      </form>
    </div>
  );

  const renderAccountTab = () => (
    <div className="hrps-tab-content">
      {/* Email Change Card */}
      <div className="hrps-card">
        <div className="hrps-card-header">
          <span className="hrps-card-icon email">📧</span>
          <div>
            <h3>Official Email</h3>
            <p className="hrps-card-subtitle">Your official email for communications and password recovery</p>
          </div>
        </div>
        <div className="hrps-card-body">
          <div className="hrps-current-email">
            <span>Current Email:</span>
            <strong>{profile.personalInfo?.email || 'Not set'}</strong>
          </div>

          {!emailOTPSent ? (
            <div className="hrps-email-form">
              <div className="hrps-form-group">
                <label>New Email Address</label>
                <div className="hrps-input-with-btn">
                  <input
                    type="email"
                    value={emailForm.newEmail}
                    onChange={(e) => setEmailForm(prev => ({ ...prev, newEmail: e.target.value }))}
                    placeholder="Enter new email address"
                  />
                  <button
                    type="button"
                    onClick={handleSendEmailOTP}
                    disabled={emailLoading || !emailForm.newEmail}
                    className="hrps-send-otp-btn"
                  >
                    {emailLoading ? 'Sending...' : 'Send OTP'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="hrps-otp-section">
              <p className="hrps-otp-info">
                Enter the 6-digit code sent to <strong>{emailForm.newEmail}</strong>
              </p>
              <div className="hrps-otp-inputs">
                {emailForm.otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={el => otpInputRefs.current[index] = el}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOTPChange(index, e.target.value)}
                    onKeyDown={(e) => handleOTPKeyDown(index, e)}
                    className="hrps-otp-digit"
                  />
                ))}
              </div>
              <div className="hrps-otp-actions">
                <button
                  type="button"
                  onClick={() => {
                    setEmailOTPSent(false);
                    setEmailForm({ newEmail: '', otp: ['', '', '', '', '', ''] });
                  }}
                  className="hrps-cancel-btn"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleVerifyEmail}
                  disabled={emailLoading}
                  className="hrps-verify-btn"
                >
                  {emailLoading ? 'Verifying...' : 'Verify & Update'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Password Change Card */}
      <div className="hrps-card">
        <div className="hrps-card-header">
          <span className="hrps-card-icon security">🔐</span>
          <div>
            <h3>Change Password</h3>
            <p className="hrps-card-subtitle">Update your account password for better security</p>
          </div>
        </div>
        <div className="hrps-card-body">
          <form onSubmit={handlePasswordChange}>
            <div className="hrps-form-grid">
              <div className="hrps-form-group full-width">
                <label>Current Password</label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                  placeholder="Enter current password"
                />
              </div>

              <div className="hrps-form-group">
                <label>New Password</label>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                  placeholder="Enter new password"
                />
                {passwordForm.newPassword && (
                  <div className="hrps-password-strength">
                    <div className="strength-bar">
                      <div
                        className="strength-fill"
                        style={{
                          width: `${(passwordStrength.level / 5) * 100}%`,
                          backgroundColor: passwordStrength.color
                        }}
                      />
                    </div>
                    <span style={{ color: passwordStrength.color }}>{passwordStrength.text}</span>
                  </div>
                )}
              </div>

              <div className="hrps-form-group">
                <label>Confirm New Password</label>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  placeholder="Confirm new password"
                />
                {passwordForm.confirmPassword && passwordForm.newPassword && (
                  <div className={`hrps-password-match ${passwordForm.newPassword === passwordForm.confirmPassword ? 'match' : 'no-match'}`}>
                    {passwordForm.newPassword === passwordForm.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </div>
                )}
              </div>
            </div>

            <div className="hrps-form-actions">
              <button
                type="submit"
                className="hrps-save-btn"
                disabled={passwordLoading}
              >
                {passwordLoading ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* 2FA Coming Soon */}
      <div className="hrps-card disabled">
        <div className="hrps-card-header">
          <span className="hrps-card-icon">🛡️</span>
          <div>
            <h3>Two-Factor Authentication</h3>
            <p className="hrps-card-subtitle">Add an extra layer of security to your account</p>
          </div>
          <span className="hrps-coming-soon">Coming Soon</span>
        </div>
      </div>
    </div>
  );

  const renderPreferencesTab = () => (
    <div className="hrps-tab-content">
      {/* Theme Card */}
      <div className="hrps-card">
        <div className="hrps-card-header">
          <span className="hrps-card-icon appearance">🎨</span>
          <div>
            <h3>Appearance</h3>
            <p className="hrps-card-subtitle">Customize how the portal looks</p>
          </div>
        </div>
        <div className="hrps-card-body">
          <div className="hrps-setting-row">
            <div className="hrps-setting-info">
              <h4>Theme</h4>
              <p>Choose between light and dark mode</p>
            </div>
            <div className="hrps-theme-toggle">
              <button
                className={`hrps-theme-btn ${!darkMode ? 'active' : ''}`}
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
                className={`hrps-theme-btn ${darkMode ? 'active' : ''}`}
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
      </div>

      {/* Notifications Card */}
      <div className="hrps-card">
        <div className="hrps-card-header">
          <span className="hrps-card-icon notifications">🔔</span>
          <div>
            <h3>Notifications</h3>
            <p className="hrps-card-subtitle">Control how you receive notifications</p>
          </div>
        </div>
        <div className="hrps-card-body">
          <div className="hrps-setting-row">
            <div className="hrps-setting-info">
              <h4>Sound Alerts</h4>
              <p>Play a sound when new notifications arrive</p>
            </div>
            <label className="hrps-toggle">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={handleSoundToggle}
              />
              <span className="hrps-toggle-slider"></span>
            </label>
          </div>

          <div className="hrps-divider"></div>

          <div className="hrps-setting-row">
            <div className="hrps-setting-info">
              <h4>Email Notifications</h4>
              <p>Receive important updates via email</p>
            </div>
            <label className="hrps-toggle">
              <input type="checkbox" defaultChecked disabled />
              <span className="hrps-toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading && !profile.userId) {
    return (
      <HRLayout
        activeTab="hrProfile"
        setActiveTab={handleNavClick}
        pendingCount={pendingCount}
        user={user}
        userProfile={profile}
        logo="/logo.png"
        instituteName="GNI"
      >
        <div className="hrps-loading">
          <div className="hrps-loader"></div>
          <p>Loading profile...</p>
        </div>
      </HRLayout>
    );
  }

  return (
    <HRLayout
      activeTab="hrProfile"
      setActiveTab={handleNavClick}
      pendingCount={pendingCount}
      user={user}
      userProfile={profile}
      logo="/logo.png"
      instituteName="GNI"
    >
      <div className="hrps-container" data-theme={darkMode ? 'dark' : 'light'}>
        {/* Messages */}
        {error && (
          <div className="hrps-message error">
            <span>⚠️</span> {error}
            <button onClick={() => setError('')}>×</button>
          </div>
        )}

        {success && (
          <div className="hrps-message success">
            <span>✅</span> {success}
            <button onClick={() => setSuccess('')}>×</button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="hrps-tabs">
          <button
            className={`hrps-tab ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            Profile
          </button>
          <button
            className={`hrps-tab ${activeTab === 'account' ? 'active' : ''}`}
            onClick={() => setActiveTab('account')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            Account & Security
          </button>
          <button
            className={`hrps-tab ${activeTab === 'preferences' ? 'active' : ''}`}
            onClick={() => setActiveTab('preferences')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
            Preferences
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'profile' && renderProfileTab()}
        {activeTab === 'account' && renderAccountTab()}
        {activeTab === 'preferences' && renderPreferencesTab()}
      </div>
    </HRLayout>
  );
};

export default HRProfileSettings;
