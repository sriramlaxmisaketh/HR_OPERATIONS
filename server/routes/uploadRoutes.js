import express from 'express';
import { protect, requireEmployee } from '../middleware/authMiddleware.js';
import { uploadProfilePicture, uploadDocument, uploadCertificate } from '../config/cloudinary.js';
import EmployeeProfile from '../models/EmployeeProfile.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// @desc    Upload profile picture
// @route   POST /api/upload/profile-picture
// @access  Private (Employee)
router.post('/profile-picture', requireEmployee, uploadProfilePicture.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const profile = await EmployeeProfile.findOne({ userId: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    // Update profile with new picture URL
    profile.basicInfo.profilePicture = req.file.path;
    await profile.save();

    res.json({
      success: true,
      message: 'Profile picture uploaded successfully',
      url: req.file.path
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: error.message || 'Upload failed' });
  }
});

// @desc    Upload document (Aadhar, PAN, Voter ID, Passport)
// @route   POST /api/upload/document/:documentType
// @access  Private (Employee)
router.post('/document/:documentType', requireEmployee, uploadDocument.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { documentType } = req.params;
    const validTypes = ['aadhar', 'pan', 'voterId', 'passport'];
    
    if (!validTypes.includes(documentType)) {
      return res.status(400).json({ message: 'Invalid document type' });
    }

    const profile = await EmployeeProfile.findOne({ userId: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    // Initialize documents object if not exists
    if (!profile.documents) {
      profile.documents = {};
    }

    // Store document URL
    profile.documents[documentType] = {
      url: req.file.path,
      uploadedAt: new Date()
    };
    await profile.save();

    res.json({
      success: true,
      message: `${documentType} uploaded successfully`,
      url: req.file.path
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: error.message || 'Upload failed' });
  }
});

// @desc    Upload certificate
// @route   POST /api/upload/certificate/:certificateType
// @access  Private (Employee)
router.post('/certificate/:certificateType', requireEmployee, uploadCertificate.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { certificateType } = req.params;
    const validTypes = ['matriculation', 'intermediate', 'ug', 'pg', 'phd', 'experience', 'other'];
    
    if (!validTypes.includes(certificateType)) {
      return res.status(400).json({ message: 'Invalid certificate type' });
    }

    const profile = await EmployeeProfile.findOne({ userId: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    // Initialize certificates object if not exists
    if (!profile.certificates) {
      profile.certificates = {};
    }

    // Store certificate URL
    profile.certificates[certificateType] = {
      url: req.file.path,
      uploadedAt: new Date()
    };
    await profile.save();

    res.json({
      success: true,
      message: `${certificateType} certificate uploaded successfully`,
      url: req.file.path
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: error.message || 'Upload failed' });
  }
});

// @desc    Delete uploaded file
// @route   DELETE /api/upload/:fileType/:documentType
// @access  Private (Employee)
router.delete('/:fileType/:documentType', requireEmployee, async (req, res) => {
  try {
    const { fileType, documentType } = req.params;
    
    const profile = await EmployeeProfile.findOne({ userId: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    if (fileType === 'document' && profile.documents?.[documentType]) {
      profile.documents[documentType] = null;
    } else if (fileType === 'certificate' && profile.certificates?.[documentType]) {
      profile.certificates[documentType] = null;
    } else {
      return res.status(404).json({ message: 'File not found' });
    }

    await profile.save();
    res.json({ success: true, message: 'File deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ message: 'Delete failed' });
  }
});

export default router;
