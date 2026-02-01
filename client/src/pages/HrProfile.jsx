/**
 * HrProfile - HR Profile Page with New Layout
 * 
 * Redesigned to match the new HRLayout sidebar style.
 */

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { hrProfileAPI, BASE_URL, employeeAPI } from '../services/api';
import HRLayout from './HRLayout';
import './HRLayout.css';

const HrProfile = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  // Get current user
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Initial State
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

  // Password Change State
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchPendingCount();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await hrProfileAPI.getProfile();
      if (res.data) setProfile(res.data);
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

  const handleSubmit = async (e) => {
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
      setSuccess('Profile updated successfully!');
      setIsEditing(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
        setError("Current password is required");
        return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        setError("New passwords do not match");
        return;
    }
    if (!passwordForm.newPassword.trim()) {
        setError("New password cannot be empty");
        return;
    }
    setError("");
    setSuccess("");
    
    // Placeholder for password update logic
    try {
        await hrProfileAPI.updatePassword({
            currentPassword: passwordForm.currentPassword,
            newPassword: passwordForm.newPassword
        });
        setSuccess("Password updated successfully");
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
        setError(err.response?.data?.message || "Failed to update password");
    }
  };

  // Handle sidebar navigation - navigate to HRDashboard with tab
  const handleTabChange = (tabId) => {
    // hrProfile is handled by HRLayout, other tabs go to dashboard
    if (tabId !== 'hrProfile') {
      navigate(`/hr-dashboard?tab=${tabId}`);
    }
  };

  if (loading && !profile.userId) {
    return (
      <HRLayout
        activeTab="hrProfile"
        setActiveTab={handleTabChange}
        pendingCount={pendingCount}
        user={user}
        userProfile={profile}
        logo="/logo.png"
        instituteName="GNI"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
          <div style={{ textAlign: 'center' }}>
            <div className="loader-ring" style={{ width: 50, height: 50, border: '3px solid #e2e8f0', borderTop: '3px solid #3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
            <p style={{ marginTop: 16, color: '#64748b' }}>Loading profile...</p>
          </div>
        </div>
      </HRLayout>
    );
  }

  return (
    <HRLayout
      activeTab="hrProfile"
      setActiveTab={handleTabChange}
      pendingCount={pendingCount}
      user={user}
      userProfile={profile}
      logo="/logo.png"
      instituteName="GNI"
    >
      {/* Messages */}
      {error && (
        <div style={{
          background: '#fef2f2',
          borderLeft: '4px solid #ef4444',
          padding: '12px 16px',
          borderRadius: '8px',
          marginBottom: '20px',
          color: '#b91c1c',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span>⚠️</span> {error}
        </div>
      )}

      {success && (
        <div style={{
          background: '#f0fdf4',
          borderLeft: '4px solid #22c55e',
          padding: '12px 16px',
          borderRadius: '8px',
          marginBottom: '20px',
          color: '#15803d',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span>✅</span> {success}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', alignItems: 'start' }}>
        
        {/* LEFT COLUMN - PROFILE DETAILS */}
        <div className="hr-profile-left">
            
            {/* Header Card */}
            <div className="hr-card" style={{ overflow: 'visible', marginBottom: '24px' }}>
                <div style={{
                background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
                padding: '32px',
                borderRadius: '12px 12px 0 0',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                gap: '24px',
                flexWrap: 'wrap'
                }}>
                {/* Avatar */}
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                    width: '100px',
                    height: '100px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.2)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: '3px solid rgba(255,255,255,0.4)',
                    position: 'relative',
                    flexShrink: 0
                    }}
                >
                    <img
                    src={
                        profile.personalInfo?.profilePicture 
                        ? (profile.personalInfo.profilePicture.startsWith('http') 
                            ? profile.personalInfo.profilePicture 
                            : `${BASE_URL}${profile.personalInfo.profilePicture}`)
                        : '/default-avatar.png'
                    }
                    alt="Profile"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => { e.target.src = '/default-avatar.png'; }}
                    />
                    <div style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    background: 'rgba(0,0,0,0.6)',
                    padding: '4px',
                    fontSize: '10px',
                    textAlign: 'center'
                    }}>
                    Change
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
                <div style={{ flex: 1, minWidth: '200px' }}>
                    <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>
                    {profile.personalInfo?.fullName || 'HR Administrator'}
                    </h1>
                    <p style={{ margin: '4px 0 0', opacity: 0.9, fontSize: '1rem' }}>
                    {profile.professionalInfo?.designation || 'Human Resources'}
                    </p>
                    {profile.professionalInfo?.employeeId && (
                    <span style={{
                        display: 'inline-block',
                        marginTop: '8px',
                        padding: '4px 12px',
                        background: 'rgba(255,255,255,0.2)',
                        borderRadius: '100px',
                        fontSize: '0.75rem',
                        fontWeight: 500
                    }}>
                        ID: {profile.professionalInfo.employeeId}
                    </span>
                    )}
                </div>

                {/* Edit Button */}
                <button
                    onClick={() => setIsEditing(!isEditing)}
                    style={{
                    padding: '10px 24px',
                    background: isEditing ? 'rgba(255,255,255,0.2)' : 'white',
                    color: isEditing ? 'white' : '#1e3a8a',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease'
                    }}
                >
                    {isEditing ? (
                    <>✕ Cancel</>
                    ) : (
                    <>✎ Edit</>
                    )}
                </button>
                </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit}>
                {/* Personal Info Card */}
                <div className="hr-card" style={{ marginBottom: '24px' }}>
                    <div className="hr-card-header">
                    <h3 className="hr-card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.25rem' }}>👤</span> Personal Information
                    </h3>
                    </div>
                    <div className="hr-card-body">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.875rem', fontWeight: 500, color: 'var(--neutral-600)' }}>Full Name</label>
                        {isEditing ? (
                            <input
                            type="text"
                            value={profile.personalInfo?.fullName || ''}
                            onChange={(e) => handleInputChange('personalInfo', 'fullName', e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid var(--neutral-200)',
                                borderRadius: '8px',
                                fontSize: '0.875rem',
                                outline: 'none'
                            }}
                            />
                        ) : (
                            <div style={{ padding: '10px 14px', background: 'var(--neutral-50)', borderRadius: '8px', color: 'var(--neutral-800)' }}>
                            {profile.personalInfo?.fullName || '-'}
                            </div>
                        )}
                        </div>

                        <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.875rem', fontWeight: 500, color: 'var(--neutral-600)' }}>Email Address</label>
                        {isEditing ? (
                            <input
                            type="email"
                            value={profile.personalInfo?.email || ''}
                            onChange={(e) => handleInputChange('personalInfo', 'email', e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid var(--neutral-200)',
                                borderRadius: '8px',
                                fontSize: '0.875rem',
                                outline: 'none'
                            }}
                            />
                        ) : (
                            <div style={{ padding: '10px 14px', background: 'var(--neutral-50)', borderRadius: '8px', color: 'var(--neutral-800)' }}>
                            {profile.personalInfo?.email || '-'}
                            </div>
                        )}
                        </div>

                        <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.875rem', fontWeight: 500, color: 'var(--neutral-600)' }}>Contact Number</label>
                        {isEditing ? (
                            <input
                            type="text"
                            value={profile.personalInfo?.contactNumber || ''}
                            onChange={(e) => handleInputChange('personalInfo', 'contactNumber', e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid var(--neutral-200)',
                                borderRadius: '8px',
                                fontSize: '0.875rem',
                                outline: 'none'
                            }}
                            />
                        ) : (
                            <div style={{ padding: '10px 14px', background: 'var(--neutral-50)', borderRadius: '8px', color: 'var(--neutral-800)' }}>
                            {profile.personalInfo?.contactNumber || '-'}
                            </div>
                        )}
                        </div>
                    </div>
                    </div>
                </div>

                {/* Professional Info Card */}
                <div className="hr-card" style={{ marginBottom: '24px' }}>
                    <div className="hr-card-header">
                    <h3 className="hr-card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.25rem' }}>💼</span> Professional Details
                    </h3>
                    </div>
                <div className="hr-card-body">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.875rem', fontWeight: 500, color: 'var(--neutral-600)' }}>Department</label>
                        {isEditing ? (
                            <input
                            type="text"
                            value={profile.professionalInfo?.department || ''}
                            onChange={(e) => handleInputChange('professionalInfo', 'department', e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid var(--neutral-200)',
                                borderRadius: '8px',
                                fontSize: '0.875rem',
                                outline: 'none'
                            }}
                            />
                        ) : (
                            <div style={{ padding: '10px 14px', background: 'var(--neutral-50)', borderRadius: '8px', color: 'var(--neutral-500)', border: '1px solid transparent' }}>
                            {profile.professionalInfo?.department || '-'}
                            </div>
                        )}
                        </div>

                        <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.875rem', fontWeight: 500, color: 'var(--neutral-600)' }}>Designation</label>
                        {isEditing ? (
                            <input
                            type="text"
                            value={profile.professionalInfo?.designation || ''}
                            onChange={(e) => handleInputChange('professionalInfo', 'designation', e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid var(--neutral-200)',
                                borderRadius: '8px',
                                fontSize: '0.875rem',
                                outline: 'none'
                            }}
                            />
                        ) : (
                            <div style={{ padding: '10px 14px', background: 'var(--neutral-50)', borderRadius: '8px', color: 'var(--neutral-500)', border: '1px solid transparent' }}>
                            {profile.professionalInfo?.designation || '-'}
                            </div>
                        )}
                        </div>

                        <div>
                        <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.875rem', fontWeight: 500, color: 'var(--neutral-600)' }}>Employee ID</label>
                        {isEditing ? (
                            <input
                            type="text"
                            value={profile.professionalInfo?.employeeId || ''}
                            onChange={(e) => handleInputChange('professionalInfo', 'employeeId', e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid var(--neutral-200)',
                                borderRadius: '8px',
                                fontSize: '0.875rem',
                                outline: 'none'
                            }}
                            />
                        ) : (
                            <div style={{ padding: '10px 14px', background: 'var(--neutral-50)', borderRadius: '8px', color: 'var(--neutral-500)', border: '1px solid transparent' }}>
                            {profile.professionalInfo?.employeeId || '-'}
                            </div>
                        )}
                        </div>
                    </div>
                    </div>
                </div>

                {/* Save Button */}
                {isEditing && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            padding: '12px 24px',
                            background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: 600,
                            cursor: loading ? 'not-allowed' : 'pointer',
                            opacity: loading ? 0.7 : 1,
                            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                        }}
                    >
                    {loading ? 'Saving...' : '✓ Save Changes'}
                    </button>
                </div>
                )}
            </form>
        </div>

        {/* RIGHT COLUMN - STATS & ACTIONS */}
        <div className="hr-profile-right" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Quick Stats */}
            <div className="hr-card">
                <div className="hr-card-header">
                    <h3 className="hr-card-title">Quick Stats</h3>
                </div>
                <div className="hr-card-body" style={{ padding: '0' }}>
                    <div 
                        onClick={() => navigate('/hr-dashboard?tab=pending')}
                        style={{ 
                            padding: '16px', 
                            borderBottom: '1px solid #f1f5f9', 
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            transition: 'background 0.2s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                        onMouseLeave={e => e.currentTarget.style.background = 'white'}
                    >
                        <div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: pendingCount > 0 ? '#ef4444' : '#10b981' }}>{pendingCount}</div>
                            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Pending Verifications</div>
                        </div>
                        <div style={{ color: '#94a3b8' }}>→</div>
                    </div>
                </div>
            </div>

            {/* Account Security */}
             <div className="hr-card">
                <div className="hr-card-header">
                    <h3 className="hr-card-title">Account Security</h3>
                </div>
                <div className="hr-card-body">
                    <form onSubmit={handlePasswordChange}>
                        <div style={{ marginBottom: '12px' }}>
                            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '4px', display: 'block' }}>Current Password</label>
                            <input 
                                type="password" 
                                value={passwordForm.currentPassword}
                                onChange={e => setPasswordForm(prev => ({...prev, currentPassword: e.target.value}))}
                                placeholder="Enter current password"
                                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                            />
                        </div>
                        <div style={{ marginBottom: '12px' }}>
                            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '4px', display: 'block' }}>New Password</label>
                            <input 
                                type="password" 
                                value={passwordForm.newPassword}
                                onChange={e => setPasswordForm(prev => ({...prev, newPassword: e.target.value}))}
                                placeholder="Enter new password"
                                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                            />
                        </div>
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '4px', display: 'block' }}>Confirm Password</label>
                            <input 
                                type="password" 
                                value={passwordForm.confirmPassword}
                                onChange={e => setPasswordForm(prev => ({...prev, confirmPassword: e.target.value}))}
                                placeholder="Confirm new password"
                                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                            />
                        </div>
                        <button 
                            type="submit"
                            style={{ 
                                width: '100%', 
                                padding: '10px', 
                                background: 'white', 
                                border: '1px solid #cbd5e1', 
                                color: '#475569', 
                                borderRadius: '6px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                                transition: 'all 0.2s'
                            }}
                            onMouseEnter={e => {e.currentTarget.style.borderColor = '#94a3b8'; e.currentTarget.style.background = '#f8fafc'}}
                            onMouseLeave={e => {e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = 'white'}}
                        >
                            Update Password
                        </button>
                    </form>
                </div>
            </div>
            
        </div>
      </div>
    </HRLayout>
  );
};

export default HrProfile;
