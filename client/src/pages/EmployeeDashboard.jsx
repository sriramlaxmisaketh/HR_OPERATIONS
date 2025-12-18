import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileAPI } from '../services/api';

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Profile state
  const [profile, setProfile] = useState(null);
  const [comments, setComments] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Form state
  const [formData, setFormData] = useState({
    personalInfo: {
      fullName: '',
      dateOfBirth: '',
      gender: '',
      phone: '',
      email: '',
      address: '',
      emergencyContact: ''
    },
    professionalInfo: {
      department: '',
      designation: '',
      joiningDate: '',
      employeeId: ''
    }
  });

  // Get current user
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    if (user.role !== 'Employee') {
      navigate('/login');
      return;
    }
    fetchProfile();
    fetchComments();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await profileAPI.getMe();
      setProfile(res.data);
      
      // Format dates for input fields
      const personalInfo = { ...res.data.personalInfo };
      if (personalInfo.dateOfBirth) {
        personalInfo.dateOfBirth = new Date(personalInfo.dateOfBirth).toISOString().split('T')[0];
      }
      
      const professionalInfo = { ...res.data.professionalInfo };
      if (professionalInfo.joiningDate) {
        professionalInfo.joiningDate = new Date(professionalInfo.joiningDate).toISOString().split('T')[0];
      }
      
      setFormData({ personalInfo, professionalInfo });
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const [commentsRes, unreadRes] = await Promise.all([
        profileAPI.getComments(),
        profileAPI.getUnreadCount()
      ]);
      setComments(commentsRes.data);
      setUnreadCount(unreadRes.data.unreadCount);
    } catch (err) {
      console.error('Error fetching comments:', err);
    }
  };

  const handleInputChange = (section, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
    setError('');
    setSuccess('');
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      await profileAPI.update(formData);
      setSuccess('Profile saved successfully!');
      fetchProfile();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForVerification = async () => {
    try {
      setSaving(true);
      setError('');
      await profileAPI.submit();
      setSuccess('Profile submitted for verification!');
      fetchProfile();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit for verification');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const getStatusInfo = () => {
    const status = profile?.verificationStatus?.status;
    const statusConfig = {
      pending_details: {
        label: 'Pending Details',
        class: 'status-pending',
        message: 'Please fill in your details and submit for verification.',
        icon: '📝'
      },
      submitted: {
        label: 'Submitted',
        class: 'status-submitted',
        message: 'Your profile is under review by HR.',
        icon: '⏳'
      },
      verified: {
        label: 'Verified',
        class: 'status-verified',
        message: 'Your profile has been verified. You cannot make changes.',
        icon: '✅'
      },
      needs_revision: {
        label: 'Needs Revision',
        class: 'status-revision',
        message: 'HR has requested changes. Please review the comments below.',
        icon: '⚠️'
      }
    };
    return statusConfig[status] || statusConfig.pending_details;
  };

  const isEditable = () => {
    const status = profile?.verificationStatus?.status;
    return status !== 'verified' && status !== 'submitted';
  };

  const canSubmit = () => {
    const status = profile?.verificationStatus?.status;
    return status === 'pending_details' || status === 'needs_revision';
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }

  const statusInfo = getStatusInfo();

  return (
    <div className="dashboard-container employee-dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <img src="/logo.png" alt="Logo" className="header-logo" />
          <h1>Employee Dashboard</h1>
        </div>
        <div className="header-right">
          <span className="user-info">Welcome, {user.username}</span>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </header>

      {/* Status Banner */}
      <div className={`status-banner ${statusInfo.class}`}>
        <span className="status-icon">{statusInfo.icon}</span>
        <div className="status-content">
          <strong>{statusInfo.label}</strong>
          <p>{statusInfo.message}</p>
          {profile?.verificationStatus?.verifiedBy && (
            <p className="verified-by">
              Verified by: {profile.verificationStatus.verifiedBy.username} 
              on {formatDate(profile.verificationStatus.verifiedAt)}
            </p>
          )}
        </div>
      </div>

      {/* Messages */}
      {error && <div className="message error-message">{error}</div>}
      {success && <div className="message success-message">{success}</div>}

      {/* HR Comments Section */}
      {comments.length > 0 && (
        <div className="comments-section">
          <h3>
            💬 HR Comments 
            {unreadCount > 0 && <span className="unread-badge">{unreadCount} new</span>}
          </h3>
          <div className="comments-list">
            {comments.map((comment) => (
              <div key={comment._id} className={`comment-item ${!comment.isRead ? 'unread' : ''}`}>
                <div className="comment-header">
                  <span className="comment-from">From: {comment.fromHRName}</span>
                  <span className="comment-date">{formatDate(comment.createdAt)}</span>
                </div>
                <p className="comment-text">{comment.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Profile Form */}
      <main className="dashboard-main">
        <div className="profile-form">
          {/* Personal Information */}
          <section className="form-section">
            <h2>Personal Information</h2>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="fullName">Full Name *</label>
                <input
                  type="text"
                  id="fullName"
                  value={formData.personalInfo.fullName}
                  onChange={(e) => handleInputChange('personalInfo', 'fullName', e.target.value)}
                  placeholder="Enter your full name"
                  disabled={!isEditable() || saving}
                />
              </div>
              <div className="form-group">
                <label htmlFor="dateOfBirth">Date of Birth</label>
                <input
                  type="date"
                  id="dateOfBirth"
                  value={formData.personalInfo.dateOfBirth}
                  onChange={(e) => handleInputChange('personalInfo', 'dateOfBirth', e.target.value)}
                  disabled={!isEditable() || saving}
                />
              </div>
              <div className="form-group">
                <label htmlFor="gender">Gender</label>
                <select
                  id="gender"
                  value={formData.personalInfo.gender}
                  onChange={(e) => handleInputChange('personalInfo', 'gender', e.target.value)}
                  disabled={!isEditable() || saving}
                >
                  <option value="">-- Select --</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone *</label>
                <input
                  type="tel"
                  id="phone"
                  value={formData.personalInfo.phone}
                  onChange={(e) => handleInputChange('personalInfo', 'phone', e.target.value)}
                  placeholder="Enter phone number"
                  disabled={!isEditable() || saving}
                />
              </div>
              <div className="form-group">
                <label htmlFor="email">Email *</label>
                <input
                  type="email"
                  id="email"
                  value={formData.personalInfo.email}
                  onChange={(e) => handleInputChange('personalInfo', 'email', e.target.value)}
                  placeholder="Enter email address"
                  disabled={!isEditable() || saving}
                />
              </div>
              <div className="form-group">
                <label htmlFor="emergencyContact">Emergency Contact</label>
                <input
                  type="tel"
                  id="emergencyContact"
                  value={formData.personalInfo.emergencyContact}
                  onChange={(e) => handleInputChange('personalInfo', 'emergencyContact', e.target.value)}
                  placeholder="Emergency contact number"
                  disabled={!isEditable() || saving}
                />
              </div>
              <div className="form-group full-width">
                <label htmlFor="address">Address</label>
                <textarea
                  id="address"
                  value={formData.personalInfo.address}
                  onChange={(e) => handleInputChange('personalInfo', 'address', e.target.value)}
                  placeholder="Enter your address"
                  rows="2"
                  disabled={!isEditable() || saving}
                />
              </div>
            </div>
          </section>

          {/* Professional Information */}
          <section className="form-section">
            <h2>Professional Information</h2>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="employeeId">Employee ID</label>
                <input
                  type="text"
                  id="employeeId"
                  value={formData.professionalInfo.employeeId}
                  onChange={(e) => handleInputChange('professionalInfo', 'employeeId', e.target.value)}
                  placeholder="Employee ID"
                  disabled={!isEditable() || saving}
                />
              </div>
              <div className="form-group">
                <label htmlFor="department">Department</label>
                <input
                  type="text"
                  id="department"
                  value={formData.professionalInfo.department}
                  onChange={(e) => handleInputChange('professionalInfo', 'department', e.target.value)}
                  placeholder="Department"
                  disabled={!isEditable() || saving}
                />
              </div>
              <div className="form-group">
                <label htmlFor="designation">Designation</label>
                <input
                  type="text"
                  id="designation"
                  value={formData.professionalInfo.designation}
                  onChange={(e) => handleInputChange('professionalInfo', 'designation', e.target.value)}
                  placeholder="Designation"
                  disabled={!isEditable() || saving}
                />
              </div>
              <div className="form-group">
                <label htmlFor="joiningDate">Joining Date</label>
                <input
                  type="date"
                  id="joiningDate"
                  value={formData.professionalInfo.joiningDate}
                  onChange={(e) => handleInputChange('professionalInfo', 'joiningDate', e.target.value)}
                  disabled={!isEditable() || saving}
                />
              </div>
            </div>
          </section>

          {/* Action Buttons */}
          {isEditable() && (
            <div className="form-actions">
              <button 
                className="save-btn"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? 'Saving...' : '💾 Save Changes'}
              </button>
              {canSubmit() && (
                <button 
                  className="submit-btn"
                  onClick={handleSubmitForVerification}
                  disabled={saving}
                >
                  {saving ? 'Submitting...' : '📤 Submit for Verification'}
                </button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default EmployeeDashboard;
