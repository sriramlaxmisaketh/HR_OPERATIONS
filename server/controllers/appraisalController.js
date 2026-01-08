import TeachingAppraisal from '../models/TeachingAppraisal.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import User from '../models/User.js';
import { createNotification } from './notificationController.js';

// Get current employee's appraisal for a specific academic year
export const getMyAppraisal = async (req, res) => {
  try {
    const { academicYear } = req.query;
    const userId = req.user._id;

    // First get the employee profile
    const employeeProfile = await EmployeeProfile.findOne({ userId })
      .populate({
        path: 'userId',
        populate: [
          { path: 'institute', select: 'name code type' },
          { path: 'branch', select: 'name code' }
        ]
      });

    if (!employeeProfile) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Check if appraisal is activated for this employee
    const isAppraisalActive = employeeProfile.appraisalStatus?.isActive || false;

    // Get or create appraisal for the academic year
    let appraisal = await TeachingAppraisal.findOne({
      userId,
      academicYear: academicYear || getCurrentAcademicYear()
    });

    // Return employee info along with appraisal data
    const employeeInfo = {
      empId: employeeProfile.basicInfo?.empId || '',
      name: `${employeeProfile.basicInfo?.salutation || ''} ${employeeProfile.basicInfo?.name || ''} ${employeeProfile.basicInfo?.surname || ''}`.trim(),
      college: employeeProfile.userId?.institute?.name || '',
      department: employeeProfile.professionalInfo?.departmentName || '',
      designation: employeeProfile.professionalInfo?.designation || '',
      doj: employeeProfile.professionalInfo?.doj || null,
      dob: employeeProfile.basicInfo?.dateOfBirth || null,
      workloadTheory: employeeProfile.professionalInfo?.workloadTheory || 0,
      workloadLabs: employeeProfile.professionalInfo?.workloadLabs || 0,
      expectedAppraisalDate: employeeProfile.professionalInfo?.expectedAppraisalDate || null,
      appraisalDeadline: employeeProfile.appraisalStatus?.deadline || null,
      appraisalStatusInfo: employeeProfile.appraisalStatus?.status || 'pending'
    };

    res.json({
      isAppraisalActive,
      employeeInfo,
      appraisal: appraisal || null,
      academicYear: academicYear || getCurrentAcademicYear()
    });
  } catch (error) {
    console.error('Get appraisal error:', error);
    res.status(500).json({ message: 'Server error fetching appraisal' });
  }
};

// Create or update appraisal
export const saveAppraisal = async (req, res) => {
  try {
    const userId = req.user._id;
    const { academicYear, sectionA, sectionB, section3 } = req.body;

    // Get employee profile
    const employeeProfile = await EmployeeProfile.findOne({ userId });
    if (!employeeProfile) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Check if appraisal is unlocked
    if (!employeeProfile.appraisalStatus?.isActive) {
      return res.status(403).json({
        message: 'Appraisal is not activated. Please contact HR.'
      });
    }

    // Find existing or create new
    let appraisal = await TeachingAppraisal.findOne({ userId, academicYear });

    if (appraisal) {
      // Update existing
      if (sectionA !== undefined) {
        appraisal.sectionA = sectionA || [];
      }
      if (sectionB !== undefined) {
        appraisal.sectionB = sectionB || [];
      }
      if (section3 !== undefined) {
        appraisal.section3 = section3 || [];
      }
      await appraisal.save();
    } else {
      // Create new
      appraisal = new TeachingAppraisal({
        employeeId: employeeProfile._id,
        userId,
        academicYear,
        sectionA: sectionA || [],
        sectionB: sectionB || [],
        section3: section3 || [],
        isUnlocked: true
      });
      await appraisal.save();
    }

    res.json({
      message: 'Appraisal saved successfully',
      appraisal
    });
  } catch (error) {
    console.error('Save appraisal error:', error);
    res.status(500).json({ message: 'Server error saving appraisal' });
  }
};

// Submit appraisal for review
export const submitAppraisal = async (req, res) => {
  try {
    const userId = req.user._id;
    const { academicYear } = req.body;

    const appraisal = await TeachingAppraisal.findOne({ userId, academicYear });

    if (!appraisal) {
      return res.status(404).json({ message: 'Appraisal not found' });
    }

    // Manual Validation: Ensure Section A, Section B, and Section 3 are complete
    // Validation helper
    const isSectionComplete = (section, requiredFields) => {
      if (!section || section.length === 0) return false;
      return section.every(row => {
        return requiredFields.every(field => {
          const val = row[field];
          if (typeof val === 'string') return val.trim().length > 0;
          if (typeof val === 'number') return true; // 0 is valid
          return !!val;
        }) && (row.supportingDoc || row.supportingDocIndex); // Require document proof if needed? Let's stick to basics first
      });
    };

    // Specific validation for Section 3
    const isSection3Complete = (section) => {
      if (!section || section.length === 0) return false;
      return section.every(row => 
        row.academicYear && 
        row.courseName && 
        row.courseYear && 
        row.semester && 
        row.section && 
        row.subjectCode && 
        row.subjectName
      );
    };

    // Check Section A (Basic fields + activity)
    const isSecAValid = isSectionComplete(appraisal.sectionA, ['year', 'semester', 'activity', 'criteria']);
    if (!isSecAValid) {
        return res.status(400).json({ message: 'Section A is incomplete. Please fill all required fields.' });
    }
    
    // Check Section B (Basic fields + activity)
    // Note: If no Section B is required it might be empty? Assuming required based on frontend logic.
    const isSecBValid = isSectionComplete(appraisal.sectionB, ['year', 'semester', 'activity', 'criteria']);
    if (!isSecBValid) {
        return res.status(400).json({ message: 'Section B is incomplete. Please fill all required fields.' });
    }

    // Check Section 3
    const isSec3Valid = isSection3Complete(appraisal.section3);
    if (!isSec3Valid) {
        return res.status(400).json({ message: 'Section 3 (Teaching Process) is incomplete. Please fill all required fields.' });
    }

    appraisal.status = 'submitted';
    appraisal.submittedAt = new Date();
    await appraisal.save();

    // Notify HOD
    try {
      // Find HOD of the same branch
      const hod = await User.findOne({
        role: 'HOD',
        branch: req.user.branch,
        institute: req.user.institute // Ensure same institute
      });

      if (hod) {
        await createNotification({
          recipient: hod._id,
          sender: userId,
          type: 'appraisal',
          title: 'New Appraisal Submitted',
          message: `A new appraisal has been submitted for ${academicYear}.`,
          link: '/appraisals', // Navigate to appraisals tab
          metadata: { appraisalId: appraisal._id }
        });
      }
    } catch (notifyError) {
      console.error('Notification error:', notifyError);
      // Don't fail the request if notification fails
    }

    res.json({
      message: 'Appraisal submitted successfully',
      appraisal
    });
  } catch (error) {
    console.error('Submit appraisal error:', error);
    res.status(500).json({ message: 'Server error submitting appraisal' });
  }
};

// HR: Activate appraisal for an employee
export const activateAppraisal = async (req, res) => {
  try {
    const { employeeProfileId } = req.params;
    const hrUserId = req.user._id;

    const employeeProfile = await EmployeeProfile.findById(employeeProfileId);
    if (!employeeProfile) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    employeeProfile.appraisalStatus = {
      isActive: true,
      activatedAt: new Date(),
      activatedBy: hrUserId
    };
    await employeeProfile.save();

    res.json({
      message: 'Appraisal activated for employee',
      employeeProfile
    });
  } catch (error) {
    console.error('Activate appraisal error:', error);
    res.status(500).json({ message: 'Server error activating appraisal' });
  }
};

// HR: Deactivate appraisal for an employee
export const deactivateAppraisal = async (req, res) => {
  try {
    const { employeeProfileId } = req.params;

    const employeeProfile = await EmployeeProfile.findById(employeeProfileId);
    if (!employeeProfile) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    employeeProfile.appraisalStatus = {
      isActive: false,
      activatedAt: null,
      activatedBy: null
    };
    await employeeProfile.save();

    res.json({
      message: 'Appraisal deactivated for employee',
      employeeProfile
    });
  } catch (error) {
    console.error('Deactivate appraisal error:', error);
    res.status(500).json({ message: 'Server error deactivating appraisal' });
  }
};

// HR: Get all appraisals for review
export const getAllAppraisals = async (req, res) => {
  try {
    const { status, academicYear } = req.query;

    const query = {};
    if (status) query.status = status;
    if (academicYear) query.academicYear = academicYear;

    const appraisals = await TeachingAppraisal.find(query)
      .populate({
        path: 'employeeId',
        select: 'basicInfo professionalInfo',
        populate: {
          path: 'userId',
          select: 'institute branch',
          populate: [
            { path: 'institute', select: 'name' },
            { path: 'branch', select: 'name' }
          ]
        }
      })
      .sort({ submittedAt: -1 });

    res.json(appraisals);
  } catch (error) {
    console.error('Get all appraisals error:', error);
    res.status(500).json({ message: 'Server error fetching appraisals' });
  }
};

// Helper function to get current academic year
function getCurrentAcademicYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  // Academic year starts in June (month 5)
  if (month >= 5) { // June onwards
    return `${year}-${(year + 1).toString().slice(-2)}`;
  } else {
    return `${year - 1}-${year.toString().slice(-2)}`;
  }
}
