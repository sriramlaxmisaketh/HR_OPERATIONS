import HRProfile from '../models/HRProfile.js';
import User from '../models/User.js';

// @desc    Get current HR profile
// @route   GET /api/hr/profile
// @access  Private (HR only)
export const getHRProfile = async (req, res) => {
    try {
        let profile = await HRProfile.findOne({ userId: req.user._id }).populate('userId', 'username email role');

        if (!profile) {
            // Create empty profile if it doesn't exist
            profile = await HRProfile.create({
                userId: req.user._id,
                personalInfo: {
                    email: req.user.username // Default to username if it looks like email, or empty
                },
                professionalInfo: {
                    employeeId: ''
                }
            });
            profile = await profile.populate('userId', 'username email role');
        }

        // Ensure properly formatted avatar path
        if (profile.personalInfo && profile.personalInfo.profilePicture) {
            // Just ensure it's a string, frontend handles the URL construction
        }

        res.json(profile);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update HR profile
// @route   PUT /api/hr/profile
// @access  Private (HR only)
export const updateHRProfile = async (req, res) => {
    try {
        const { personalInfo, professionalInfo } = req.body;

        let profile = await HRProfile.findOne({ userId: req.user._id });

        if (!profile) {
            profile = new HRProfile({ userId: req.user._id });
        }

        if (personalInfo) {
            profile.personalInfo = { ...profile.personalInfo, ...personalInfo };
            // Add specific logic for profilePicture if it's part of personalInfo and needs special handling
            if (personalInfo.profilePicture !== undefined) {
                profile.personalInfo.profilePicture = personalInfo.profilePicture;
            }
        }

        if (professionalInfo) {
            profile.professionalInfo = { ...profile.professionalInfo, ...professionalInfo };
            
             // Ensure employeeId is updated if provided
            if (professionalInfo.employeeId !== undefined) {
                 profile.professionalInfo.employeeId = professionalInfo.employeeId;
            }
        }

        const updatedProfile = await profile.save();
        res.json(updatedProfile);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Upload profile avatar
// @route   POST /api/hr/profile/avatar
// @access  Private (HR only)
export const uploadAvatar = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Please upload a file' });
        }

        let profile = await HRProfile.findOne({ userId: req.user._id });

        if (!profile) {
            profile = new HRProfile({ userId: req.user._id });
        }

        // Store Cloudinary URL
        profile.personalInfo.profilePicture = req.file.path;
        await profile.save();

        res.json({
            message: 'Image uploaded successfully',
            profilePicture: profile.personalInfo.profilePicture
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};
