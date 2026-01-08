import EmployeeProfile from '../models/EmployeeProfile.js';
import VerificationComment from '../models/VerificationComment.js';
import { sendHRNotification } from '../utils/emailService.js';

// @desc    Get current employee's profile
// @route   GET /api/profile/me
// @access  Private (Employee only)
const getMyProfile = async (req, res) => {
  try {
    const profile = await EmployeeProfile.findOne({ userId: req.user._id })
      .populate({
        path: 'userId',
        select: 'role institute branch',
        populate: [
          { path: 'institute', select: 'name code' },
          { path: 'branch', select: 'name code' }
        ]
      })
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
    const isVerified = profile.verificationStatus.status === 'verified';
    const rndSections = [
      'professionalExperience', 'journalArticles', 'patents', 'books',
      'grants', 'consultancy', 'moocsCertifications', 'participations'
    ];

    // R&D items can be added even if verified
    const isRndUpdate = Object.keys(req.body).some(key => rndSections.includes(key));

    console.log('[DEBUG] Update Profile Request:');
    console.log('isVerified:', isVerified);
    console.log('isRndUpdate:', isRndUpdate);
    console.log('Request Keys:', Object.keys(req.body));
    console.log('RndSections:', rndSections);



    if (profile.verificationStatus.status === 'submitted') {
      return res.status(400).json({
        message: 'Profile is under review. Cannot make changes.'
      });
    }

    // All updateable sections (including R&D sections)
    const sections = [
      'basicInfo', 'familyInfo', 'identityInfo', 'contactInfo', 'addressInfo',
      'professionalInfo', 'salaryInfo', 'educationMatriculation', 'educationIntermediate',
      'educationUG', 'educationPG', 'educationPhD', 'certifications', 'academicOutput',
      'statutoryInfo', 'bankInfo', 'registrationIds', 'nomineeInfo',
      // R&D Sections
      'professionalExperience', 'journalArticles', 'patents', 'books',
      'grants', 'consultancy', 'moocsCertifications', 'participations',
      // Legacy fields for backward compatibility
      'personalInfo'
    ];

    // Array sections that should be replaced entirely (not merged)
    const arraySections = [
      'professionalExperience', 'journalArticles', 'patents', 'books',
      'grants', 'consultancy', 'moocsCertifications', 'participations',
      'educationUG', 'educationPG', 'educationPhD'
    ];

    let hasNewData = false;

    // Update each section if provided in request body
    sections.forEach(section => {
      if (req.body[section] !== undefined) {
        // If verified, restrict updates to R&D sections only
        if (isVerified && !rndSections.includes(section)) {
          return; // Skip non-R&D updates
        }

        // Arrays should be replaced entirely, but we need to preserve verification status of existing items
        if (arraySections.includes(section)) {
          // For R&D sections, prevent modifying verified items and detect new ones
          if (rndSections.includes(section) && isVerified) {
            const oldItems = profile[section] || [];
            const newItems = req.body[section] || [];

            // Check if any new item is added
            if (newItems.length > oldItems.length) {
              hasNewData = true;
            }

            // Map to preserve verification status of existing items
            const processedItems = newItems.map(newItem => {
              if (newItem._id) {
                const oldItem = oldItems.find(i => i._id.toString() === newItem._id.toString());
                // If item existed and was verified, force it to remain verified
                if (oldItem && oldItem.verificationStatus === 'verified') {
                  return { ...newItem, verificationStatus: 'verified' };
                }
              }
              return { ...newItem, verificationStatus: 'pending' };
            });
            profile[section] = processedItems;
          } else {
            profile[section] = req.body[section];
          }
        } else {
          // Objects should be merged
          const updatedSection = {
            ...profile[section]?.toObject?.() || profile[section] || {},
            ...req.body[section]
          };

          // Protect HR-managed fields from employee updates
          if (section === 'basicInfo' && profile[section]?.empId) {
            // Preserve HR-assigned Employee ID
            updatedSection.empId = profile[section].empId;
          }
          if (section === 'professionalInfo') {
            // Preserve HR-assigned DOJ fields
            if (profile[section]?.doj) {
              updatedSection.doj = profile[section].doj;
            }
            if (profile[section]?.physicalDoj) {
              updatedSection.physicalDoj = profile[section].physicalDoj;
            }
          }

          profile[section] = updatedSection;
        }
      }
    });

    // If new R&D data was added to a verified profile, we NO LONGER set status to submitted automatically.
    // The user must manually click "Get Verified" to submit the pending items.
    /*
    if (isVerified && hasNewData) {
      profile.verificationStatus.status = 'submitted';
      profile.verificationStatus.lastSubmittedAt = new Date();
    }
    */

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

    // Check if already verified, but allow if there are new pending R&D items
    if (profile.verificationStatus.status === 'verified') {
      const rndSections = [
        'journalArticles', 'patents', 'books', 'grants',
        'consultancy', 'moocsCertifications', 'participations'
      ];

      const hasPendingItems = rndSections.some(section => {
        return profile[section] && profile[section].some(item => item.verificationStatus === 'pending');
      });

      if (!hasPendingItems) {
        return res.status(400).json({ message: 'Profile is already verified and has no new items' });
      }
      // If has pending items, proceed to set status to submitted
    }

    // Check if already submitted
    if (profile.verificationStatus.status === 'submitted') {
      return res.status(400).json({ message: 'Profile is already submitted for verification' });
    }

    // Validate required fields before submission
    const missingFields = [];

    // Check basic info
    if (!profile.basicInfo?.name?.trim()) {
      missingFields.push('First Name');
    }

    // Check contact info
    if (!profile.contactInfo?.mobile?.trim()) {
      missingFields.push('Mobile');
    }
    if (!profile.contactInfo?.personalEmail?.trim()) {
      missingFields.push('Personal Email');
    }

    // Legacy check - also check personalInfo for backward compatibility
    if (missingFields.length > 0 && profile.personalInfo) {
      if (profile.personalInfo.fullName?.trim()) {
        const idx = missingFields.indexOf('First Name');
        if (idx > -1) missingFields.splice(idx, 1);
      }
      if (profile.personalInfo.phone?.trim()) {
        const idx = missingFields.indexOf('Mobile');
        if (idx > -1) missingFields.splice(idx, 1);
      }
      if (profile.personalInfo.email?.trim()) {
        const idx = missingFields.indexOf('Personal Email');
        if (idx > -1) missingFields.splice(idx, 1);
      }
    }

    if (missingFields.length > 0) {
      return res.status(400).json({
        message: `Please fill in required fields: ${missingFields.join(', ')}`
      });
    }

    profile.verificationStatus.status = 'submitted';
    profile.verificationStatus.lastSubmittedAt = new Date();
    await profile.save();

    // Send email notification to HR
    try {
      const emailData = {
        empId: profile.basicInfo?.empId,
        fullName: `${profile.basicInfo?.name} ${profile.basicInfo?.surname}`.trim(),
        department: profile.professionalInfo?.departmentName || profile.professionalInfo?.workingDepartment,
        designation: profile.professionalInfo?.designation || profile.professionalInfo?.workingDesignation,
        email: profile.contactInfo?.officialEmail || profile.contactInfo?.personalEmail,
        phone: profile.contactInfo?.mobile,
        dateOfJoining: profile.professionalInfo?.doj
      };

      await sendHRNotification(emailData);
    } catch (emailError) {
      console.error('Failed to send HR notification email:', emailError);
      // Proceed without failing the request
    }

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
