import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import TeachingAppraisal from '../models/TeachingAppraisal.js';
import VerificationComment from '../models/VerificationComment.js';

// @desc    Get HOD dashboard statistics
// @route   GET /api/hod/dashboard
// @access  Private (HOD only)
const getDashboardStats = async (req, res) => {
  try {
    const hodBranch = req.user.branch;
    const hodInstitute = req.user.institute;

    if (!hodBranch) {
      return res.status(400).json({ message: 'HOD must be assigned to a branch' });
    }

    // Get all faculty in HOD's branch
    const facultyUsers = await User.find({
      branch: hodBranch,
      institute: hodInstitute,
      role: { $in: ['Employee', 'HOD'] },
      isActive: true
    }).select('_id');

    const facultyIds = facultyUsers.map(u => u._id);

    // Get faculty profiles with their verification status
    const profiles = await EmployeeProfile.find({
      userId: { $in: facultyIds }
    });

    // Count statistics
    const totalFaculty = facultyUsers.length;
    const verifiedProfiles = profiles.filter(p => p.verificationStatus?.status === 'verified').length;
    const pendingProfiles = profiles.filter(p => p.verificationStatus?.status === 'submitted').length;
    const needsRevisionProfiles = profiles.filter(p => p.verificationStatus?.status === 'needs_revision').length;
    const pendingDetailsProfiles = profiles.filter(p => p.verificationStatus?.status === 'pending_details').length;

    // Get appraisals awaiting HOD review
    const pendingAppraisals = await TeachingAppraisal.countDocuments({
      userId: { $in: facultyIds },
      status: 'submitted'
    });

    // Get recently submitted appraisals
    const recentAppraisals = await TeachingAppraisal.find({
      userId: { $in: facultyIds },
      status: 'submitted'
    })
      .populate({
        path: 'userId',
        select: 'username'
      })
      .populate({
        path: 'employeeId',
        select: 'basicInfo.empId personalInfo.fullName'
      })
      .sort({ submittedAt: -1 })
      .limit(5);

    // Get recent profile submissions
    const recentSubmissions = await EmployeeProfile.find({
      userId: { $in: facultyIds },
      'verificationStatus.status': 'submitted'
    })
      .populate('userId', 'username')
      .sort({ 'verificationStatus.lastSubmittedAt': -1 })
      .limit(5);

    res.json({
      stats: {
        totalFaculty,
        verifiedProfiles,
        pendingProfiles,
        needsRevisionProfiles,
        pendingDetailsProfiles,
        pendingAppraisals
      },
      recentAppraisals,
      recentSubmissions
    });

  } catch (error) {
    console.error('HOD Dashboard Stats error:', error);
    res.status(500).json({ message: 'Server error while fetching dashboard stats' });
  }
};

// @desc    Get all faculty in HOD's department
// @route   GET /api/hod/faculty
// @access  Private (HOD only)
const getDepartmentFaculty = async (req, res) => {
  try {
    const hodBranch = req.user.branch;
    const hodInstitute = req.user.institute;
    const { search, status, employeeType, designation, page = 1, limit = 20 } = req.query;

    if (!hodBranch) {
      return res.status(400).json({ message: 'HOD must be assigned to a branch' });
    }

    // Build query for faculty in HOD's branch
    const userQuery = {
      branch: hodBranch,
      institute: hodInstitute,
      role: { $in: ['Employee', 'HOD'] },
      isActive: true
    };

    // Apply search filter
    if (search) {
      userQuery.username = { $regex: search, $options: 'i' };
    }

    // Get faculty users
    const facultyUsers = await User.find(userQuery)
      .select('-password')
      .populate('branch', 'name code')
      .populate('institute', 'name code')
      .sort({ username: 1 });

    // Get profiles for each faculty member
    const facultyWithProfiles = await Promise.all(
      facultyUsers.map(async (faculty) => {
        const profile = await EmployeeProfile.findOne({ userId: faculty._id })
          .select('basicInfo personalInfo professionalInfo verificationStatus');

        // Apply status filter
        if (status && profile?.verificationStatus?.status !== status) {
          return null;
        }

        // Apply employee type filter
        if (employeeType && profile?.professionalInfo?.employeeCategory !== employeeType) {
          return null;
        }

        // Apply designation filter
        if (designation && profile?.professionalInfo?.designation !== designation) {
          return null;
        }

        return {
          ...faculty.toObject(),
          profile: profile ? {
            empId: profile.basicInfo?.empId,
            fullName: profile.personalInfo?.fullName,
            designation: profile.professionalInfo?.designation,
            doj: profile.professionalInfo?.doj,
            verificationStatus: profile.verificationStatus
          } : null
        };
      })
    );

    // Filter out nulls (filtered by status/type/designation)
    const filteredFaculty = facultyWithProfiles.filter(f => f !== null);

    // Apply pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const paginatedFaculty = filteredFaculty.slice(skip, skip + parseInt(limit));

    res.json({
      faculty: paginatedFaculty,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(filteredFaculty.length / parseInt(limit)),
        totalItems: filteredFaculty.length,
        itemsPerPage: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get Department Faculty error:', error);
    res.status(500).json({ message: 'Server error while fetching faculty' });
  }
};

// @desc    Get single faculty member profile (HOD can view)
// @route   GET /api/hod/faculty/:id
// @access  Private (HOD only)
const getFacultyById = async (req, res) => {
  try {
    const { id } = req.params;
    const hodBranch = req.user.branch;
    const hodInstitute = req.user.institute;

    // Verify the faculty belongs to HOD's branch
    const facultyUser = await User.findOne({
      _id: id,
      branch: hodBranch,
      institute: hodInstitute
    })
      .select('-password')
      .populate('branch', 'name code')
      .populate('institute', 'name code');

    if (!facultyUser) {
      return res.status(404).json({ message: 'Faculty not found in your department' });
    }

    // Get full profile
    const profile = await EmployeeProfile.findOne({ userId: id })
      .populate('createdBy', 'username')
      .populate('verificationStatus.verifiedBy', 'username');

    // Get verification comments
    const comments = profile ? await VerificationComment.find({ employeeProfile: profile._id })
      .sort({ createdAt: -1 }) : [];

    res.json({
      user: facultyUser,
      profile,
      comments
    });

  } catch (error) {
    console.error('Get Faculty By ID error:', error);
    res.status(500).json({ message: 'Server error while fetching faculty profile' });
  }
};

// @desc    Update faculty profile (HOD can edit)
// @route   PUT /api/hod/faculty/:id/profile
// @access  Private (HOD only)
const updateFacultyProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const hodBranch = req.user.branch;
    const hodInstitute = req.user.institute;

    // Verify the faculty belongs to HOD's branch
    const facultyUser = await User.findOne({
      _id: id,
      branch: hodBranch,
      institute: hodInstitute
    });

    if (!facultyUser) {
      return res.status(404).json({ message: 'Faculty not found in your department' });
    }

    const profile = await EmployeeProfile.findOne({ userId: id });
    if (!profile) {
      return res.status(404).json({ message: 'Faculty profile not found' });
    }

    // All updateable sections (same as HR)
    const sections = [
      'basicInfo', 'familyInfo', 'identityInfo', 'contactInfo', 'addressInfo',
      'professionalInfo', 'salaryInfo', 'educationMatriculation', 'educationIntermediate',
      'educationUG', 'educationPG', 'educationPhD', 'certifications', 'academicOutput',
      'statutoryInfo', 'bankInfo', 'registrationIds', 'nomineeInfo',
      'professionalExperience', 'journalArticles', 'patents', 'books',
      'grants', 'consultancy', 'moocsCertifications', 'participations',
      'personalInfo'
    ];

    // Array sections that should be replaced entirely
    const arraySections = [
      'professionalExperience', 'journalArticles', 'patents', 'books',
      'grants', 'consultancy', 'moocsCertifications', 'participations',
      'educationUG', 'educationPG', 'educationPhD'
    ];

    // Update each section if provided
    sections.forEach(section => {
      if (req.body[section] !== undefined) {
        if (arraySections.includes(section)) {
          profile[section] = req.body[section];
        } else {
          const updatedSection = {
            ...profile[section]?.toObject?.() || profile[section] || {},
            ...req.body[section]
          };
          profile[section] = updatedSection;
        }
      }
    });

    await profile.save();

    res.json({
      message: 'Faculty profile updated successfully by HOD',
      profile
    });

  } catch (error) {
    console.error('HOD Update Faculty Profile error:', error);
    res.status(500).json({ message: 'Server error while updating faculty profile' });
  }
};

// @desc    Get appraisals for review
// @route   GET /api/hod/appraisals
// @access  Private (HOD only)
const getAppraisalsForReview = async (req, res) => {
  try {
    const hodBranch = req.user.branch;
    const hodInstitute = req.user.institute;
    const { status, academicYear, employeeType, designation, page = 1, limit = 20 } = req.query;

    if (!hodBranch) {
      return res.status(400).json({ message: 'HOD must be assigned to a branch' });
    }

    // Get all faculty in HOD's branch
    const facultyUsers = await User.find({
      branch: hodBranch,
      institute: hodInstitute,
      role: { $in: ['Employee', 'HOD'] },
      isActive: true
    }).select('_id');

    let facultyIds = facultyUsers.map(u => u._id);

    // Apply Profile Filters (Employee Type & Designation)
    if (employeeType || designation) {
      const profileQuery = { userId: { $in: facultyIds } };
      
      if (employeeType) {
        profileQuery['professionalInfo.employeeCategory'] = employeeType;
      }
      
      if (designation) {
        profileQuery['professionalInfo.designation'] = designation;
      }

      const matchingProfiles = await EmployeeProfile.find(profileQuery).select('userId');
      facultyIds = matchingProfiles.map(p => p.userId);
    }

    // Build appraisal query
    const appraisalQuery = {
      userId: { $in: facultyIds }
    };

    // Filter by status
    if (status && status !== 'all') {
      appraisalQuery.status = status;
    } else if (!status) {
      // By default show submitted and under_review if no status specified AND not explicitly 'all'
      appraisalQuery.status = { $in: ['submitted', 'under_review'] };
    }

    // Filter by academic year
    if (academicYear) {
      appraisalQuery.academicYear = academicYear;
    }

    // Get total count
    const totalCount = await TeachingAppraisal.countDocuments(appraisalQuery);

    // Get appraisals with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const appraisals = await TeachingAppraisal.find(appraisalQuery)
      .populate({
        path: 'userId',
        select: 'username'
      })
      .populate({
        path: 'employeeId',
        select: 'basicInfo.empId personalInfo.fullName professionalInfo.designation'
      })
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      appraisals,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalItems: totalCount,
        itemsPerPage: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get Appraisals For Review error:', error);
    res.status(500).json({ message: 'Server error while fetching appraisals' });
  }
};

// @desc    Get single appraisal for review
// @route   GET /api/hod/appraisals/:id
// @access  Private (HOD only)
const getAppraisalById = async (req, res) => {
  try {
    const { id } = req.params;
    const hodBranch = req.user.branch;
    const hodInstitute = req.user.institute;

    const appraisal = await TeachingAppraisal.findById(id)
      .populate({
        path: 'userId',
        select: 'username branch institute',
        populate: [
          { path: 'branch', select: 'name code' },
          { path: 'institute', select: 'name code' }
        ]
      })
      .populate({
        path: 'employeeId',
        select: 'basicInfo personalInfo professionalInfo'
      })
      .populate('reviewedBy', 'username')
      .populate('unlockedBy', 'username');

    if (!appraisal) {
      return res.status(404).json({ message: 'Appraisal not found' });
    }

    // Verify the appraisal belongs to a faculty in HOD's branch
    if (!appraisal.userId?.branch?._id.equals(hodBranch) ||
        !appraisal.userId?.institute?._id.equals(hodInstitute)) {
      return res.status(403).json({ message: 'You can only review appraisals from your department' });
    }

    res.json(appraisal);

  } catch (error) {
    console.error('Get Appraisal By ID error:', error);
    res.status(500).json({ message: 'Server error while fetching appraisal' });
  }
};

// @desc    Review and update appraisal
// @route   PUT /api/hod/appraisals/:id/review
// @access  Private (HOD only)
const reviewAppraisal = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, comments, sectionAAuthorityPoints, sectionBAuthorityPoints } = req.body;
    const hodBranch = req.user.branch;
    const hodInstitute = req.user.institute;

    if (!action || !['approve', 'request_revision', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action. Use: approve, request_revision, or reject' });
    }

    const appraisal = await TeachingAppraisal.findById(id)
      .populate({
        path: 'userId',
        select: 'branch institute'
      });

    if (!appraisal) {
      return res.status(404).json({ message: 'Appraisal not found' });
    }

    // Verify the appraisal belongs to a faculty in HOD's branch
    if (!appraisal.userId?.branch?.equals(hodBranch) ||
        !appraisal.userId?.institute?.equals(hodInstitute)) {
      return res.status(403).json({ message: 'You can only review appraisals from your department' });
    }

    // Update authority points if provided
    if (sectionAAuthorityPoints && Array.isArray(sectionAAuthorityPoints)) {
      sectionAAuthorityPoints.forEach((points, index) => {
        if (appraisal.sectionA[index]) {
          appraisal.sectionA[index].creditPointsAuthority = points;
        }
      });
    }

    if (sectionBAuthorityPoints && Array.isArray(sectionBAuthorityPoints)) {
      sectionBAuthorityPoints.forEach((points, index) => {
        if (appraisal.sectionB[index]) {
          appraisal.sectionB[index].creditPointsAuthority = points;
        }
      });
    }

    // Update status based on action
    if (action === 'approve') {
      appraisal.status = 'approved';
    } else if (action === 'request_revision') {
      appraisal.status = 'under_review';
    } else if (action === 'reject') {
      appraisal.status = 'rejected';
    }

    appraisal.reviewedBy = req.user._id;
    appraisal.reviewedAt = new Date();
    appraisal.reviewComments = comments || '';

    await appraisal.save();

    res.json({
      message: `Appraisal ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'sent for revision'} successfully`,
      appraisal
    });

  } catch (error) {
    console.error('Review Appraisal error:', error);
    res.status(500).json({ message: 'Server error while reviewing appraisal' });
  }
};

// @desc    Get department analytics
// @route   GET /api/hod/analytics
// @access  Private (HOD only)
const getAnalytics = async (req, res) => {
  try {
    const hodBranch = req.user.branch;
    const hodInstitute = req.user.institute;

    if (!hodBranch) {
      return res.status(400).json({ message: 'HOD must be assigned to a branch' });
    }

    // Get all faculty in HOD's branch
    const facultyUsers = await User.find({
      branch: hodBranch,
      institute: hodInstitute,
      role: { $in: ['Employee', 'HOD'] },
      isActive: true
    }).select('_id');

    const facultyIds = facultyUsers.map(u => u._id);

    // Get all profiles for analytics
    const profiles = await EmployeeProfile.find({
      userId: { $in: facultyIds }
    });

    // Designation distribution
    const designationCounts = {};
    profiles.forEach(p => {
      const designation = p.professionalInfo?.designation || 'Not Specified';
      designationCounts[designation] = (designationCounts[designation] || 0) + 1;
    });

    // Qualification distribution
    const qualificationCounts = {};
    profiles.forEach(p => {
      const qualification = p.certifications?.highestQualification || 'Not Specified';
      qualificationCounts[qualification] = (qualificationCounts[qualification] || 0) + 1;
    });

    // Research metrics
    let totalPublications = 0;
    let totalPatents = 0;
    let totalGrants = 0;
    let totalBooks = 0;

    profiles.forEach(p => {
      totalPublications += (p.journalArticles?.length || 0);
      totalPatents += (p.patents?.length || 0);
      totalGrants += (p.grants?.length || 0);
      totalBooks += (p.books?.length || 0);
    });

    // Appraisal statistics
    const appraisals = await TeachingAppraisal.find({
      userId: { $in: facultyIds }
    });

    const appraisalStats = {
      total: appraisals.length,
      draft: appraisals.filter(a => a.status === 'draft').length,
      submitted: appraisals.filter(a => a.status === 'submitted').length,
      underReview: appraisals.filter(a => a.status === 'under_review').length,
      approved: appraisals.filter(a => a.status === 'approved').length,
      rejected: appraisals.filter(a => a.status === 'rejected').length
    };

    // Experience distribution (years of service)
    const experienceRanges = {
      '0-2 years': 0,
      '2-5 years': 0,
      '5-10 years': 0,
      '10+ years': 0
    };

    const today = new Date();
    profiles.forEach(p => {
      const doj = p.professionalInfo?.doj;
      if (doj) {
        const years = (today - new Date(doj)) / (1000 * 60 * 60 * 24 * 365);
        if (years < 2) experienceRanges['0-2 years']++;
        else if (years < 5) experienceRanges['2-5 years']++;
        else if (years < 10) experienceRanges['5-10 years']++;
        else experienceRanges['10+ years']++;
      }
    });

    res.json({
      totalFaculty: facultyUsers.length,
      designationDistribution: designationCounts,
      qualificationDistribution: qualificationCounts,
      researchMetrics: {
        publications: totalPublications,
        patents: totalPatents,
        grants: totalGrants,
        books: totalBooks
      },
      appraisalStats,
      experienceDistribution: experienceRanges
    });

  } catch (error) {
    console.error('Get Analytics error:', error);
    res.status(500).json({ message: 'Server error while fetching analytics' });
  }
};

export {
  getDashboardStats,
  getDepartmentFaculty,
  getFacultyById,
  updateFacultyProfile,
  getAppraisalsForReview,
  getAppraisalById,
  reviewAppraisal,
  getAnalytics
};
