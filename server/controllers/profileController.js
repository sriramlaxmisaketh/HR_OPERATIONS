import EmployeeProfile from '../models/EmployeeProfile.js';
import VerificationComment from '../models/VerificationComment.js';

// @desc    Get current employee's profile
// @route   GET /api/profile/me
// @access  Private (Employee only)
const getMyProfile = async (req, res) => {
  try {
    const profile = await EmployeeProfile.findOne({ userId: req.user._id })
      .populate('verificationStatus.verifiedBy', 'username')
      .populate('createdBy', 'username');

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    res.json(profile);

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error while fetching profile' });
  }
};

// @desc    Update current employee's profile
// @route   PUT /api/profile/me
// @access  Private (Employee only)
const updateProfile = async (req, res) => {
  try {
    const profile = await EmployeeProfile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    // Check if profile is already verified
    if (profile.verificationStatus.status === 'verified') {
      return res.status(400).json({ 
        message: 'Cannot update verified profile. Contact HR for changes.' 
      });
    }

    const { personalInfo, professionalInfo } = req.body;

    // Update personal info
    if (personalInfo) {
      profile.personalInfo = {
        ...profile.personalInfo,
        ...personalInfo
      };
    }

    // Update professional info
    if (professionalInfo) {
      profile.professionalInfo = {
        ...profile.professionalInfo,
        ...professionalInfo
      };
    }

    // If coming back from needs_revision, keep it in pending_details until re-submitted
    if (profile.verificationStatus.status === 'needs_revision' || 
        profile.verificationStatus.status === 'submitted') {
      profile.verificationStatus.status = 'pending_details';
    }

    await profile.save();

    res.json({
      message: 'Profile updated successfully',
      profile
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error while updating profile' });
  }
};

// @desc    Submit profile for verification
// @route   POST /api/profile/submit
// @access  Private (Employee only)
const submitForVerification = async (req, res) => {
  try {
    const profile = await EmployeeProfile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    // Check if already verified
    if (profile.verificationStatus.status === 'verified') {
      return res.status(400).json({ message: 'Profile is already verified' });
    }

    // Check if already submitted
    if (profile.verificationStatus.status === 'submitted') {
      return res.status(400).json({ message: 'Profile is already submitted for verification' });
    }

    // Validate required fields before submission
    const { personalInfo, professionalInfo } = profile;
    const requiredPersonalFields = ['fullName', 'phone', 'email'];
    const missingFields = [];

    requiredPersonalFields.forEach(field => {
      if (!personalInfo[field] || !personalInfo[field].trim()) {
        missingFields.push(field);
      }
    });

    if (missingFields.length > 0) {
      return res.status(400).json({
        message: `Please fill in required fields: ${missingFields.join(', ')}`
      });
    }

    profile.verificationStatus.status = 'submitted';
    profile.verificationStatus.lastSubmittedAt = new Date();
    await profile.save();

    res.json({
      message: 'Profile submitted for verification',
      verificationStatus: profile.verificationStatus
    });

  } catch (error) {
    console.error('Submit for verification error:', error);
    res.status(500).json({ message: 'Server error while submitting profile' });
  }
};

// @desc    Get HR comments on profile
// @route   GET /api/profile/comments
// @access  Private (Employee only)
const getMyComments = async (req, res) => {
  try {
    const profile = await EmployeeProfile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    const comments = await VerificationComment.find({ employeeProfile: profile._id })
      .sort({ createdAt: -1 });

    // Mark unread comments as read
    await VerificationComment.updateMany(
      { employeeProfile: profile._id, isRead: false },
      { isRead: true }
    );

    res.json(comments);

  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ message: 'Server error while fetching comments' });
  }
};

// @desc    Get unread comments count
// @route   GET /api/profile/comments/unread
// @access  Private (Employee only)
const getUnreadCommentsCount = async (req, res) => {
  try {
    const profile = await EmployeeProfile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    const count = await VerificationComment.countDocuments({ 
      employeeProfile: profile._id, 
      isRead: false 
    });

    res.json({ unreadCount: count });

  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ message: 'Server error while fetching unread count' });
  }
};

export {
  getMyProfile,
  updateProfile,
  submitForVerification,
  getMyComments,
  getUnreadCommentsCount
};
