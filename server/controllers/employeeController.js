import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import EmployeeCreationLog from '../models/EmployeeCreationLog.js';
import VerificationComment from '../models/VerificationComment.js';
import Institute from '../models/Institute.js';
import Branch from '../models/Branch.js';
import HierarchyRole from '../models/HierarchyRole.js';
import { createNotification } from './notificationController.js';
import { sendEarlyActivationEmail, sendWelcomeEmail } from '../utils/emailService.js';

/**
 * Calculate next appraisal date based on DOJ (10 days before anniversary)
 * @param {Date} doj - Date of Joining
 * @returns {Date|null} - Next appraisal activation date
 */
const calculateNextAppraisalDate = (doj) => {
  if (!doj) return null;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dojDate = new Date(doj);
  
  // Get DOJ anniversary this year
  let nextAppraisal = new Date(today.getFullYear(), dojDate.getMonth(), dojDate.getDate());
  nextAppraisal.setDate(nextAppraisal.getDate() - 10); // 10 days before anniversary
  
  // If this date is in the past or today, move to next year
  if (nextAppraisal <= today) {
    nextAppraisal.setFullYear(nextAppraisal.getFullYear() + 1);
  }
  
  return nextAppraisal;
};

// @desc    Create new employee account
// @route   POST /api/employees/create
// @access  Private (HR only)
const createEmployee = async (req, res) => {
  try {
    const { username, password, role, branch, institute, employeeId, joiningDate, reportingRoleId, reportingTo, email } = req.body;

    // Validate required fields
    if (!username || !password || !role || !institute || !email) {
      return res.status(400).json({
        message: 'Please provide username, password, role, institute, and official email'
      });
    }

    // Branch is required only for Employee and HOD roles
    const requiresBranch = role === 'Employee' || role === 'HOD';
    if (requiresBranch && !branch) {
      return res.status(400).json({
        message: 'Branch is required for Employee and HOD roles'
      });
    }

    // Note: We no longer need to check for duplicate usernames since we use Employee ID for login
    // Username is just the employee's display name


    // Create user data
    const userData = {
      username: username.trim(),
      email: email.trim().toLowerCase(),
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

    // Auto-calculate expected appraisal date from joining date (10 days before DOJ anniversary)
    const dojDate = joiningDate ? new Date(joiningDate) : null;
    const calculatedAppraisalDate = calculateNextAppraisalDate(dojDate);

    // Look up reporting role if provided
    let reportingToPosition = '';
    let reportingToName = '';
    
    // Check for reportingTo (Employee ID of Manager) - Priority
    if (reportingTo) {
      try {
        const managerProfile = await EmployeeProfile.findOne({ 'basicInfo.empId': reportingTo })
          .populate('userId', 'role username');
          
        if (managerProfile) {
          reportingToName = `${managerProfile.basicInfo?.name || ''} ${managerProfile.basicInfo?.surname || ''}`.trim();
          if (!reportingToName) reportingToName = managerProfile.userId?.username || '';
          
          reportingToPosition = managerProfile.professionalInfo?.designation || 
                                managerProfile.basicInfo?.designation || 
                                managerProfile.userId?.role || 'Manager';
        }
      } catch (err) {
        console.error('Error looking up reporting manager:', err);
      }
    }
    // Legacy: Check for reportingRoleId
    else if (reportingRoleId) {
      try {
        const reportingRole = await HierarchyRole.findById(reportingRoleId);
        if (reportingRole) {
          reportingToPosition = `${reportingRole.designationName} (${reportingRole.institute})`;
        }
      } catch (err) {
        console.error('Error looking up reporting role:', err);
      }
    }

    // Create employee profile (for all roles) with HR-provided data
    const profileData = {
      userId: user._id,
      createdBy: req.user._id,
      basicInfo: {
        empId: employeeId || ''
      },
      professionalInfo: {
        doj: dojDate,
        physicalDoj: dojDate,
        expectedAppraisalDate: calculatedAppraisalDate,
        doj: dojDate,
        physicalDoj: dojDate,
        expectedAppraisalDate: calculatedAppraisalDate,
        reportingTo: reportingTo || '',
        reportingToPosition: reportingToPosition,
        reportingToName: reportingToName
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


    // Send Welcome Email
    await sendWelcomeEmail({
      name: user.username,
      email: user.email,
      username: employeeId,
      password: password, // Send raw password so they know it (it's the default one usually)
      loginUrl: 'https://empsgniindia.app/login' // Update with actual URL if different
    });

    res.status(201).json({
      message: `Employee account created successfully. Welcome email sent to ${user.email}`,
      employee: {
        _id: user._id,
        username: user.username,
        email: user.email,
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
    const employees = await User.find({ role: { $in: ['Employee', 'HOD', 'Director', 'R&D', 'Exam Cell', 'IQAC', 'Management', 'General Administration', 'Testing'] } })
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
            basicInfo: profile.basicInfo,
            personalInfo: profile.personalInfo,
            professionalInfo: profile.professionalInfo,
            verificationStatus: profile.verificationStatus,
            appraisalStatus: profile.appraisalStatus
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

// @desc    Hard Delete employee (Permanent)
// @route   DELETE /api/employees/:id
// @access  Private (HR only)
const hardDeleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Allow deleting any role except HR (Safety check)
    if (user.role === 'HR') {
      return res.status(403).json({ message: 'Cannot delete HR Admin account' });
    }

    // Hard Delete: Remove all related data
    await EmployeeProfile.deleteOne({ userId: user._id });
    await EmployeeCreationLog.deleteMany({ employeeUserId: user._id });
    await User.deleteOne({ _id: user._id });

    res.json({ message: 'Employee account and all related data permanently deleted' });

  } catch (error) {
    console.error('Hard delete employee error:', error);
    res.status(500).json({ message: 'Server error while deleting employee' });
  }
};

// @desc    Deactivate employee (Soft Delete)
// @route   POST /api/employees/:id/deactivate
// @access  Private (HR only)
const deactivateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Allow deactivating any role except HR
    if (user.role === 'HR') {
      return res.status(403).json({ message: 'Cannot deactivate HR Admin account' });
    }

    user.isActive = false;
    await user.save();

    // Log the deactivation
    await EmployeeCreationLog.create({
      employeeUserId: user._id,
      createdBy: req.user._id,
      createdByName: req.user.username,
      username: user.username,
      action: 'deactivated' // Changed from 'deleted' to be more specific
    });

    res.json({ message: 'Employee account deactivated successfully' });

  } catch (error) {
    console.error('Deactivate employee error:', error);
    res.status(500).json({ message: 'Server error while deactivating employee' });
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

    // Verification Logic for Granular R&D Items
    const rndSections = [
      'journalArticles', 'patents', 'books', 'grants',
      'consultancy', 'moocsCertifications', 'participations'
    ];

    rndSections.forEach(section => {
      if (profile[section] && Array.isArray(profile[section])) {
        profile[section].forEach(item => {
          // Mark all pending items as verified
          if (!item.verificationStatus || item.verificationStatus === 'pending') {
            item.verificationStatus = 'verified';
          }
        });
      }
    });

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
      // Username is just the display name, no uniqueness check needed
      user.username = username.trim();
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

    // Validating and updating Employee ID if provided
    if (req.body.employeeId) {
        const empId = req.body.employeeId.trim();
        // Escape regex special characters
        const escapedEmpId = empId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        
        // Check for duplicate Employee ID
        const existingProfile = await EmployeeProfile.findOne({ 
            'basicInfo.empId': { $regex: new RegExp(`^${escapedEmpId}$`, 'i') },
            userId: { $ne: user._id } // Exclude current user
        });

        if (existingProfile) {
            return res.status(400).json({ message: `Employee ID used by ${existingProfile.basicInfo.name || 'another user'}` });
        }

        const empProfile = await EmployeeProfile.findOne({ userId: user._id });
        if (empProfile) {
            empProfile.basicInfo.empId = empId;
            await empProfile.save();
        }
    }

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
    const { reason } = req.body;

    const profile = await EmployeeProfile.findOne({ userId: id }).populate('userId');
    if (!profile) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Check if we're activating (not deactivating)
    const isActivating = !profile.appraisalStatus?.isActive;

    if (isActivating) {
      // Dynamically calculate the next expected appraisal date based on DOJ
      const doj = profile.professionalInfo?.doj;
      let expectedDate = profile.professionalInfo?.expectedAppraisalDate;

      // If DOJ exists, calculate the next anniversary - 10 days
      if (doj && !expectedDate) {
        const dojDate = new Date(doj);
        const today = new Date();

        // Get DOJ anniversary this year
        let nextAppraisal = new Date(today.getFullYear(), dojDate.getMonth(), dojDate.getDate());
        nextAppraisal.setDate(nextAppraisal.getDate() - 10); // 10 days before anniversary

        // If this date is in the past, move to next year
        if (nextAppraisal <= today) {
          nextAppraisal.setFullYear(nextAppraisal.getFullYear() + 1);
        }

        expectedDate = nextAppraisal;

        // Save it for future reference
        profile.professionalInfo.expectedAppraisalDate = expectedDate;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      console.log('[Toggle Appraisal] isActivating:', isActivating);
      console.log('[Toggle Appraisal] DOJ:', doj);
      console.log('[Toggle Appraisal] expectedDate (calculated):', expectedDate);
      console.log('[Toggle Appraisal] today:', today);
      console.log('[Toggle Appraisal] reason provided:', reason);

      // Check if activating before expected date
      if (expectedDate) {
        const expected = new Date(expectedDate);
        expected.setHours(0, 0, 0, 0);

        console.log('[Toggle Appraisal] expected (normalized):', expected);
        console.log('[Toggle Appraisal] today < expected:', today < expected);

        if (today < expected) {
          // Early activation - require reason
          if (!reason || !reason.trim()) {
            return res.status(400).json({
              message: 'Early activation requires a reason',
              isEarlyActivation: true,
              expectedDate: expectedDate,
              employeeName: profile.basicInfo?.name || profile.userId?.username || 'Unknown',
              empId: profile.basicInfo?.empId || ''
            });
          }

          // Notify Management, Director, and HOD users
          const highAuthorities = await User.find({
            role: { $in: ['Management', 'Director'] },
            isActive: true
          });

          // Also find the HOD of the employee's branch
          const employeeBranch = profile.userId?.branch;
          if (employeeBranch) {
            const hod = await User.findOne({
              role: 'HOD',
              branch: employeeBranch,
              isActive: true
            });
            if (hod) {
              highAuthorities.push(hod);
            }
          }

          const employeeName = profile.basicInfo?.name || profile.userId?.username || 'Unknown';
          const empId = profile.basicInfo?.empId || '';

          for (const authority of highAuthorities) {
            try {
              await createNotification({
                recipient: authority._id,
                sender: req.user._id,
                type: 'warning',
                title: 'Early Appraisal Activation',
                message: `HR activated appraisal early for ${employeeName} (${empId}). Expected: ${expected.toLocaleDateString('en-IN')}. Reason: ${reason}`,
                link: '/employees'
              });
            } catch (notifyErr) {
              console.error('Failed to notify authority:', notifyErr);
            }
          }
        }
      }
    }

    // Toggle the appraisal status
    const newStatus = isActivating;

    if (newStatus) {
      // Activating - set deadline to 15 days from now
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 15);

      profile.appraisalStatus = {
        isActive: true,
        activatedAt: new Date(),
        activatedBy: req.user._id,
        deadline: deadline,
        status: 'active',
        earlyActivationReason: reason || null,
        autoActivated: false
      };

      // Notify the employee that appraisal is activated
      if (profile.userId?._id) {
        try {
          await createNotification({
            recipient: profile.userId._id,
            sender: req.user._id,
            type: 'appraisal',
            title: '🎯 Appraisal Activated!',
            message: `Your appraisal form is now available. Please complete it by ${deadline.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })} (15 days).`,
            link: '/employee-profile'
          });


          // NEW: Send Email if Early Activation
          if (reason && reason.trim()) {
            const employeeEmail = profile.contactInfo?.personalEmail || profile.userId?.email || `${profile.basicInfo?.empId?.toLowerCase()}@gni.edu.in`; // Fallback

            // Get expected date from profile or fallback
            const dateForEmail = profile.professionalInfo?.expectedAppraisalDate
              ? new Date(profile.professionalInfo.expectedAppraisalDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
              : '28 February 2026';

            // Construct Full Name: Salutation + Name + Surname
            const fullNameParts = [
              profile.basicInfo?.salutation,
              profile.basicInfo?.name,
              profile.basicInfo?.surname
            ];

            console.log('[Early Activation] Raw Name Parts:', fullNameParts);
            console.log('[Early Activation] Basic Info:', profile.basicInfo);

            const fullName = fullNameParts.filter(part => part && part.trim()).join(' ') || profile.userId?.username || 'Employee';

            console.log('[Early Activation] Constructed Full Name:', fullName);

            await sendEarlyActivationEmail({
              fullName: fullName,
              email: employeeEmail,
              reason: reason,
              expectedDate: dateForEmail
            });
          }

        } catch (notifyErr) {
          console.error('Failed to notify employee:', notifyErr);
        }
      }
    } else {
      // Deactivating
      profile.appraisalStatus = {
        ...profile.appraisalStatus,
        isActive: false,
        status: 'pending'
      };
    }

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
    // Clean CSV template with minimal instructions
    // Instructions are now shown in the UI, not in the file
    const csvContent = [
      'Employee ID,Name,Official Email,Role,Institute Code,Branch Code,Joining Date,Expected Appraisal Date',
      'EMP001,John Doe,john.doe@gni.edu.in,Employee,GNITC,CSE,15-01-2024,15-01-2024'
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="employee_template.csv"');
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

    console.log('[BULK CREATE] Received request body:', JSON.stringify(req.body, null, 2));
    console.log('[BULK CREATE] Employee data:', employeeData);
    console.log('[BULK CREATE] Is array:', Array.isArray(employeeData));
    console.log('[BULK CREATE] Length:', employeeData?.length);

    if (!employeeData || !Array.isArray(employeeData) || employeeData.length === 0) {
      console.log('[BULK CREATE] Validation failed - empty or invalid data');
      return res.status(400).json({ message: 'Please provide employee data array' });
    }

    // Get all institutes and branches for validation
    const institutes = await Institute.find();
    const branches = await Branch.find().populate('institute');

    // Get potential reporting managers for lookup
    const managerUsers = await User.find({ 
      role: { $in: ['HOD', 'Management', 'Director', 'Principal', 'General Administration'] } 
    }).select('_id role');
    
    const managerProfiles = await EmployeeProfile.find({
      userId: { $in: managerUsers.map(m => m._id) }
    }).select('basicInfo.empId userId basicInfo.name basicInfo.surname professionalInfo.designation');

    const managerMap = new Map(); // EmpID (lowercase) -> Profile
    managerProfiles.forEach(p => {
      if (p.basicInfo?.empId) {
        const user = managerUsers.find(u => u._id.toString() === p.userId.toString());
        const profileObj = p.toObject();
        profileObj.role = user ? user.role : null;
        managerMap.set(p.basicInfo.empId.toLowerCase(), profileObj);
      }
    });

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

      // Check for duplicate Employee ID
      if (emp.employeeId) {
        const existingProfile = await EmployeeProfile.findOne({ 'basicInfo.empId': emp.employeeId });
        if (existingProfile) {
          errors.push(`Employee ID '${emp.employeeId}' already exists`);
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
          username: emp.username.trim(),
          email: emp.email.trim().toLowerCase(),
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

        // Auto-calculate expected appraisal date from joining date (10 days before DOJ anniversary)
        const calculatedAppraisalDate = calculateNextAppraisalDate(joiningDate);

        // Look up reporting info
        let reportingToPosition = '';
        let reportingToName = '';

        // New Logic: Check for reportingTo field (Employee ID of HOD)
        if (emp.reportingTo && managerMap.has(emp.reportingTo.toLowerCase())) {
           const manager = managerMap.get(emp.reportingTo.toLowerCase());
           reportingToName = `${manager.basicInfo?.name || ''} ${manager.basicInfo?.surname || ''}`.trim();
           // Improve fallback using role if designation is missing
           reportingToPosition = manager.professionalInfo?.designation || manager.basicInfo?.designation || manager.role || 'HOD';
        }
        // Legacy Logic: Check for reportingRoleId
        else if (emp.reportingRoleId) {
          try {
            const reportingRole = await HierarchyRole.findById(emp.reportingRoleId);
            if (reportingRole) {
              reportingToPosition = `${reportingRole.designationName} (${reportingRole.institute})`;
            }
          } catch (err) {
            console.error('Error looking up reporting role for bulk create:', err);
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
            physicalDoj: joiningDate,
            expectedAppraisalDate: calculatedAppraisalDate,
            reportingTo: emp.reportingTo || '',
            reportingToPosition: reportingToPosition,
            reportingToName: reportingToName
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

        // Send Welcome Email
        await sendWelcomeEmail({
          name: user.username,
          email: user.email,
          username: emp.employeeId, // Use Employee ID for login credential
          password: defaultPassword,
          loginUrl: 'https://empsgniindia.app/login'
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
const validateBulkDataLegacy = async (req, res) => {
  try {
    const { employees: employeeData } = req.body;

    if (!employeeData || !Array.isArray(employeeData) || employeeData.length === 0) {
      return res.status(400).json({ message: 'Please provide employee data array' });
    }

    // Get all institutes and branches for validation
    const institutes = await Institute.find();
    const branches = await Branch.find().populate('institute');

    const validationResults = [];
    const employeeIdsInBatch = new Set();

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

      // Check for duplicate Employee ID in database
      if (emp.employeeId) {
        const existingProfile = await EmployeeProfile.findOne({ 'basicInfo.empId': emp.employeeId });
        if (existingProfile) {
          errors.push(`Employee ID '${emp.employeeId}' already exists in database`);
        }

        // Check for duplicate Employee ID within the batch
        if (employeeIdsInBatch.has(emp.employeeId)) {
          errors.push(`Employee ID '${emp.employeeId}' appears multiple times in this upload`);
        }
        employeeIdsInBatch.add(emp.employeeId);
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
        email: emp.email || '(missing)',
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

// ================== AUTO-FIX HELPER FUNCTIONS ==================

/**
 * Try to fix date format from various formats to YYYY-MM-DD
 */
const autoFixDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return { fixed: null, wasFixed: false };
  
  const original = dateStr.trim();
  
  // Already in correct format (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}$/.test(original)) {
    const parsed = new Date(original);
    if (!isNaN(parsed.getTime())) {
      return { fixed: original, wasFixed: false };
    }
  }
  
  // DD-MM-YYYY or DD/MM/YYYY format
  const ddmmyyyy = original.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
  if (ddmmyyyy) {
    const day = ddmmyyyy[1].padStart(2, '0');
    const month = ddmmyyyy[2].padStart(2, '0');
    const year = ddmmyyyy[3];
    const fixed = `${year}-${month}-${day}`;
    const parsed = new Date(fixed);
    if (!isNaN(parsed.getTime())) {
      return { fixed, wasFixed: true, suggestion: `Convert "${original}" → "${fixed}"` };
    }
  }
  
  // Try Excel serial number
  if (/^\d+$/.test(original) && parseInt(original) > 40000 && parseInt(original) < 50000) {
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + parseInt(original) * 24 * 60 * 60 * 1000);
    if (!isNaN(date.getTime())) {
      const fixed = date.toISOString().split('T')[0];
      return { fixed, wasFixed: true, suggestion: `Convert Excel date "${original}" → "${fixed}"` };
    }
  }
  
  return { fixed: null, wasFixed: false, error: `Cannot parse date "${original}". Use YYYY-MM-DD format.` };
};

/**
 * Try to fix email address
 */
const autoFixEmail = (email) => {
  if (!email || typeof email !== 'string') return { fixed: null, wasFixed: false, error: 'Email is required' };
  
  let fixed = email.trim().toLowerCase();
  let wasFixed = false;
  const suggestions = [];
  
  // Remove spaces
  if (fixed.includes(' ')) {
    fixed = fixed.replace(/\s+/g, '');
    wasFixed = true;
    suggestions.push('Removed spaces');
  }
  
  // Check for missing @
  if (!fixed.includes('@')) {
    const commonDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'gniindia.org', 'gnitc.ac.in'];
    for (const domain of commonDomains) {
      if (fixed.endsWith(domain)) {
        fixed = fixed.replace(domain, '@' + domain);
        wasFixed = true;
        suggestions.push(`Added missing @ before ${domain}`);
        break;
      }
    }
    
    if (!fixed.includes('@')) {
      return { 
        fixed: null, 
        wasFixed: false, 
        error: 'Missing @ symbol',
        suggestion: 'Add @ symbol (e.g., user@domain.com)'
      };
    }
  }
  
  // Check for valid domain
  const parts = fixed.split('@');
  if (parts.length !== 2 || !parts[1].includes('.')) {
    return { 
      fixed: null, 
      wasFixed: false, 
      error: 'Invalid email domain',
      suggestion: 'Email should have a valid domain (e.g., @gmail.com)'
    };
  }
  
  // Fix common typos in domains
  const domainTypos = {
    'gmial.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'yahooo.com': 'yahoo.com',
    'yaho.com': 'yahoo.com'
  };
  
  if (domainTypos[parts[1]]) {
    fixed = parts[0] + '@' + domainTypos[parts[1]];
    wasFixed = true;
    suggestions.push(`Fixed typo: ${parts[1]} → ${domainTypos[parts[1]]}`);
  }
  
  return { fixed, wasFixed, suggestions: suggestions.length > 0 ? suggestions : undefined };
};

/**
 * Auto-capitalize username properly
 */
const autoFixUsername = (username) => {
  if (!username || typeof username !== 'string') return { fixed: null, wasFixed: false };
  
  const original = username.trim();
  const fixed = original
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
  
  return {
    fixed,
    wasFixed: fixed !== original,
    suggestion: fixed !== original ? `Format: "User Name"` : undefined
  };
};

/**
 * Get all managers (HODs, Professors, etc.) for dropdowns
 * @route GET /api/employees/managers
 */
const getManagers = async (req, res) => {
  try {
    const managerRoles = ['HOD', 'Management', 'Director', 'Principal', 'General Administration', 'Professor', 'Associate Professor', 'Assistant Professor', 'Dean', 'Vice Principal'];
    
    const users = await User.find({ role: { $in: managerRoles } })
      .select('username role branch institute _id');
    
    const profiles = await EmployeeProfile.find({
      userId: { $in: users.map(u => u._id) }
    }).select('basicInfo.empId basicInfo.name basicInfo.surname userId');
    
    const managers = users.map(user => {
      const profile = profiles.find(p => p.userId.toString() === user._id.toString());
      return {
        _id: user._id,
        employeeId: profile?.basicInfo?.empId || '',
        name: profile ? `${profile.basicInfo.name} ${profile.basicInfo.surname}` : user.username,
        role: user.role,
        institute: user.institute,
        branch: user.branch,
        userId: user._id
      };
    }).filter(m => m.employeeId); // Only return managers with Employee IDs
    
    res.json(managers);
  } catch (error) {
    console.error('Error fetching managers:', error);
    res.status(500).json({ message: 'Failed to fetch managers' });
  }
};

/**
 * Get next available Employee ID with given prefix
 */
const getNextAvailableId = async (prefix = 'EMP') => {
  // Escape special regex characters to prevent injection
  const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedPrefix = escapeRegex(prefix);
  
  const profiles = await EmployeeProfile.find({
    'basicInfo.empId': { $regex: new RegExp(`^${escapedPrefix}`, 'i') }
  }).select('basicInfo.empId');
  
  const numbers = profiles
    .map(p => {
      const match = (p.basicInfo?.empId || '').match(new RegExp(`^${escapedPrefix}(\\d+)$`, 'i'));
      return match ? parseInt(match[1]) : 0;
    })
    .filter(n => !isNaN(n));
  
  const maxNum = numbers.length > 0 ? Math.max(...numbers) : 0;
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
};

// @desc    Enhanced bulk validation with auto-fix suggestions
// @route   POST /api/employees/bulk-validate-enhanced
// @access  Private (HR only)
const validateBulkDataEnhanced = async (req, res) => {
  console.log('validateBulkDataEnhanced started');
  try {
    const { employees: employeeData } = req.body;

    if (!employeeData || !Array.isArray(employeeData) || employeeData.length === 0) {
      return res.status(400).json({ message: 'Please provide employee data array' });
    }

    const institutes = await Institute.find();
    const branches = await Branch.find().populate('institute');
    
    // Get existing emails and employee IDs for duplicate checking
    const existingUsers = await User.find().select('email');
    // Get existing valid emails
    const existingEmails = new Set(existingUsers.filter(u => u.email).map(u => String(u.email).toLowerCase()));

    // Get potential reporting managers (HOD, Management, etc.)
    const managerRoles = ['HOD', 'Management', 'Director', 'Principal', 'General Administration', 'Professor', 'Associate Professor', 'Assistant Professor', 'Dean', 'Vice Principal'];
    
    const managerUsers = await User.find({ 
      role: { $in: managerRoles } 
    }).select('username role _id');
    
    const managerProfiles = await EmployeeProfile.find({
      userId: { $in: managerUsers.map(m => m._id) }
    }).select('basicInfo.empId userId basicInfo.name basicInfo.surname');
    
    // Get Hierarchy Roles for Role-based reporting
    const hierarchyRoles = await HierarchyRole.find();
    const roleIdMap = new Map();
    const roleNameMap = new Map();
    
    hierarchyRoles.forEach(r => {
      roleIdMap.set(r._id.toString(), r);
      if (r.designationName) {
        roleNameMap.set(String(r.designationName).toLowerCase(), r._id.toString());
        // Also map "Designation (Institute)" for comprehensive matching
        const fullName = `${r.designationName} (${r.institute})`.toLowerCase();
        roleNameMap.set(fullName, r._id.toString());
      }
    });

    const managerMap = new Map(); // EmpID (lowercase) -> { empId, name, role }
    const managerNameMap = new Map(); // Name (lowercase) -> EmpID

    managerProfiles.forEach(p => {
      const user = managerUsers.find(u => u._id.toString() === p.userId.toString());
      if (p.basicInfo?.empId && user) {
        const empId = p.basicInfo.empId;
        const fullName = `${p.basicInfo.name} ${p.basicInfo.surname}`.trim();
        const details = {
          empId: empId,
          name: fullName || user.username,
          role: user.role
        };
        managerMap.set(empId.toLowerCase(), details);
        
        // Map names for auto-fix matching
        if (fullName) {
          const lowerName = fullName.toLowerCase();
          // Avoid mapping collisions
          if (managerNameMap.has(lowerName)) { 
             managerNameMap.set(lowerName, 'AMBIGUOUS'); 
          } else {
             managerNameMap.set(lowerName, empId);
          }
        }
        if (user.username) {
           const lowerUser = user.username.toLowerCase();
           if (managerNameMap.has(lowerUser)) {
              // Mark as ambiguous if it collides (even with itself/other names, safety first)
              if (managerNameMap.get(lowerUser) !== empId) {
                  managerNameMap.set(lowerUser, 'AMBIGUOUS');
              }
           } else {
              managerNameMap.set(lowerUser, empId);
           }
        }
      }
    });
    
    const existingProfiles = await EmployeeProfile.find().select('basicInfo.empId userId').populate('userId', 'username email createdAt');
    const existingEmployeeIds = new Map();
    existingProfiles.forEach(p => {
      if (p.basicInfo?.empId) {
        existingEmployeeIds.set(p.basicInfo.empId.toLowerCase(), {
          employeeId: p.basicInfo.empId,
          username: p.userId?.username,
          email: p.userId?.email,
          createdAt: p.userId?.createdAt
        });
      }
    });

    const validationResults = [];
    const emailsInBatch = new Set();
    const employeeIdsInBatch = new Set();

    for (let i = 0; i < employeeData.length; i++) {
      const emp = employeeData[i];
      const rowNum = i + 1;
      const errors = [];
      const warnings = [];
      const autoFixes = [];
      let fixedData = { ...emp };

      // AUTO-FIX: Username
      if (emp.username) {
        const usernameResult = autoFixUsername(emp.username);
        if (usernameResult.wasFixed) {
          autoFixes.push({ field: 'username', original: emp.username, fixed: usernameResult.fixed, type: 'capitalization', suggestion: usernameResult.suggestion });
          fixedData.username = usernameResult.fixed;
        }
      } else {
        errors.push({ field: 'username', message: 'Username is required', type: 'required' });
      }

      // AUTO-FIX: Email
      if (emp.email) {
        const emailResult = autoFixEmail(emp.email);
        if (emailResult.error) {
          errors.push({ field: 'email', message: emailResult.error, type: 'invalid', suggestion: emailResult.suggestion });
        } else {
          if (emailResult.wasFixed) {
            autoFixes.push({ field: 'email', original: emp.email, fixed: emailResult.fixed, type: 'format', suggestions: emailResult.suggestions });
          }
          fixedData.email = emailResult.fixed;
          
          // Check email uniqueness in database
          if (existingEmails.has(fixedData.email.toLowerCase())) {
            errors.push({ field: 'email', message: `Email "${fixedData.email}" already exists in database`, type: 'duplicate_db' });
          }
          
          // Check email uniqueness in batch
          if (emailsInBatch.has(fixedData.email.toLowerCase())) {
            errors.push({ field: 'email', message: `Email "${fixedData.email}" appears multiple times in this upload`, type: 'duplicate_batch' });
          }
          emailsInBatch.add(fixedData.email.toLowerCase());
        }
      } else {
        errors.push({ field: 'email', message: 'Email is required', type: 'required' });
      }

      // AUTO-FIX: Joining Date
      if (emp.joiningDate) {
        const dateResult = autoFixDate(emp.joiningDate);
        if (dateResult.error) {
          errors.push({ field: 'joiningDate', message: dateResult.error, type: 'invalid', suggestion: 'Use YYYY-MM-DD format (e.g., 2024-01-15)' });
        } else if (dateResult.wasFixed) {
          autoFixes.push({ field: 'joiningDate', original: emp.joiningDate, fixed: dateResult.fixed, type: 'format', suggestion: dateResult.suggestion });
          fixedData.joiningDate = dateResult.fixed;
        } else {
          fixedData.joiningDate = dateResult.fixed;
        }
      } else {
        warnings.push({ field: 'joiningDate', message: 'No joining date provided, will default to today' });
      }

      // Validate Employee ID
      if (!emp.employeeId || emp.employeeId.trim() === '') {
        errors.push({ field: 'employeeId', message: 'Employee ID is required', type: 'required' });
      } else {
        const empIdLower = emp.employeeId.toLowerCase();
        if (existingEmployeeIds.has(empIdLower)) {
          const existing = existingEmployeeIds.get(empIdLower);
          const nextId = await getNextAvailableId(emp.employeeId.replace(/\d+$/, '') || 'EMP');
          errors.push({ field: 'employeeId', message: `Employee ID "${emp.employeeId}" already exists`, type: 'duplicate_db', existingData: existing, suggestion: `Use next available ID: ${nextId}`, autoFixValue: nextId });
        }
        if (employeeIdsInBatch.has(empIdLower)) {
          errors.push({ field: 'employeeId', message: `Employee ID "${emp.employeeId}" appears multiple times`, type: 'duplicate_batch' });
        }
        employeeIdsInBatch.add(empIdLower);
      }

      // Validate Role
      const validRoles = ['Employee', 'HOD', 'Management', 'General Administration'];
      if (!emp.role || emp.role.trim() === '') {
        errors.push({ field: 'role', message: 'Role is required', type: 'required' });
      } else if (!validRoles.includes(emp.role)) {
        errors.push({ field: 'role', message: `Invalid role "${emp.role}"`, type: 'invalid', validOptions: validRoles, suggestion: `Choose from: ${validRoles.join(', ')}` });
      }

      // Validate Institute
      let foundInstitute = null;
      if (!emp.instituteCode || emp.instituteCode.trim() === '') {
        errors.push({ field: 'instituteCode', message: 'Institute code is required', type: 'required' });
      } else {
        foundInstitute = institutes.find(i => i.code.toUpperCase() === emp.instituteCode.toUpperCase());
        if (!foundInstitute) {
          errors.push({ field: 'instituteCode', message: `Institute code "${emp.instituteCode}" not found`, type: 'invalid', validOptions: institutes.map(i => ({ code: i.code, name: i.name })), suggestion: `Valid codes: ${institutes.map(i => i.code).join(', ')}` });
        }
      }

      // Validate Branch
      const requiresBranch = ['Employee', 'HOD'].includes(emp.role);
      if (requiresBranch) {
        if (!emp.branchCode || emp.branchCode.trim() === '') {
          errors.push({ field: 'branchCode', message: 'Branch code is required for Employee/HOD roles', type: 'required' });
        } else if (foundInstitute) {
          const branch = branches.find(b => b.code.toUpperCase() === emp.branchCode.toUpperCase() && b.institute._id.toString() === foundInstitute._id.toString());
          if (!branch) {
            const validBranches = branches.filter(b => b.institute._id.toString() === foundInstitute._id.toString()).map(b => ({ code: b.code, name: b.name }));
            errors.push({ field: 'branchCode', message: `Branch code "${emp.branchCode}" not found`, type: 'invalid', validOptions: validBranches, suggestion: `Valid branches: ${validBranches.map(b => b.code).join(', ')}` });
          }
        }
      }
      
       // Replaced logic: Validate Reporting To (Manager EmpID OR Hierarchy Role)
       if ('reportingTo' in emp) {
         if (!emp.reportingTo || emp.reportingTo.trim() === '') {
            if (emp.role === 'Employee') {
              warnings.push({ field: 'reportingTo', message: 'Reporting Manager/Role is recommended for Employees' });
            }
         } else {
            const rtVal = String(emp.reportingTo).trim();
            const rtLower = rtVal.toLowerCase();
            let isValid = false;
            
            // 1. Check Manager EmpID
            if (managerMap.has(rtLower)) {
               isValid = true;
            }
            // 2. Check Hierarchy Role ID
            else if (roleIdMap.has(rtVal)) {
               isValid = true;
               fixedData.reportingRoleId = rtVal;
               fixedData.reportingTo = ''; // Clear EmpID to avoid confusion in creation
            }
            // 3. Check Hierarchy Role Name
            else if (roleNameMap.has(rtLower)) {
               isValid = true;
               const roleId = roleNameMap.get(rtLower);
               autoFixes.push({ field: 'reportingTo', original: rtVal, fixed: roleId, type: 'format', suggestion: 'Mapped to Hierarchy Role ID' });
               fixedData.reportingRoleId = roleId;
               fixedData.reportingTo = '';
            }
            
            if (!isValid) {
               errors.push({ field: 'reportingTo', message: `Reporting Manager "${rtVal}" not found (Name/ID) or Invalid Role`, type: 'invalid', suggestion: 'Use valid Employee ID or Role Name' });
            }
         }
       } else {
          // If reportingTo is missing, check if it's in the input as an empty string or just absent?
          // We handled empty string above.
       }
      // Determine row status
      let status = 'valid';
      if (errors.some(e => e.type === 'duplicate_db')) status = 'duplicate';
      else if (errors.length > 0) status = 'error';
      else if (warnings.length > 0 || autoFixes.length > 0) status = 'warning';

      validationResults.push({
        row: rowNum,
        status,
        originalData: emp,
        fixedData,
        errors,
        warnings,
        autoFixes,
        canAutoFix: autoFixes.length > 0,
        isValid: errors.length === 0
      });
    }

    const summary = {
      total: employeeData.length,
      valid: validationResults.filter(r => r.status === 'valid').length,
      errors: validationResults.filter(r => r.status === 'error').length,
      duplicates: validationResults.filter(r => r.status === 'duplicate').length,
      warnings: validationResults.filter(r => r.status === 'warning').length,
      autoFixable: validationResults.filter(r => r.canAutoFix).length
    };

    res.json({ message: `Validation complete. ${summary.valid} valid, ${summary.errors} errors, ${summary.duplicates} duplicates.`, summary, results: validationResults });

  } catch (error) {
    console.error('Enhanced validate bulk data error:', error);
    res.status(500).json({ message: 'Server error while validating data' });
  }
};

export {

  createEmployee,
  getAllEmployees,
  hardDeleteEmployee,
  deactivateEmployee,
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
  validateBulkDataLegacy as validateBulkData,
  validateBulkDataEnhanced,
  getManagers
};
