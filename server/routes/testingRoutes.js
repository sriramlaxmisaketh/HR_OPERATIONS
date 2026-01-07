import express from 'express';
import multer from 'multer';
import { uploadAppraisalData, confirmAppraisalData } from '../controllers/testingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Use memory storage for Excel files
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
            'application/vnd.ms-excel', // .xls
            'text/csv' // .csv
        ];
        if (allowedTypes.includes(file.mimetype) ||
            file.originalname.endsWith('.xlsx') ||
            file.originalname.endsWith('.xls') ||
            file.originalname.endsWith('.csv')) {
            cb(null, true);
        } else {
            cb(new Error('Only Excel files (.xlsx, .xls) and CSV files are allowed'), false);
        }
    },
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// All routes require Testing role
router.use(protect, authorize('Testing', 'HR'));

// Upload and parse Excel file
router.post('/upload', upload.single('file'), uploadAppraisalData);

// Confirm and save parsed data
router.post('/confirm', confirmAppraisalData);

export default router;
