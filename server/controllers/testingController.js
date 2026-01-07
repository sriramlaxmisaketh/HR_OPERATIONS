import xlsx from 'xlsx';
import TeachingAppraisal from '../models/TeachingAppraisal.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import User from '../models/User.js';

/**
 * Parse uploaded Excel file and return preview data
 * POST /api/testing/upload
 */
export const uploadAppraisalData = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        // Parse the Excel file from buffer
        const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Convert to JSON with header row
        const rawData = xlsx.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

        if (rawData.length < 2) {
            return res.status(400).json({ message: 'Excel file must have at least a header row and one data row' });
        }

        const { section } = req.body;
        const currentSection = section || 'A';

        // Expected headers based on section
        let expectedHeaders = [];
        if (currentSection === '3') {
            expectedHeaders = ['Employee ID', 'Academic Year', 'Course Name', 'Course Year', 'Branch', 'Semester', 'Section', 'Subject Code', 'Subject Name', 'Scheduled Classes', 'Classes Held'];
        } else if (currentSection === 'B') {
            expectedHeaders = ['Employee ID', 'Year', 'Semester', 'Activity', 'Criteria', 'Credit Points', 'Doc Index'];
        } else {
            expectedHeaders = ['Employee ID', 'Year', 'Semester', 'Activity', 'Criteria', 'Credit Points', 'Doc Index'];
        }

        const headerRow = rawData[0].map(h => String(h).trim());

        // Validate headers
        const missingHeaders = expectedHeaders.filter(eh =>
            !headerRow.some(h => h.toLowerCase() === eh.toLowerCase())
        );

        if (missingHeaders.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Missing required headers: ${missingHeaders.join(', ')}`,
                expectedHeaders,
                receivedHeaders: headerRow
            });
        }

        // Find header indices
        const getIndex = (name) => headerRow.findIndex(h => h.toLowerCase() === name.toLowerCase());
        const indices = {
            empId: getIndex('Employee ID')
        };

        // Section specific indices
        if (currentSection === '3') {
            Object.assign(indices, {
                academicYear: getIndex('Academic Year'),
                courseName: getIndex('Course Name'),
                courseYear: getIndex('Course Year'),
                branch: getIndex('Branch'),
                semester: getIndex('Semester'),
                section: getIndex('Section'),
                subjectCode: getIndex('Subject Code'),
                subjectName: getIndex('Subject Name'),
                scheduledClasses: getIndex('Scheduled Classes'),
                classesHeld: getIndex('Classes Held')
            });
        } else {
            Object.assign(indices, {
                year: getIndex('Year'),
                semester: getIndex('Semester'),
                creditPoints: getIndex('Credit Points'),
                activity: getIndex('Activity'),
                criteria: getIndex('Criteria'),
                docIndex: getIndex('Doc Index')
            });
        }

        // Parse data rows
        const dataRows = rawData.slice(1);
        const parsedData = [];
        const errors = [];
        let validCount = 0;
        let invalidCount = 0;

        for (let i = 0; i < dataRows.length; i++) {
            const row = dataRows[i];
            const rowNum = i + 2;

            const empId = String(row[indices.empId] || '').trim();

            // Track field-level errors
            const fieldErrors = {};
            let hasFieldErrors = false;

            if (!empId) { fieldErrors.empId = 'Employee ID is required'; hasFieldErrors = true; }

            let rowData = {
                rowNumber: rowNum,
                empId
            };

            if (currentSection === '3') {
                const academicYear = String(row[indices.academicYear] || '').trim();
                const courseName = String(row[indices.courseName] || '').trim();
                const courseYear = String(row[indices.courseYear] || '').trim();
                const branch = String(row[indices.branch] || '').trim();
                const semester = String(row[indices.semester] || '').trim();
                const section = String(row[indices.section] || '').trim();
                const subjectCode = String(row[indices.subjectCode] || '').trim();
                const subjectName = String(row[indices.subjectName] || '').trim();
                const scheduledClasses = parseInt(row[indices.scheduledClasses]) || 0;
                const classesHeld = parseInt(row[indices.classesHeld]) || 0;

                rowData = {
                    ...rowData,
                    academicYear,
                    courseName,
                    courseYear,
                    branch,
                    semester,
                    section,
                    subjectCode,
                    subjectName,
                    scheduledClasses,
                    classesHeld
                };

                // Auto-calculate credit points, capped at 8
                let points = 0;
                if (scheduledClasses > 0) {
                    points = (classesHeld / scheduledClasses) * 4;
                }
                rowData.creditPointsFaculty = Math.min(parseFloat(points.toFixed(2)), 8);

                if (!academicYear) { fieldErrors.academicYear = 'Required'; hasFieldErrors = true; }
                if (!courseName) { fieldErrors.courseName = 'Required'; hasFieldErrors = true; }
                if (!subjectCode) { fieldErrors.subjectCode = 'Required'; hasFieldErrors = true; }
                if (!subjectName) { fieldErrors.subjectName = 'Required'; hasFieldErrors = true; }
                if (scheduledClasses < 0) { fieldErrors.scheduledClasses = 'Invalid'; hasFieldErrors = true; }

            } else {
                const year = String(row[indices.year] || '').trim();
                const semester = String(row[indices.semester] || '').trim();
                const creditPoints = parseFloat(row[indices.creditPoints]) || 0;
                const activity = String(row[indices.activity] || '').trim();
                const criteria = String(row[indices.criteria] || '').trim();
                const docIndex = String(row[indices.docIndex] || '').trim();

                rowData = { ...rowData, year, semester, activity, criteria, creditPointsFaculty: creditPoints, supportingDocIndex: docIndex };

                if (!year) { fieldErrors.year = 'Required'; hasFieldErrors = true; }
                if (!semester) { fieldErrors.semester = 'Required'; hasFieldErrors = true; }
                if (!activity) { fieldErrors.activity = 'Required'; hasFieldErrors = true; }
                if (creditPoints < 0 || creditPoints > 5) { fieldErrors.creditPoints = '0-5'; hasFieldErrors = true; }
            }

            rowData.fieldErrors = fieldErrors;

            // Find user by empId in EmployeeProfile
            let userId = null;
            let employeeName = 'Unknown';
            let status = hasFieldErrors ? 'invalid' : 'valid';

            if (empId) {
                // Determine if we need to look up
                const profile = await EmployeeProfile.findOne({ 'basicInfo.empId': empId }).populate('userId');

                if (!profile) {
                    status = 'not_found';
                    fieldErrors.empId = 'Employee not found';
                    errors.push({ row: rowNum, empId, message: 'Employee not found' });
                } else {
                    userId = profile.userId?._id;
                    employeeName = profile.basicInfo?.name || profile.userId?.username || 'Unknown';

                    if (profile.appraisalStatus?.isActive === false) {
                        status = 'locked';
                        fieldErrors.empId = 'Appraisal is locked';
                        errors.push({ row: rowNum, empId, message: 'Appraisal is locked' });
                    }
                }
            }

            if (status === 'valid') validCount++;
            else invalidCount++;

            parsedData.push({
                ...rowData,
                employeeName,
                userId: userId ? userId.toString() : null,
                status
            });
        }

        res.json({
            success: true,
            totalRows: parsedData.length,
            validRows: validCount,
            invalidRows: invalidCount,
            data: parsedData,
            errors
        });

    } catch (error) {
        console.error('Error parsing Excel file:', error);
        res.status(500).json({ message: 'Failed to parse Excel file', error: error.message });
    }
};

/**
 * Confirm and save verified appraisal data
 * POST /api/testing/confirm
 */
export const confirmAppraisalData = async (req, res) => {
    try {
        const { data, academicYear, section = 'A' } = req.body;

        if (!data || !Array.isArray(data) || data.length === 0) {
            return res.status(400).json({ message: 'No data provided' });
        }

        if (!academicYear) {
            return res.status(400).json({ message: 'Academic year is required' });
        }

        const results = {
            success: 0,
            failed: 0,
            details: []
        };

        // Group data by userId for batch updates
        const groupedByUser = {};
        for (const item of data) {
            if (item.status !== 'valid' || !item.userId) continue;

            if (!groupedByUser[item.userId]) {
                groupedByUser[item.userId] = [];
            }

            // Map item to schema fields
            if (section === '3') {
                groupedByUser[item.userId].push({
                    academicYear: item.academicYear,
                    courseName: item.courseName,
                    courseYear: item.courseYear,
                    branch: item.branch || '',
                    semester: item.semester,
                    section: item.section,
                    subjectCode: item.subjectCode,
                    subjectName: item.subjectName,
                    scheduledClasses: item.scheduledClasses || 0,
                    classesHeld: item.classesHeld || 0,
                    creditPointsFaculty: Math.min(item.creditPointsFaculty || 0, 8),
                    supportingDocIndex: '',
                    supportingDoc: '',
                    creditPointsAuthority: 0,
                    isLocked: true
                });
            } else if (section === 'B') {
                groupedByUser[item.userId].push({
                    year: item.year,
                    semester: item.semester,
                    activity: item.activity,
                    criteria: item.criteria,
                    creditPointsFaculty: Math.min(item.creditPointsFaculty || 0, 5),
                    supportingDocIndex: item.supportingDocIndex || '',
                    supportingDoc: '',
                    creditPointsAuthority: 0,
                    isLocked: true
                });
            } else {
                groupedByUser[item.userId].push({
                    year: item.year,
                    semester: item.semester,
                    activity: item.activity,
                    criteria: item.criteria,
                    creditPointsFaculty: Math.min(item.creditPointsFaculty || 0, 5),
                    supportingDocIndex: item.supportingDocIndex || '',
                    supportingDoc: '',
                    creditPointsAuthority: 0,
                    isLocked: true
                });
            }
        }

        // Update each user's appraisal
        for (const [userId, entries] of Object.entries(groupedByUser)) {
            try {
                // Find or create appraisal for this user and academic year
                let appraisal = await TeachingAppraisal.findOne({ userId, academicYear });

                if (!appraisal) {
                    // Get user profile for employee info
                    const profile = await EmployeeProfile.findOne({ userId }).populate('userId');

                    appraisal = new TeachingAppraisal({
                        employeeId: profile?._id, // Required: EmployeeProfile ObjectId
                        userId,
                        academicYear,
                        sectionA: [],
                        sectionAAverageWeightage: 0,
                        sectionB: [],
                        sectionBAverageWeightage: 0,
                        section3: [],
                        section3AverageWeightage: 0
                    });
                }

                // Add entries to the correct section based on 'section' parameter
                if (section === '3') {
                    appraisal.section3.push(...entries);
                } else if (section === 'B') {
                    appraisal.sectionB.push(...entries);
                } else {
                    appraisal.sectionA.push(...entries);
                }

                await appraisal.save();

                results.success += entries.length;
                results.details.push({ userId, entriesAdded: entries.length, status: 'success' });

            } catch (err) {
                console.error(`Failed to update user ${userId}:`, err);
                results.failed += groupedByUser[userId].length;
                results.details.push({ userId, status: 'failed', error: err.message });
            }
        }

        res.json({
            success: true,
            message: `Successfully added ${results.success} entries. Failed: ${results.failed}`,
            results
        });

    } catch (error) {
        console.error('Error confirming appraisal data:', error);
        res.status(500).json({ message: 'Failed to save appraisal data', error: error.message });
    }
};
