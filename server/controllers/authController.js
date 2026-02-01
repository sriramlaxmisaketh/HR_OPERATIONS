import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import HRProfile from '../models/HRProfile.js';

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

export { loginUser, getUserProfile, updatePassword };
