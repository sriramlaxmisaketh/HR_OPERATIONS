import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import HRProfile from '../models/HRProfile.js';
import PasswordReset from '../models/PasswordReset.js';
import { sendPasswordResetOTP } from '../utils/emailService.js';

// Generate 4-digit OTP
const generateOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

// Generate reset token (short-lived JWT for password reset)
const generateResetToken = (email) => {
  return jwt.sign({ email, purpose: 'password-reset' }, process.env.JWT_SECRET, {
    expiresIn: '15m'
  });
};

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { employeeId, password } = req.body;

    // Validate required fields
    if (!employeeId || !password) {
      return res.status(400).json({ message: 'Please provide Employee ID and password' });
    }

    let user = null;
    let foundEmployeeId = '';

    // Helper to escape regex special characters
    const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedId = escapeRegex(employeeId.trim());

    // 1. Try to find by Employee ID in EmployeeProfile (for regular employees)
    const employeeProfile = await EmployeeProfile.findOne({
      'basicInfo.empId': { $regex: new RegExp(`^${escapedId}$`, 'i') }
    });

    if (employeeProfile) {
      user = await User.findById(employeeProfile.userId)
        .populate('branch', 'name code')
        .populate('institute', 'name code');
      foundEmployeeId = employeeProfile.basicInfo?.empId || '';
    }
    
    // 2. Try to find by Employee ID in HRProfile (for HR users)
    if (!user) {
      const hrProfile = await HRProfile.findOne({
        'professionalInfo.employeeId': { $regex: new RegExp(`^${escapedId}$`, 'i') }
      });
      
      if (hrProfile) {
        user = await User.findById(hrProfile.userId)
          .populate('branch', 'name code')
          .populate('institute', 'name code');
        foundEmployeeId = hrProfile.professionalInfo?.employeeId || '';
      }
    }

    // 3. Fallback: try to find by username (for backward compatibility)
    if (!user) {
      user = await User.findOne({ username: { $regex: new RegExp(`^${escapedId}$`, 'i') } })
        .populate('branch', 'name code')
        .populate('institute', 'name code');
      
      if (user) {
        // Check if this user has an EmployeeProfile or HRProfile with empId
        const empProfile = await EmployeeProfile.findOne({ userId: user._id });
        const hrProfile = await HRProfile.findOne({ userId: user._id });
        foundEmployeeId = empProfile?.basicInfo?.empId || hrProfile?.professionalInfo?.employeeId || '';
      }
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated. Please contact HR.' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Return user data with token
    res.json({
      _id: user._id,
      username: user.username,
      employeeId: foundEmployeeId,
      role: user.role,
      subRole: user.subRole || '',
      branch: user.branch,
      institute: user.institute,
      token: generateToken(user._id)
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('branch', 'name code')
      .populate('institute', 'name code');

    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: 'Please provide both current and new password' });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check current password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid current password' });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Update password error:', error);
    // enhance error message for schema validation errors
    if (error.name === 'ValidationError') {
        return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Send OTP for password reset
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Please provide your registered email address' });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      // Don't reveal if email exists or not for security
      return res.status(200).json({ 
        message: 'If this email is registered, you will receive an OTP shortly.',
        success: true
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(400).json({ message: 'This account is deactivated. Please contact HR.' });
    }

    // Generate 4-digit OTP
    const otp = generateOTP();

    // Invalidate any existing OTP for this email
    await PasswordReset.updateMany(
      { email: email.toLowerCase(), used: false },
      { $set: { used: true } }
    );

    // Create new OTP record
    await PasswordReset.create({
      email: email.toLowerCase(),
      otp: otp,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
    });

    // Send OTP via email
    await sendPasswordResetOTP({
      email: user.email,
      otp: otp,
      name: user.username
    });

    res.status(200).json({
      message: 'OTP has been sent to your registered email address.',
      success: true,
      email: email.toLowerCase() // Return for frontend use
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Failed to send OTP. Please try again.' });
  }
};

// @desc    Verify OTP and return reset token
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Please provide email and OTP' });
    }

    // Find valid OTP record
    const otpRecord = await PasswordReset.findOne({
      email: email.toLowerCase(),
      otp: otp,
      used: false,
      expiresAt: { $gt: new Date() }
    });

    if (!otpRecord) {
      // Increment attempts if record exists
      await PasswordReset.updateOne(
        { email: email.toLowerCase(), used: false },
        { $inc: { attempts: 1 } }
      );

      // Check if too many attempts
      const existingRecord = await PasswordReset.findOne({
        email: email.toLowerCase(),
        used: false
      });

      if (existingRecord && existingRecord.attempts >= 5) {
        await PasswordReset.updateOne(
          { _id: existingRecord._id },
          { $set: { used: true } }
        );
        return res.status(400).json({ 
          message: 'Too many incorrect attempts. Please request a new OTP.',
          expired: true
        });
      }

      return res.status(400).json({ message: 'Invalid or expired OTP. Please try again.' });
    }

    // Generate reset token
    const resetToken = generateResetToken(email.toLowerCase());

    // Mark OTP as used
    otpRecord.used = true;
    await otpRecord.save();

    res.status(200).json({
      message: 'OTP verified successfully',
      success: true,
      resetToken: resetToken
    });

  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ message: 'Failed to verify OTP. Please try again.' });
  }
};

// @desc    Reset password using reset token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res.status(400).json({ message: 'Please provide reset token and new password' });
    }

    // Validate password length
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    // Verify reset token
    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(400).json({ message: 'Invalid or expired reset token. Please request a new OTP.' });
    }

    if (decoded.purpose !== 'password-reset') {
      return res.status(400).json({ message: 'Invalid reset token' });
    }

    // Find user by email
    const user = await User.findOne({ email: decoded.email });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      message: 'Password has been reset successfully. You can now login with your new password.',
      success: true
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Failed to reset password. Please try again.' });
  }
};

// Generate 6-digit OTP for email change
const generateEmailOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// @desc    Send OTP for email change verification
// @route   POST /api/auth/send-email-otp
// @access  Private
const sendEmailChangeOTP = async (req, res) => {
  try {
    const { newEmail } = req.body;

    if (!newEmail) {
      return res.status(400).json({ message: 'Please provide the new email address' });
    }

    // Validate email format (supports modern TLDs like .technology, .education)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(newEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    // Check if new email is already in use by another user
    const existingUser = await User.findOne({ 
      email: newEmail.toLowerCase().trim(),
      _id: { $ne: req.user._id }
    });

    if (existingUser) {
      return res.status(400).json({ message: 'This email is already registered to another account' });
    }

    // Generate 6-digit OTP
    const otp = generateEmailOTP();

    // Invalidate any existing email change OTP for this user
    await PasswordReset.updateMany(
      { email: `email-change:${req.user._id}`, used: false },
      { $set: { used: true } }
    );

    // Create new OTP record (using special prefix to distinguish from password reset)
    await PasswordReset.create({
      email: `email-change:${req.user._id}`,
      otp: otp,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      // Store the new email in a temp field for verification
      targetEmail: newEmail.toLowerCase().trim()
    });

    // Import and use the email service
    const { sendEmailChangeOTP: sendOTPEmail } = await import('../utils/emailService.js');
    await sendOTPEmail({
      email: newEmail.toLowerCase().trim(),
      otp: otp,
      name: req.user.username
    });

    res.status(200).json({
      message: `Verification OTP sent to ${newEmail}`,
      success: true,
      email: newEmail.toLowerCase().trim()
    });

  } catch (error) {
    console.error('Send email change OTP error:', error);
    res.status(500).json({ message: 'Failed to send OTP. Please try again.' });
  }
};

// @desc    Verify OTP and change email
// @route   POST /api/auth/verify-email-change
// @access  Private
const verifyEmailChange = async (req, res) => {
  try {
    const { newEmail, otp } = req.body;

    if (!newEmail || !otp) {
      return res.status(400).json({ message: 'Please provide new email and OTP' });
    }

    // Find valid OTP record
    const otpRecord = await PasswordReset.findOne({
      email: `email-change:${req.user._id}`,
      otp: otp,
      used: false,
      expiresAt: { $gt: new Date() }
    });

    if (!otpRecord) {
      // Increment attempts if record exists
      await PasswordReset.updateOne(
        { email: `email-change:${req.user._id}`, used: false },
        { $inc: { attempts: 1 } }
      );

      // Check if too many attempts
      const existingRecord = await PasswordReset.findOne({
        email: `email-change:${req.user._id}`,
        used: false
      });

      if (existingRecord && existingRecord.attempts >= 5) {
        await PasswordReset.updateOne(
          { _id: existingRecord._id },
          { $set: { used: true } }
        );
        return res.status(400).json({ 
          message: 'Too many incorrect attempts. Please request a new OTP.',
          expired: true
        });
      }

      return res.status(400).json({ message: 'Invalid or expired OTP. Please try again.' });
    }

    // SECURITY: Validate that newEmail matches the targetEmail stored when OTP was sent
    // This prevents email substitution attacks where attacker sends OTP to email A
    // but submits verification with email B
    if (otpRecord.targetEmail && 
        otpRecord.targetEmail.toLowerCase().trim() !== newEmail.toLowerCase().trim()) {
      return res.status(400).json({ 
        message: 'Email mismatch. The email must match the one OTP was sent to.' 
      });
    }

    // Update User email
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const oldEmail = user.email;
    user.email = newEmail.toLowerCase().trim();
    await user.save();

    // Update HRProfile email if exists
    await HRProfile.updateOne(
      { userId: req.user._id },
      { $set: { 'personalInfo.email': newEmail.toLowerCase().trim() } }
    );

    // Update EmployeeProfile email if exists
    await EmployeeProfile.updateOne(
      { userId: req.user._id },
      { $set: { 'basicInfo.email': newEmail.toLowerCase().trim() } }
    );

    // Mark OTP as used
    otpRecord.used = true;
    await otpRecord.save();

    res.status(200).json({
      message: 'Email updated successfully!',
      success: true,
      oldEmail: oldEmail,
      newEmail: newEmail.toLowerCase().trim()
    });

  } catch (error) {
    console.error('Verify email change error:', error);
    res.status(500).json({ message: 'Failed to update email. Please try again.' });
  }
};

export { 
  loginUser, 
  getUserProfile, 
  updatePassword, 
  forgotPassword, 
  verifyOtp, 
  resetPassword,
  sendEmailChangeOTP,
  verifyEmailChange
};

