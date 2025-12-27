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

    // Base certificate types (simple)
    const simpleTypes = ['matriculation', 'intermediate', 'ug', 'pg', 'phd', 'experience', 'other'];

    // Dynamic certificate type patterns for education arrays and certifications
    // Matches: ugDegree_0, ugConsolidated_1, pgDegree_0, phdCertificate_0, phdThesis_0, 
    //          nptel_0, addCourse_1, netSetCert, gateCert, etc.
    const dynamicPatterns = [
      /^ugDegree_\d+$/,
      /^ugConsolidated_\d+$/,
      /^pgDegree_\d+$/,
      /^pgConsolidated_\d+$/,
      /^phdCertificate_\d+$/,
      /^phdThesis_\d+$/,
      /^nptel_\d+$/,
      /^addCourse_\d+$/,
      /^netSetCert$/,
      /^gateCert$/,
      /^experienceCertificate_\d+$/,
      /^journalProof_\d+$/,
      /^patentProof_\d+$/,
      /^bookProof_\d+$/,
      /^grantProof_\d+$/,
      /^consultancyProof_\d+$/,
      /^moocsCertificate_\d+$/,
      /^participationCertificate_\d+$/,
      /^jntuhProof$/,
      /^aicteProof$/
    ];

    const isValidType = simpleTypes.includes(certificateType) ||
      dynamicPatterns.some(pattern => pattern.test(certificateType));

    if (!isValidType) {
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

    const fileUrl = req.file.path;

    // Handle dynamic education certificate types - store in the education arrays
    if (certificateType.startsWith('ugDegree_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.educationUG) profile.educationUG = [];
      while (profile.educationUG.length <= index) {
        profile.educationUG.push({});
      }
      profile.educationUG[index].degreeCertificate = fileUrl;
      profile.markModified('educationUG');
    } else if (certificateType.startsWith('ugConsolidated_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.educationUG) profile.educationUG = [];
      while (profile.educationUG.length <= index) {
        profile.educationUG.push({});
      }
      profile.educationUG[index].consolidatedMarks = fileUrl;
      profile.markModified('educationUG');
    } else if (certificateType.startsWith('pgDegree_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.educationPG) profile.educationPG = [];
      while (profile.educationPG.length <= index) {
        profile.educationPG.push({});
      }
      profile.educationPG[index].degreeCertificate = fileUrl;
      profile.markModified('educationPG');
    } else if (certificateType.startsWith('pgConsolidated_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.educationPG) profile.educationPG = [];
      while (profile.educationPG.length <= index) {
        profile.educationPG.push({});
      }
      profile.educationPG[index].consolidatedMarks = fileUrl;
      profile.markModified('educationPG');
    } else if (certificateType.startsWith('phdCertificate_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.educationPhD) profile.educationPhD = [];
      while (profile.educationPhD.length <= index) {
        profile.educationPhD.push({});
      }
      profile.educationPhD[index].phdCertificate = fileUrl;
      profile.markModified('educationPhD');
    } else if (certificateType.startsWith('phdThesis_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.educationPhD) profile.educationPhD = [];
      while (profile.educationPhD.length <= index) {
        profile.educationPhD.push({});
      }
      profile.educationPhD[index].thesis = fileUrl;
      profile.markModified('educationPhD');
    } else if (certificateType.startsWith('nptel_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.certifications) profile.certifications = {};
      if (!profile.certifications.nptelCourses) profile.certifications.nptelCourses = [];
      while (profile.certifications.nptelCourses.length <= index) {
        profile.certifications.nptelCourses.push({});
      }
      profile.certifications.nptelCourses[index].certificate = fileUrl;
      profile.markModified('certifications');
    } else if (certificateType.startsWith('addCourse_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.certifications) profile.certifications = {};
      if (!profile.certifications.additionalCourses) profile.certifications.additionalCourses = [];
      while (profile.certifications.additionalCourses.length <= index) {
        profile.certifications.additionalCourses.push({});
      }
      profile.certifications.additionalCourses[index].certificate = fileUrl;
      profile.markModified('certifications');
    } else if (certificateType === 'netSetCert') {
      if (!profile.certifications) profile.certifications = {};
      profile.certifications.netSetCertificate = fileUrl;
      profile.markModified('certifications');
    } else if (certificateType === 'gateCert') {
      if (!profile.certifications) profile.certifications = {};
      profile.certifications.gateCertificate = fileUrl;
      profile.markModified('certifications');
    } else if (certificateType.startsWith('experienceCertificate_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.professionalExperience) profile.professionalExperience = [];
      while (profile.professionalExperience.length <= index) {
        profile.professionalExperience.push({});
      }
      profile.professionalExperience[index].experienceCertificate = fileUrl;
      profile.markModified('professionalExperience');
    } else if (certificateType.startsWith('journalProof_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.journalArticles) profile.journalArticles = [];
      while (profile.journalArticles.length <= index) {
        profile.journalArticles.push({});
      }
      profile.journalArticles[index].proofOfPublication = fileUrl;
      profile.markModified('journalArticles');
    } else if (certificateType.startsWith('patentProof_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.patents) profile.patents = [];
      while (profile.patents.length <= index) {
        profile.patents.push({});
      }
      profile.patents[index].proofDocument = fileUrl;
      profile.markModified('patents');
    } else if (certificateType.startsWith('bookProof_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.books) profile.books = [];
      while (profile.books.length <= index) {
        profile.books.push({});
      }
      profile.books[index].proofDocument = fileUrl;
      profile.markModified('books');
    } else if (certificateType.startsWith('grantProof_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.grants) profile.grants = [];
      while (profile.grants.length <= index) {
        profile.grants.push({});
      }
      profile.grants[index].proofDocument = fileUrl;
      profile.markModified('grants');
    } else if (certificateType.startsWith('consultancyProof_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.consultancy) profile.consultancy = [];
      while (profile.consultancy.length <= index) {
        profile.consultancy.push({});
      }
      profile.consultancy[index].proofDocument = fileUrl;
      profile.markModified('consultancy');
    } else if (certificateType.startsWith('moocsCertificate_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.moocsCertifications) profile.moocsCertifications = [];
      while (profile.moocsCertifications.length <= index) {
        profile.moocsCertifications.push({});
      }
      profile.moocsCertifications[index].certificate = fileUrl;
      profile.markModified('moocsCertifications');
    } else if (certificateType.startsWith('participationCertificate_')) {
      const index = parseInt(certificateType.split('_')[1]);
      if (!profile.participations) profile.participations = [];
      while (profile.participations.length <= index) {
        profile.participations.push({});
      }
      profile.participations[index].certificate = fileUrl;
      profile.markModified('participations');
    } else if (certificateType === 'jntuhProof') {
      if (!profile.registrationIds) profile.registrationIds = {};
      profile.registrationIds.jntuhProof = fileUrl;
      profile.markModified('registrationIds');
    } else if (certificateType === 'aicteProof') {
      if (!profile.registrationIds) profile.registrationIds = {};
      profile.registrationIds.aicteProof = fileUrl;
      profile.markModified('registrationIds');
    } else {
      // Simple certificate types (matriculation, intermediate, etc.)
      profile.certificates[certificateType] = {
        url: fileUrl,
        uploadedAt: new Date()
      };
    }

    await profile.save();

    res.json({
      success: true,
      message: `${certificateType} certificate uploaded successfully`,
      url: fileUrl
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

// @desc    Upload appraisal document (supporting docs for appraisal form)
// @route   POST /api/upload/appraisal-document
// @access  Private (Employee)
router.post('/appraisal-document', requireEmployee, uploadCertificate.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Just upload to Cloudinary and return the URL
    // The appraisal controller will handle storing this in the appraisal document
    res.json({
      success: true,
      message: 'Appraisal document uploaded successfully',
      url: req.file.path
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: error.message || 'Upload failed' });
  }
});

export default router;
