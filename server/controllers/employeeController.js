import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import EmployeeCreationLog from '../models/EmployeeCreationLog.js';
import VerificationComment from '../models/VerificationComment.js';

// @desc    Create new employee account
// @route   POST /api/employees/create
// @access  Private (HR only)
const createEmployee = async (req, res) => {
  try {
    const { username, password, role, branch, institute, employeeId, joiningDate } = req.body;

    // Validate required fields
    if (!username || !password || !role || !institute) {
      return res.status(400).json({ 
        message: 'Please provide username, password, role, and institute' 
      });
    }

    // Branch is required only for Employee and HOD roles
    const requiresBranch = role === 'Employee' || role === 'HOD';
    if (requiresBranch && !branch) {
      return res.status(400).json({ 
        message: 'Branch is required for Employee and HOD roles' 
      });
    }

    // Check if username already exists
    const existingUser = await User.findOne({ username: username.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    // Create user data
    const userData = {
      username: username.toLowerCase(),
      password,
      role,
      institute,
      isFirstLogin: true,
      isActive: true
    };

    // Add branch only if required
    if (requiresBranch && branch) {
      userData.branch = branch;
    }

    // Create user account
    const user = await User.create(userData);

    // Create employee profile (for all roles) with HR-provided data
    const profileData = {
      userId: user._id,
      createdBy: req.user._id,
      basicInfo: {
        empId: employeeId || ''
      },
      professionalInfo: {
        doj: joiningDate ? new Date(joiningDate) : null,
        physicalDoj: joiningDate ? new Date(joiningDate) : null
      },
      verificationStatus: {
        status: 'pending_details'
      }
    };

    const employeeProfile = await EmployeeProfile.create(profileData);

    // Create creation log
    await EmployeeCreationLog.create({
      employeeUserId: user._id,
      createdBy: req.user._id,
      createdByName: req.user.username,
      username: user.username,
      action: 'created'
    });

    res.status(201).json({
      message: 'Employee account created successfully',
      employee: {
        _id: user._id,
        username: user.username,
        role: user.role,
        branch: user.branch,
        institute: user.institute,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({ message: 'Server error while creating employee' });
  }
};

// @desc    Get all employees with creation logs
// @route   GET /api/employees
// @access  Private (HR only)
const getAllEmployees = async (req, res) => {
  try {
    // Get all users that HR manages (all roles except HR)
    const employees = await User.find({ role: { $in: ['Employee', 'HOD', 'Director', 'R&D'] } })
      .select('-password')
      .populate('branch', 'name code')
      .populate('institute', 'name code')
      .sort({ createdAt: -1 });

    // Get profiles and creation logs for each employee
    const employeesWithDetails = await Promise.all(
      employees.map(async (emp) => {
        const profile = await EmployeeProfile.findOne({ userId: emp._id })
          .populate('verificationStatus.verifiedBy', 'username');
        
        const creationLog = await EmployeeCreationLog.findOne({ 
          employeeUserId: emp._id,
          action: 'created'
        }).populate('createdBy', 'username');

        return {
          ...emp.toObject(),
          profile: profile ? {
            personalInfo: profile.personalInfo,
            professionalInfo: profile.professionalInfo,
            verificationStatus: profile.verificationStatus
          } : null,
          creationLog: creationLog ? {
            createdBy: creationLog.createdByName,
            createdAt: creationLog.createdAt
          } : null
        };
      })
    );

    res.json(employeesWithDetails);

  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ message: 'Server error while fetching employees' });
  }
};

// @desc    Delete/deactivate employee
// @route   DELETE /api/employees/:id
// @access  Private (HR only)
const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    if (user.role !== 'Employee') {
      return res.status(400).json({ message: 'Can only delete employee accounts' });
    }

    // Soft delete - deactivate the account
    user.isActive = false;
    await user.save();

    // Log the deletion
    await EmployeeCreationLog.create({
      employeeUserId: user._id,
      createdBy: req.user._id,
      createdByName: req.user.username,
      username: user.username,
      action: 'deleted'
    });

    res.json({ message: 'Employee account deactivated successfully' });

  } catch (error) {
    console.error('Delete employee error:', error);
    res.status(500).json({ message: 'Server error while deleting employee' });
  }
};

// @desc    Get employees pending verification
// @route   GET /api/employees/pending
// @access  Private (HR only)
const getPendingVerifications = async (req, res) => {
  try {
    const pendingProfiles = await EmployeeProfile.find({
      'verificationStatus.status': 'submitted'
    })
      .populate({
        path: 'userId',
        select: '-password',
        populate: [
          { path: 'branch', select: 'name code' },
          { path: 'institute', select: 'name code' }
        ]
      })
      .populate('createdBy', 'username')
      .sort({ 'verificationStatus.lastSubmittedAt': -1 });

    res.json(pendingProfiles);

  } catch (error) {
    console.error('Get pending verifications error:', error);
    res.status(500).json({ message: 'Server error while fetching pending verifications' });
  }
};

// @desc    Get single employee details
// @route   GET /api/employees/:id
// @access  Private (HR only)
const getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;

    const profile = await EmployeeProfile.findOne({ userId: id })
      .populate({
        path: 'userId',
        select: '-password',
        populate: [
          { path: 'branch', select: 'name code' },
          { path: 'institute', select: 'name code' }
        ]
      })
      .populate('createdBy', 'username')
      .populate('verificationStatus.verifiedBy', 'username');

    if (!profile) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Get comments
    const comments = await VerificationComment.find({ employeeProfile: profile._id })
      .sort({ createdAt: -1 });

    // Get creation log
    const creationLog = await EmployeeCreationLog.findOne({
      employeeUserId: id,
      action: 'created'
    });

    res.json({
      profile,
      comments,
      creationLog
    });

  } catch (error) {
    console.error('Get employee by ID error:', error);
    res.status(500).json({ message: 'Server error while fetching employee' });
  }
};

// @desc    Verify employee profile
// @route   POST /api/employees/:id/verify
// @access  Private (HR only)
const verifyEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const profile = await EmployeeProfile.findOne({ userId: id });
    if (!profile) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    if (profile.verificationStatus.status !== 'submitted') {
      return res.status(400).json({ 
        message: 'Can only verify profiles that have been submitted' 
      });
    }

    profile.verificationStatus.status = 'verified';
    profile.verificationStatus.verifiedBy = req.user._id;
    profile.verificationStatus.verifiedAt = new Date();
    await profile.save();

    res.json({ 
      message: 'Employee verified successfully',
      verificationStatus: profile.verificationStatus
    });

  } catch (error) {
    console.error('Verify employee error:', error);
    res.status(500).json({ message: 'Server error while verifying employee' });
  }
};

// @desc    Send revision comment to employee
// @route   POST /api/employees/:id/comment
// @access  Private (HR only)
const sendComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;

    if (!comment || !comment.trim()) {
      return res.status(400).json({ message: 'Comment is required' });
    }

    const profile = await EmployeeProfile.findOne({ userId: id });
    if (!profile) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Create comment
    const newComment = await VerificationComment.create({
      employeeProfile: profile._id,
      fromHR: req.user._id,
      fromHRName: req.user.username,
      comment: comment.trim()
    });

    // Update profile status to needs_revision
    profile.verificationStatus.status = 'needs_revision';
    await profile.save();

    res.status(201).json({
      message: 'Comment sent successfully',
      comment: newComment
    });

  } catch (error) {
    console.error('Send comment error:', error);
    res.status(500).json({ message: 'Server error while sending comment' });
  }
};

export {
  createEmployee,
  getAllEmployees,
  deleteEmployee,
  getPendingVerifications,
  getEmployeeById,
  verifyEmployee,
  sendComment
};
