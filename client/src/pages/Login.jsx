import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import './Login.css';

const Login = () => {
  const navigate = useNavigate();

  // Redirect if already logged in (prevents back button from showing login)
  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    if (token && user.role) {
      // User is already authenticated, redirect to their dashboard
      if (user.role === 'HR') {
        navigate('/hr-dashboard', { replace: true });
      } else if (user.role === 'HOD') {
        navigate('/hod-dashboard', { replace: true });
      } else {
        navigate('/employee-dashboard', { replace: true });
      }
    }
  }, [navigate]);

  // Form state - simplified, using Employee ID for login
  const [formData, setFormData] = useState({
    employeeId: '',
    password: ''
  });

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Institute toggle state (GNI or GNU)
  const [selectedInstitute, setSelectedInstitute] = useState('GNI');

  // Transition state for institute switching
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [displayedInstitute, setDisplayedInstitute] = useState('GNI');

  // Institute configurations
  const instituteConfig = {
    GNI: {
      name: 'Guru Nanak Institutions',
      shortName: 'GNI',
      logo: '/logo.png',
      building: '/college.png',
      tagline: 'Excellence in Technical Education',
      description: 'Streamline your HR operations with our comprehensive management solution',
      color: 'gni',
      features: [
        'Easy Leave Management',
        'Attendance Tracking',
        'Performance Reports'
      ]
    },
    GNU: {
      name: 'Guru Nanak University',
      shortName: 'GNU',
      logo: '/gnu-logo.png',
      building: '/gnu-building.png',
      tagline: 'Shaping Future Leaders',
      description: 'Empowering education through innovative HR solutions and excellent administration',
      color: 'gnu',
      features: [
        'Faculty Management',
        'Research Tracking',
        'Academic Excellence'
      ]
    }
  };

  // Handle institute switch with loader transition
  const handleInstituteSwitch = (institute) => {
    if (institute === selectedInstitute || isTransitioning) return;

    setIsTransitioning(true);
    setSelectedInstitute(institute);

    // Smooth transition with loader
    setTimeout(() => {
      setDisplayedInstitute(institute);
      setTimeout(() => {
        setIsTransitioning(false);
      }, 400);
    }, 600);
  };

  // Get current institute config
  const currentConfig = instituteConfig[displayedInstitute];

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
    setSuccess('');
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation - Employee ID and password needed
    if (!formData.employeeId.trim()) {
      setError('Employee ID is required');
      return;
    }
    if (!formData.password) {
      setError('Password is required');
      return;
    }

    setLoading(true);

    try {
      // Use employeeId for authentication (case-insensitive)
      const response = await authAPI.login({
        employeeId: formData.employeeId.trim(),
        password: formData.password
      });

      // Store token and user data (role comes from server)
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data));

      setSuccess('Login successful! Redirecting...');

      // Redirect after short delay
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1500);

    } catch (err) {
      const message = err.response?.data?.message || 'Login failed. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`login-page ${displayedInstitute.toLowerCase()}-theme`}>
      {/* Full screen transition loader */}
      {isTransitioning && (
        <div className="institute-transition-overlay">
          <div className="transition-loader">
            <div className="loader-ring"></div>
            <div className="loader-ring"></div>
            <div className="loader-ring"></div>
            <div className="loader-logo">
              <img
                src={instituteConfig[selectedInstitute].logo}
                alt={selectedInstitute}
              />
            </div>
            <p className="loader-text">
              Switching to {instituteConfig[selectedInstitute].name}...
            </p>
          </div>
        </div>
      )}

      {/* Left Side - College Image (Desktop Only) */}
      <div className={`login-image-section ${isTransitioning ? 'transitioning' : ''}`}>
        <div className={`image-overlay ${displayedInstitute.toLowerCase()}-overlay`}></div>
        <img
          src={currentConfig.building}
          alt={`${currentConfig.name} Campus`}
          className="college-image"
          key={currentConfig.building}
        />
        <div className="image-content">
          <div className="image-logo">
            <img src={currentConfig.logo} alt={`${currentConfig.shortName} Logo`} />
          </div>
          <h2>Welcome to</h2>
          <h1>{currentConfig.name}</h1>
          <p className="institute-tagline">{currentConfig.tagline}</p>
          <p>{currentConfig.description}</p>
          <div className="image-features">
            {currentConfig.features.map((feature, index) => (
              <div className="feature-item" key={index}>
                <span className="feature-icon">✓</span>
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className={`login-form-section ${displayedInstitute.toLowerCase()}-form-section`}>
        <div className="login-container">
          <div className={`login-card ${displayedInstitute.toLowerCase()}-card`}>
            {/* Header */}
            <div className={`login-header ${displayedInstitute.toLowerCase()}-header`}>
              <div className="logo-container">
                <img
                  src={currentConfig.logo}
                  alt={`${currentConfig.shortName} Logo`}
                  className={isTransitioning ? 'logo-transitioning' : ''}
                />
              </div>
              <h1>{currentConfig.name}</h1>
              <p className="header-subtitle">Employee Management System</p>
              <p className="header-tagline">{currentConfig.tagline}</p>
            </div>

            {/* Form */}
            <form className="login-form" onSubmit={handleSubmit}>
              {/* Error Message */}
              {error && (
                <div className="message error">
                  <span className="message-icon">⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div className="message success">
                  <span className="message-icon">✓</span>
                  <span>{success}</span>
                </div>
              )}

              {/* Institute Pill Buttons */}
              <div className="institute-pills">
                <button
                  type="button"
                  className={`institute-pill gni-pill ${selectedInstitute === 'GNI' ? 'active' : ''}`}
                  onClick={() => handleInstituteSwitch('GNI')}
                  disabled={isTransitioning}
                >
                  <span className="pill-icon">🏛️</span>
                  GNI
                </button>
                <button
                  type="button"
                  className={`institute-pill gnu-pill ${selectedInstitute === 'GNU' ? 'active' : ''}`}
                  onClick={() => handleInstituteSwitch('GNU')}
                  disabled={isTransitioning}
                >
                  <span className="pill-icon">🎓</span>
                  GNU
                </button>
              </div>

              {/* Employee ID */}
              <div className="form-group">
                <label htmlFor="employeeId">
                  Employee ID <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    id="employeeId"
                    name="employeeId"
                    className="form-input"
                    placeholder="Enter your Employee ID (e.g., EMP001)"
                    value={formData.employeeId}
                    onChange={handleChange}
                    autoComplete="username"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="form-group">
                <label htmlFor="password">
                  Password <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <input
                    type="password"
                    id="password"
                    name="password"
                    className="form-input"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    disabled={loading}
                  />
                </div>
                <div className="forgot-password-link">
                  <Link to="/forgot-password">Forgot Password?</Link>
                </div>
              </div>

              {/* Role selection removed - role is automatically determined from database */}


              {/* Submit Button */}
              <button
                type="submit"
                className="submit-btn"
                disabled={loading}
              >
                {loading && <span className="loading-spinner"></span>}
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            {/* Footer */}
            <div className="login-footer">
              <p>© 2024 Employee Management System. All rights reserved.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
