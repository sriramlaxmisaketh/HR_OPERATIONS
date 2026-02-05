import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import './ForgotPassword.css';

const ForgotPassword = () => {
  const navigate = useNavigate();
  
  // Step management: 1 = Enter Email, 2 = Enter OTP, 3 = Reset Password, 4 = Success
  const [step, setStep] = useState(1);
  
  // Form data
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  
  // UI states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // OTP Timer
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes in seconds
  const [canResend, setCanResend] = useState(false);
  
  // OTP input refs
  const otpRefs = [useRef(), useRef(), useRef(), useRef()];
  
  // Institute theme (matching login page)
  const [selectedInstitute, setSelectedInstitute] = useState('GNI');
  
  // Timer effect
  useEffect(() => {
    let timer;
    if (step === 2 && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, timeLeft]);
  
  // Format time for display
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  // Handle OTP input
  const handleOtpChange = (index, value) => {
    if (value.length > 1) {
      value = value.slice(-1);
    }
    
    if (!/^\d*$/.test(value)) return;
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError('');
    
    // Auto-focus next input
    if (value && index < 3) {
      otpRefs[index + 1].current?.focus();
    }
  };
  
  // Handle OTP backspace
  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };
  
  // Handle OTP paste
  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 4);
    if (/^\d{4}$/.test(pastedData)) {
      setOtp(pastedData.split(''));
      otpRefs[3].current?.focus();
    }
  };
  
  // Calculate password strength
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
  
  const passwordStrength = getPasswordStrength(newPassword);
  
  // Step 1: Send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!email.trim()) {
      setError('Please enter your registered email address');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await authAPI.forgotPassword(email.trim());
      if (response.data.success) {
        setSuccess('OTP sent successfully!');
        setTimeLeft(600);
        setCanResend(false);
        setTimeout(() => {
          setSuccess('');
          setStep(2);
        }, 1000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    
    const otpString = otp.join('');
    if (otpString.length !== 4) {
      setError('Please enter the complete 4-digit OTP');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await authAPI.verifyOtp(email, otpString);
      if (response.data.success) {
        setResetToken(response.data.resetToken);
        setSuccess('OTP verified!');
        setTimeout(() => {
          setSuccess('');
          setStep(3);
        }, 1000);
      }
    } catch (err) {
      if (err.response?.data?.expired) {
        setError('Too many attempts. Please request a new OTP.');
        setCanResend(true);
        setTimeLeft(0);
      } else {
        setError(err.response?.data?.message || 'Invalid OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };
  
  // Resend OTP
  const handleResendOtp = async () => {
    setError('');
    setOtp(['', '', '', '']);
    setLoading(true);
    
    try {
      const response = await authAPI.forgotPassword(email);
      if (response.data.success) {
        setTimeLeft(600);
        setCanResend(false);
        setSuccess('New OTP sent successfully!');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend OTP.');
    } finally {
      setLoading(false);
    }
  };
  
  // Step 3: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!newPassword) {
      setError('Please enter a new password');
      return;
    }
    
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await authAPI.resetPassword(resetToken, newPassword);
      if (response.data.success) {
        setStep(4);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  // Redirect to login
  const handleGoToLogin = () => {
    navigate('/login');
  };
  
  return (
    <div className={`forgot-password-page ${selectedInstitute.toLowerCase()}-theme`}>
      {/* Background */}
      <div className="fp-background">
        <div className="fp-gradient-orb fp-orb-1"></div>
        <div className="fp-gradient-orb fp-orb-2"></div>
        <div className="fp-gradient-orb fp-orb-3"></div>
      </div>
      
      <div className="fp-container">
        {/* Header */}
        <div className="fp-header">
          <div className="fp-logo">
            <img src="/logo.png" alt="GNI Logo" />
          </div>
          <h1>Password Recovery</h1>
          <p>Guru Nanak Institutions HR Portal</p>
        </div>
        
        {/* Progress Steps */}
        <div className="fp-progress">
          <div className={`fp-progress-step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
            <div className="fp-step-circle">
              {step > 1 ? '✓' : '1'}
            </div>
            <span>Email</span>
          </div>
          <div className="fp-progress-line"></div>
          <div className={`fp-progress-step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
            <div className="fp-step-circle">
              {step > 2 ? '✓' : '2'}
            </div>
            <span>Verify</span>
          </div>
          <div className="fp-progress-line"></div>
          <div className={`fp-progress-step ${step >= 3 ? 'active' : ''} ${step > 3 ? 'completed' : ''}`}>
            <div className="fp-step-circle">
              {step > 3 ? '✓' : '3'}
            </div>
            <span>Reset</span>
          </div>
        </div>
        
        {/* Step 1: Enter Email */}
        {step === 1 && (
          <div className="fp-dialog fp-dialog-enter">
            <div className="fp-dialog-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
            </div>
            <h2>Enter Your Email</h2>
            <p>We'll send a 4-digit OTP to your registered email address</p>
            
            {error && <div className="fp-message fp-error">{error}</div>}
            {success && <div className="fp-message fp-success">{success}</div>}
            
            <form onSubmit={handleSendOtp}>
              <div className="fp-input-group">
                <label>Registered Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  placeholder="Enter your email address"
                  disabled={loading}
                  autoFocus
                />
              </div>
              
              <button type="submit" className="fp-btn fp-btn-primary" disabled={loading}>
                {loading ? (
                  <>
                    <span className="fp-spinner"></span>
                    Sending OTP...
                  </>
                ) : (
                  <>Send OTP</>
                )}
              </button>
            </form>
            
            <div className="fp-back-link">
              <Link to="/login">← Back to Login</Link>
            </div>
          </div>
        )}
        
        {/* Step 2: Enter OTP */}
        {step === 2 && (
          <div className="fp-dialog fp-dialog-enter">
            <div className="fp-dialog-icon fp-icon-lock">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
            <h2>Enter OTP</h2>
            <p>We've sent a 4-digit code to <strong>{email}</strong></p>
            
            {error && <div className="fp-message fp-error">{error}</div>}
            {success && <div className="fp-message fp-success">{success}</div>}
            
            <form onSubmit={handleVerifyOtp}>
              <div className="fp-otp-container">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={otpRefs[index]}
                    type="text"
                    inputMode="numeric"
                    maxLength="1"
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    onPaste={index === 0 ? handleOtpPaste : undefined}
                    className="fp-otp-input"
                    disabled={loading}
                    autoFocus={index === 0}
                  />
                ))}
              </div>
              
              <div className="fp-timer">
                {timeLeft > 0 ? (
                  <span className="fp-timer-active">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    Expires in {formatTime(timeLeft)}
                  </span>
                ) : (
                  <span className="fp-timer-expired">OTP has expired</span>
                )}
              </div>
              
              <button type="submit" className="fp-btn fp-btn-primary" disabled={loading || otp.join('').length !== 4}>
                {loading ? (
                  <>
                    <span className="fp-spinner"></span>
                    Verifying...
                  </>
                ) : (
                  <>Verify OTP</>
                )}
              </button>
              
              <button 
                type="button" 
                className="fp-btn fp-btn-secondary"
                onClick={handleResendOtp}
                disabled={loading || (!canResend && timeLeft > 0)}
              >
                {canResend || timeLeft === 0 ? 'Resend OTP' : `Resend in ${formatTime(timeLeft)}`}
              </button>
            </form>
            
            <div className="fp-back-link">
              <button type="button" onClick={() => setStep(1)}>← Change Email</button>
            </div>
          </div>
        )}
        
        {/* Step 3: Reset Password */}
        {step === 3 && (
          <div className="fp-dialog fp-dialog-enter">
            <div className="fp-dialog-icon fp-icon-key">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
              </svg>
            </div>
            <h2>Create New Password</h2>
            <p>Choose a strong password for your account</p>
            
            {error && <div className="fp-message fp-error">{error}</div>}
            
            <form onSubmit={handleResetPassword}>
              <div className="fp-input-group">
                <label>New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => { setNewPassword(e.target.value); setError(''); }}
                  placeholder="Enter new password"
                  disabled={loading}
                  autoFocus
                />
                {newPassword && (
                  <div className="fp-password-strength">
                    <div className="fp-strength-bar">
                      <div 
                        className="fp-strength-fill"
                        style={{ 
                          width: `${(passwordStrength.level / 5) * 100}%`,
                          backgroundColor: passwordStrength.color
                        }}
                      ></div>
                    </div>
                    <span style={{ color: passwordStrength.color }}>{passwordStrength.text}</span>
                  </div>
                )}
              </div>
              
              <div className="fp-input-group">
                <label>Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
                  placeholder="Confirm new password"
                  disabled={loading}
                />
                {confirmPassword && newPassword && (
                  <div className={`fp-match-indicator ${newPassword === confirmPassword ? 'match' : 'no-match'}`}>
                    {newPassword === confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </div>
                )}
              </div>
              
              <button type="submit" className="fp-btn fp-btn-primary" disabled={loading}>
                {loading ? (
                  <>
                    <span className="fp-spinner"></span>
                    Resetting...
                  </>
                ) : (
                  <>Reset Password</>
                )}
              </button>
            </form>
          </div>
        )}
        
        {/* Step 4: Success */}
        {step === 4 && (
          <div className="fp-dialog fp-dialog-enter fp-success-dialog">
            <div className="fp-success-animation">
              <svg className="fp-checkmark" viewBox="0 0 52 52">
                <circle className="fp-checkmark-circle" cx="26" cy="26" r="25" fill="none"/>
                <path className="fp-checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
              </svg>
            </div>
            <h2>Password Reset Successful!</h2>
            <p>Your password has been changed successfully. You can now login with your new password.</p>
            
            <button className="fp-btn fp-btn-primary" onClick={handleGoToLogin}>
              Go to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
