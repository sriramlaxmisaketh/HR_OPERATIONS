import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { hrProfileAPI } from '../services/api';

const HrProfile = () => {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isEditing, setIsEditing] = useState(false);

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

    useEffect(() => {
        fetchProfile();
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

    if (loading && !profile.userId) {
        return (
            <div className="dashboard-loading-screen">
                <div className="dashboard-loader">
                    <div className="loader-ring"></div>
                    <div className="loader-ring"></div>
                    <div className="loader-ring"></div>
                </div>
                <p className="loader-text">Loading...</p>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '40px' }}>
            {/* Hero Section */}
            <div className="profile-hero">
                <div className="hero-content">
                    <div className="avatar-wrapper" onClick={() => fileInputRef.current?.click()}>
                        <img
                            src={profile.personalInfo?.profilePicture ? `http://localhost:5000${profile.personalInfo.profilePicture}` : '/default-avatar.png'}
                            alt="Profile"
                            className="hero-avatar"
                            onError={(e) => { e.target.src = '/default-avatar.png'; }}
                        />
                        <div className="avatar-edit-overlay">Change Photo</div>
                    </div>

                    <div style={{ flex: 1 }}>
                        <h1 style={{ marginBottom: '5px', fontSize: '2.5rem', textShadow: '0 2px 10px rgba(0,0,0,0.2)' }}>
                            {profile.personalInfo?.fullName || 'HR Administrator'}
                        </h1>
                        <p style={{ opacity: 0.9, fontSize: '1.2rem' }}>
                            {profile.professionalInfo?.designation || 'Human Resources'}
                        </p>
                    </div>

                    <div className="profile-actions-top">
                        <button onClick={() => navigate('/hr-dashboard')} className="btn-glass">
                            <span>←</span> Dashboard
                        </button>
                    </div>
                </div>
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    style={{ display: 'none' }}
                    accept="image/*"
                />
            </div>

            {/* Main Content */}
            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px', position: 'relative', zIndex: 10 }}>
                {error && <div className="message error" style={{ background: '#fef2f2', borderLeft: '4px solid #ef4444', padding: '15px', borderRadius: '8px', marginBottom: '20px', color: '#b91c1c' }}>{error}</div>}

                {success && <div className="message success" style={{ background: '#f0fdf4', borderLeft: '4px solid #22c55e', padding: '15px', borderRadius: '8px', marginBottom: '20px', color: '#15803d' }}>{success}</div>}

                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px', marginTop: '40px' }}>

                        {/* Personal Info Card */}
                        <div className="glass-card">
                            <div className="card-header">
                                <div className="card-icon">👤</div>
                                <h3>Personal Information</h3>
                            </div>

                            <div className="info-grid">
                                <div className="info-item">
                                    <label className="info-label">Full Name</label>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            className="info-input"
                                            value={profile.personalInfo?.fullName || ''}
                                            onChange={(e) => handleInputChange('personalInfo', 'fullName', e.target.value)}
                                        />
                                    ) : (
                                        <div className="info-value">{profile.personalInfo?.fullName || '-'}</div>
                                    )}
                                </div>

                                <div className="info-item">
                                    <label className="info-label">Email Address</label>
                                    {isEditing ? (
                                        <input
                                            type="email"
                                            className="info-input"
                                            value={profile.personalInfo?.email || ''}
                                            onChange={(e) => handleInputChange('personalInfo', 'email', e.target.value)}
                                        />
                                    ) : (
                                        <div className="info-value">{profile.personalInfo?.email || '-'}</div>
                                    )}
                                </div>

                                <div className="info-item">
                                    <label className="info-label">Contact Number</label>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            className="info-input"
                                            value={profile.personalInfo?.contactNumber || ''}
                                            onChange={(e) => handleInputChange('personalInfo', 'contactNumber', e.target.value)}
                                        />
                                    ) : (
                                        <div className="info-value">{profile.personalInfo?.contactNumber || '-'}</div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Professional Info Card */}
                        <div className="glass-card">
                            <div className="card-header">
                                <div className="card-icon">💼</div>
                                <h3>Professional Details</h3>
                            </div>

                            <div className="info-grid">
                                <div className="info-item">
                                    <label className="info-label">Department</label>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            className="info-input"
                                            value={profile.professionalInfo?.department || ''}
                                            onChange={(e) => handleInputChange('professionalInfo', 'department', e.target.value)}
                                        />
                                    ) : (
                                        <div className="info-value">{profile.professionalInfo?.department || '-'}</div>
                                    )}
                                </div>

                                <div className="info-item">
                                    <label className="info-label">Designation</label>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            className="info-input"
                                            value={profile.professionalInfo?.designation || ''}
                                            onChange={(e) => handleInputChange('professionalInfo', 'designation', e.target.value)}
                                        />
                                    ) : (
                                        <div className="info-value">{profile.professionalInfo?.designation || '-'}</div>
                                    )}
                                </div>

                                <div className="info-item">
                                    <label className="info-label">Employee ID</label>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            className="info-input"
                                            value={profile.professionalInfo?.employeeId || ''}
                                            onChange={(e) => handleInputChange('professionalInfo', 'employeeId', e.target.value)}
                                        />
                                    ) : (
                                        <div className="info-value">{profile.professionalInfo?.employeeId || '-'}</div>
                                    )}
                                </div>
                            </div>
                        </div>

                    </div>

                    <div className="profile-actions" style={{ justifyContent: 'flex-end' }}>
                        {!isEditing ? (
                            <button type="button" className="btn-glass primary" onClick={() => setIsEditing(true)}>
                                ✎ Edit Profile
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    className="btn-glass"
                                    onClick={() => { setIsEditing(false); fetchProfile(); }}
                                    disabled={loading}
                                    style={{ color: '#ef4444', borderColor: '#ef4444' }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="btn-glass primary"
                                    disabled={loading}
                                >
                                    {loading ? 'Saving...' : 'Save Changes'}
                                </button>
                            </>
                        )}
                    </div>
                </form>
            </div >
        </div >
    );
};

export default HrProfile;
