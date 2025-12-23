import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';

dotenv.config();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Create storage engine for different document types
const createStorage = (folder) => new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    const isImage = file.mimetype.startsWith('image/');
    
    return {
      folder: `hr-application/${folder}`,
      allowed_formats: ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx'],
      
      // FIX: Use 'auto' so Cloudinary handles PDFs correctly
      // This allows browser to view PDFs instead of forcing download
      resource_type: 'auto', 
      
      // Only apply transformation for images
      ...(isImage && { transformation: [{ quality: 'auto' }] })
    };
  }
});

// Different upload configurations
export const uploadProfilePicture = multer({
  storage: createStorage('profile-pictures'),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for profile picture'), false);
    }
  }
});

export const uploadDocument = multer({
  storage: createStorage('documents'),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and PDF files are allowed'), false);
    }
  }
});

export const uploadCertificate = multer({
  storage: createStorage('certificates'),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and PDF files are allowed'), false);
    }
  }
});

// Delete file from Cloudinary
// Note: When using resource_type: 'auto', you may need to specify the resource_type when deleting
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  try {
    // Pass resource_type to handle PDFs and other file types correctly
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    return { success: true };
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error);
    return { success: false, error };
  }
};

export default cloudinary;
