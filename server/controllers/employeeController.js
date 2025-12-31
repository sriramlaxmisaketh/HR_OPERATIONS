import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import EmployeeCreationLog from '../models/EmployeeCreationLog.js';
import VerificationComment from '../models/VerificationComment.js';
import Institute from '../models/Institute.js';
import Branch from '../models/Branch.js';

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

    // Create creation log with role, institute, branch for audit trail
    await EmployeeCreationLog.create({
      employeeUserId: user._id,
      createdBy: req.user._id,
      createdByName: req.user.username,
      username: user.username,
      employeeId: employeeId || '',
      role: user.role,
      institute: user.institute,
      branch: user.branch || null,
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

// @desc    Update employee credentials (username, password, role, institute, branch)
// @route   PUT /api/employees/:id/credentials
// @access  Private (HR only)
const updateCredentials = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, password, role, institute, branch } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Update fields if provided
    if (username && username !== user.username) {
      // Check if new username is already taken
      const existingUser = await User.findOne({ username: username.toLowerCase(), _id: { $ne: id } });
      if (existingUser) {
        return res.status(400).json({ message: 'Username already exists' });
      }
      user.username = username.toLowerCase();
    }

    if (password) {
      user.password = password; // Will be hashed by pre-save hook
    }

    if (role) {
      user.role = role;
    }

    if (institute) {
      user.institute = institute;
    }

    // Handle branch based on role
    const requiresBranch = ['Employee', 'HOD'].includes(role || user.role);
    if (requiresBranch && branch) {
      user.branch = branch;
    } else if (!requiresBranch) {
      user.branch = undefined;
    }

    await user.save();

    // Log the update
    await EmployeeCreationLog.create({
      employeeUserId: user._id,
      createdBy: req.user._id,
      createdByName: req.user.username,
      username: user.username,
      action: 'updated'
    });

    res.json({
      message: 'Employee credentials updated successfully',
      employee: {
        _id: user._id,
        username: user.username,
        role: user.role,
        institute: user.institute,
        branch: user.branch
      }
    });

  } catch (error) {
    console.error('Update credentials error:', error);
    res.status(500).json({ message: 'Server error while updating credentials' });
  }
};

// @desc    Toggle appraisal status for employee
// @route   POST /api/employees/:id/toggle-appraisal
// @access  Private (HR only)
const toggleAppraisal = async (req, res) => {
  try {
    const { id } = req.params;

    const profile = await EmployeeProfile.findOne({ userId: id });
    if (!profile) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Toggle the appraisal status
    const newStatus = !profile.appraisalStatus?.isActive;
    profile.appraisalStatus = {
      isActive: newStatus,
      activatedAt: newStatus ? new Date() : profile.appraisalStatus?.activatedAt,
      activatedBy: newStatus ? req.user._id : profile.appraisalStatus?.activatedBy
    };

    await profile.save();

    res.json({
      message: `Appraisal ${newStatus ? 'activated' : 'deactivated'} successfully`,
      appraisalStatus: profile.appraisalStatus
    });

  } catch (error) {
    console.error('Toggle appraisal error:', error);
    res.status(500).json({ message: 'Server error while toggling appraisal' });
  }
};

// @desc    Reactivate a deactivated employee
// @route   POST /api/employees/:id/reactivate
// @access  Private (HR only)
const reactivateEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    if (user.isActive) {
      return res.status(400).json({ message: 'Employee is already active' });
    }

    user.isActive = true;
    await user.save();

    // Log the reactivation
    await EmployeeCreationLog.create({
      employeeUserId: user._id,
      createdBy: req.user._id,
      createdByName: req.user.username,
      username: user.username,
      action: 'reactivated'
    });

    res.json({ message: 'Employee reactivated successfully' });

  } catch (error) {
    console.error('Reactivate employee error:', error);
    res.status(500).json({ message: 'Server error while reactivating employee' });
  }
};

// @desc    Unlock verified profile for employee to update
// @route   POST /api/employees/:id/unlock
// @access  Private (HR only)
const unlockProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const profile = await EmployeeProfile.findOne({ userId: id });
    if (!profile) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    if (profile.verificationStatus.status !== 'verified') {
      return res.status(400).json({
        message: 'Can only unlock verified profiles'
      });
    }

    // Change status to needs_revision so employee can edit
    profile.verificationStatus.status = 'needs_revision';
    profile.verificationStatus.unlockedBy = req.user._id;
    profile.verificationStatus.unlockedAt = new Date();
    await profile.save();

    // Optionally create a comment with the reason
    if (reason && reason.trim()) {
      await VerificationComment.create({
        employeeProfile: profile._id,
        fromHR: req.user._id,
        fromHRName: req.user.username,
        comment: `Profile unlocked for update: ${reason.trim()}`
      });
    }

    res.json({
      message: 'Profile unlocked successfully. Employee can now update their details.',
      verificationStatus: profile.verificationStatus
    });

  } catch (error) {
    console.error('Unlock profile error:', error);
    res.status(500).json({ message: 'Server error while unlocking profile' });
  }
};

// @desc    HR update employee profile (can edit regardless of verification status)
// @route   PUT /api/employees/:id/profile
// @access  Private (HR only)
const updateEmployeeProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await EmployeeProfile.findOne({ userId: id });

    if (!profile) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // All updateable sections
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
      message: 'Employee profile updated successfully by HR',
      profile
    });

  } catch (error) {
    console.error('HR update employee profile error:', error);
    res.status(500).json({ message: 'Server error while updating employee profile' });
  }
};

// @desc    Get all creation/audit logs
// @route   GET /api/employees/logs
// @access  Private (HR only)
const getAllCreationLogs = async (req, res) => {
  try {
    const { search, role, action, startDate, endDate, page = 1, limit = 20 } = req.query;

    // Build query filter
    const filter = {};

    // Search by username or createdByName
    if (search) {
      filter.$or = [
        { username: { $regex: search, $options: 'i' } },
        { createdByName: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by role
    if (role) {
      filter.role = role;
    }

    // Filter by action
    if (action) {
      filter.action = action;
    }

    // Filter by date range
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.createdAt.$lte = new Date(endDate);
      }
    }

    // Calculate skip for pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get total count for pagination
    const totalCount = await EmployeeCreationLog.countDocuments(filter);

    // Get logs with populated references
    const logs = await EmployeeCreationLog.find(filter)
      .populate('institute', 'name code')
      .populate('branch', 'name code')
      .populate('createdBy', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Enrich logs with missing data from User and EmployeeProfile for backward compatibility
    const enrichedLogs = await Promise.all(
      logs.map(async (log) => {
        const logObj = log.toObject();

        // Fetch missing data from User and EmployeeProfile
        if (logObj.employeeUserId) {
          try {
            // Check if we need to fetch any missing data
            const needsEmployeeId = !logObj.employeeId;
            const needsRole = !logObj.role;
            const needsInstitute = !logObj.institute;
            const needsBranch = !logObj.branch;

            // If any data is missing, fetch from User model
            if (needsRole || needsInstitute || needsBranch) {
              const user = await User.findById(logObj.employeeUserId)
                .select('role institute branch')
                .populate('institute', 'name code')
                .populate('branch', 'name code');

              if (user) {
                if (needsRole && user.role) {
                  logObj.role = user.role;
                }
                if (needsInstitute && user.institute) {
                  logObj.institute = user.institute;
                }
                if (needsBranch && user.branch) {
                  logObj.branch = user.branch;
                }
              }
            }

            // Fetch employeeId from EmployeeProfile if missing
            if (needsEmployeeId) {
              const profile = await EmployeeProfile.findOne({ userId: logObj.employeeUserId })
                .select('basicInfo.empId');
              if (profile?.basicInfo?.empId) {
                logObj.employeeId = profile.basicInfo.empId;
              }
            }
          } catch (err) {
            // Silently continue if lookup fails
            console.error('Failed to enrich log data:', err.message);
          }
        }

        return logObj;
      })
    );

    res.json({
      logs: enrichedLogs,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalItems: totalCount,
        itemsPerPage: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get creation logs error:', error);
    res.status(500).json({ message: 'Server error while fetching logs' });
  }
};

// @desc    Download CSV template for bulk employee creation
// @route   GET /api/employees/template
// @access  Private (HR only)
const getCSVTemplate = async (req, res) => {
  try {
    // Get all institutes and branches from the database
    const institutes = await Institute.find().select('name code type');
    const branches = await Branch.find().populate('institute', 'code').select('name code institute');

    // Build institute codes list
    const instituteInfo = institutes.map(i => `${i.code} (${i.name})`).join(', ');
    
    // Build branch codes list grouped by institute
    const branchInfo = branches.map(b => `${b.code} [${b.institute?.code || 'N/A'}]`).join(', ');

    // CSV header with instructions
    const csvContent = [
      '# BULK EMPLOYEE UPLOAD TEMPLATE',
      '# Instructions:',
      '# 1. Fill in all required fields (marked with *)',
      '# 2. Delete these instruction lines before uploading',
      '# 3. Available Roles: Employee, HOD, Management, General Administration',
      `# 4. Available Institutes: ${instituteInfo}`,
      `# 5. Available Branches (required for Employee/HOD): ${branchInfo}`,
      '# 6. Date format: YYYY-MM-DD (e.g., 2024-01-15)',
      '# 7. Username must be unique',
      '',
      'employeeId*,username*,role*,instituteCode*,branchCode,joiningDate',
      'EMP001,john_doe,Employee,GNI,CSE,2024-01-15',
      'EMP002,jane_smith,HOD,GNU,ECE,2024-02-01',
      'EMP003,admin_user,Management,GNI,,2024-03-10'
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="employee_bulk_upload_template.csv"');
    res.send(csvContent);

  } catch (error) {
    console.error('Get CSV template error:', error);
    res.status(500).json({ message: 'Server error while generating template' });
  }
};

// @desc    Bulk create employees from CSV data
// @route   POST /api/employees/bulk-create
// @access  Private (HR only)
const bulkCreateEmployees = async (req, res) => {
  try {
    const { employees: employeeData, defaultPassword = 'Welcome@123' } = req.body;

    if (!employeeData || !Array.isArray(employeeData) || employeeData.length === 0) {
      return res.status(400).json({ message: 'Please provide employee data array' });
    }

    // Get all institutes and branches for validation
    const institutes = await Institute.find();
    const branches = await Branch.find().populate('institute');

    const results = {
      success: [],
      errors: [],
      totalProcessed: employeeData.length
    };

    // Process each employee
    for (let i = 0; i < employeeData.length; i++) {
      const emp = employeeData[i];
      const rowNum = i + 1;
      const errors = [];

      // Validate required fields
      if (!emp.employeeId || emp.employeeId.trim() === '') {
        errors.push('Employee ID is required');
      }
      if (!emp.username || emp.username.trim() === '') {
        errors.push('Username is required');
      }
      if (!emp.role || emp.role.trim() === '') {
        errors.push('Role is required');
      }
      if (!emp.instituteCode || emp.instituteCode.trim() === '') {
        errors.push('Institute code is required');
      }

      // Validate role
      const validRoles = ['Employee', 'HOD', 'Management', 'General Administration'];
      if (emp.role && !validRoles.includes(emp.role)) {
        errors.push(`Invalid role. Valid roles: ${validRoles.join(', ')}`);
      }

      // Find institute by code
      const institute = institutes.find(
        i => i.code.toUpperCase() === (emp.instituteCode || '').toUpperCase()
      );
      if (emp.instituteCode && !institute) {
        errors.push(`Institute code '${emp.instituteCode}' not found`);
      }

      // Validate branch for Employee/HOD roles
      const requiresBranch = ['Employee', 'HOD'].includes(emp.role);
      let branch = null;
      if (requiresBranch) {
        if (!emp.branchCode || emp.branchCode.trim() === '') {
          errors.push('Branch code is required for Employee/HOD roles');
        } else {
          branch = branches.find(
            b => b.code.toUpperCase() === emp.branchCode.toUpperCase() &&
                 institute && b.institute._id.toString() === institute._id.toString()
          );
          if (!branch) {
            errors.push(`Branch code '${emp.branchCode}' not found for institute '${emp.instituteCode}'`);
          }
        }
      }

      // Check for duplicate username
      if (emp.username) {
        const existingUser = await User.findOne({ username: emp.username.toLowerCase() });
        if (existingUser) {
          errors.push(`Username '${emp.username}' already exists`);
        }
      }

      // If there are validation errors, add to errors list
      if (errors.length > 0) {
        results.errors.push({
          row: rowNum,
          employeeId: emp.employeeId || '(missing)',
          username: emp.username || '(missing)',
          errors: errors
        });
        continue;
      }

      // Create the employee
      try {
        // Create user data
        const userData = {
          username: emp.username.toLowerCase(),
          password: defaultPassword,
          role: emp.role,
          institute: institute._id,
          isFirstLogin: true,
          isActive: true
        };

        // Add branch only if required
        if (requiresBranch && branch) {
          userData.branch = branch._id;
        }

        // Create user account
        const user = await User.create(userData);

        // Parse joining date
        let joiningDate = null;
        if (emp.joiningDate) {
          const parsedDate = new Date(emp.joiningDate);
          if (!isNaN(parsedDate.getTime())) {
            joiningDate = parsedDate;
          }
        }

        // Create employee profile
        const profileData = {
          userId: user._id,
          createdBy: req.user._id,
          basicInfo: {
            empId: emp.employeeId
          },
          professionalInfo: {
            doj: joiningDate,
            physicalDoj: joiningDate
          },
          verificationStatus: {
            status: 'pending_details'
          }
        };

        await EmployeeProfile.create(profileData);

        // Create creation log
        await EmployeeCreationLog.create({
          employeeUserId: user._id,
          createdBy: req.user._id,
          createdByName: req.user.username,
          username: user.username,
          employeeId: emp.employeeId,
          role: user.role,
          institute: user.institute,
          branch: user.branch || null,
          action: 'created',
          notes: 'Created via bulk upload'
        });

        results.success.push({
          row: rowNum,
          employeeId: emp.employeeId,
          username: user.username,
          role: user.role
        });

      } catch (createError) {
        console.error(`Error creating employee at row ${rowNum}:`, createError);
        results.errors.push({
          row: rowNum,
          employeeId: emp.employeeId,
          username: emp.username,
          errors: [`Failed to create: ${createError.message}`]
        });
      }
    }

    // Return results summary
    res.status(results.errors.length === employeeData.length ? 400 : 201).json({
      message: `Bulk upload completed. ${results.success.length} created, ${results.errors.length} failed.`,
      results
    });

  } catch (error) {
    console.error('Bulk create employees error:', error);
    res.status(500).json({ message: 'Server error while processing bulk upload' });
  }
};

// @desc    Validate bulk upload data without creating
// @route   POST /api/employees/bulk-validate
// @access  Private (HR only)
const validateBulkData = async (req, res) => {
  try {
    const { employees: employeeData } = req.body;

    if (!employeeData || !Array.isArray(employeeData) || employeeData.length === 0) {
      return res.status(400).json({ message: 'Please provide employee data array' });
    }

    // Get all institutes and branches for validation
    const institutes = await Institute.find();
    const branches = await Branch.find().populate('institute');

    const validationResults = [];
    const usernamesInBatch = new Set();

    // Process each employee
    for (let i = 0; i < employeeData.length; i++) {
      const emp = employeeData[i];
      const rowNum = i + 1;
      const errors = [];
      const warnings = [];

      // Validate required fields
      if (!emp.employeeId || emp.employeeId.trim() === '') {
        errors.push('Employee ID is required');
      }
      if (!emp.username || emp.username.trim() === '') {
        errors.push('Username is required');
      }
      if (!emp.role || emp.role.trim() === '') {
        errors.push('Role is required');
      }
      if (!emp.instituteCode || emp.instituteCode.trim() === '') {
        errors.push('Institute code is required');
      }

      // Validate role
      const validRoles = ['Employee', 'HOD', 'Management', 'General Administration'];
      if (emp.role && !validRoles.includes(emp.role)) {
        errors.push(`Invalid role. Valid roles: ${validRoles.join(', ')}`);
      }

      // Find institute by code
      const institute = institutes.find(
        i => i.code.toUpperCase() === (emp.instituteCode || '').toUpperCase()
      );
      if (emp.instituteCode && !institute) {
        errors.push(`Institute code '${emp.instituteCode}' not found`);
      }

      // Validate branch for Employee/HOD roles
      const requiresBranch = ['Employee', 'HOD'].includes(emp.role);
      if (requiresBranch) {
        if (!emp.branchCode || emp.branchCode.trim() === '') {
          errors.push('Branch code is required for Employee/HOD roles');
        } else {
          const branch = branches.find(
            b => b.code.toUpperCase() === emp.branchCode.toUpperCase() &&
                 institute && b.institute._id.toString() === institute._id.toString()
          );
          if (!branch) {
            errors.push(`Branch code '${emp.branchCode}' not found for institute '${emp.instituteCode}'`);
          }
        }
      }

      // Check for duplicate username in database
      if (emp.username) {
        const existingUser = await User.findOne({ username: emp.username.toLowerCase() });
        if (existingUser) {
          errors.push(`Username '${emp.username}' already exists in database`);
        }
        
        // Check for duplicate username within the batch
        if (usernamesInBatch.has(emp.username.toLowerCase())) {
          errors.push(`Username '${emp.username}' appears multiple times in this upload`);
        }
        usernamesInBatch.add(emp.username.toLowerCase());
      }

      // Validate date format if provided
      if (emp.joiningDate) {
        const parsedDate = new Date(emp.joiningDate);
        if (isNaN(parsedDate.getTime())) {
          warnings.push('Invalid joining date format. Use YYYY-MM-DD');
        }
      } else {
        warnings.push('No joining date provided, will default to today');
      }

      validationResults.push({
        row: rowNum,
        employeeId: emp.employeeId || '(missing)',
        username: emp.username || '(missing)',
        role: emp.role || '(missing)',
        instituteCode: emp.instituteCode || '(missing)',
        branchCode: emp.branchCode || '-',
        joiningDate: emp.joiningDate || '(today)',
        isValid: errors.length === 0,
        errors,
        warnings
      });
    }

    const validCount = validationResults.filter(r => r.isValid).length;
    const invalidCount = validationResults.filter(r => !r.isValid).length;

    res.json({
      message: `Validation complete. ${validCount} valid, ${invalidCount} invalid.`,
      totalRows: employeeData.length,
      validCount,
      invalidCount,
      results: validationResults
    });

  } catch (error) {
    console.error('Validate bulk data error:', error);
    res.status(500).json({ message: 'Server error while validating data' });
  }
};

export {
  createEmployee,
  getAllEmployees,
  deleteEmployee,
  getPendingVerifications,
  getEmployeeById,
  verifyEmployee,
  sendComment,
  updateCredentials,
  toggleAppraisal,
  reactivateEmployee,
  unlockProfile,
  updateEmployeeProfile,
  getAllCreationLogs,
  getCSVTemplate,
  bulkCreateEmployees,
  validateBulkData
};
