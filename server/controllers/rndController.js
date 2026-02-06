/**
 * R&D Controller
 * Handles Research & Development portal API endpoints
 */

import User from '../models/User.js';
import EmployeeProfile from '../models/EmployeeProfile.js';
import TeachingAppraisal from '../models/TeachingAppraisal.js';

/**
 * Get R&D Dashboard Statistics
 * Returns overview stats for research activities
 */
export const getDashboardStats = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);

        if (!user || user.role !== 'R&D') {
            return res.status(403).json({ message: 'Access denied. R&D role required.' });
        }

        // Get total researchers (faculty with research profiles)
        const totalResearchers = await EmployeeProfile.countDocuments({
            status: 'active'
        });

        // Get active projects (mock data for now - can be replaced with actual Project model)
        const activeProjects = 24;
        const totalPublications = 156;
        const activeExperiments = 12;
        const completedProjects = 18;
        const ongoingDevelopments = 6;

        // Get recent submissions
        const recentSubmissions = await TeachingAppraisal.find({
            status: 'submitted'
        })
            .sort({ submittedAt: -1 })
            .limit(5)
            .populate('employeeProfile', 'basicInfo personalInfo')
            .lean();

        res.json({
            totalResearchers,
            activeProjects,
            totalPublications,
            activeExperiments,
            completedProjects,
            ongoingDevelopments,
            totalBudget: '₹2.5Cr',
            utilizationRate: 78,
            recentSubmissions: recentSubmissions.map(sub => ({
                id: sub._id,
                employeeName: sub.employeeProfile?.personalInfo?.name ||
                    sub.employeeProfile?.basicInfo?.name || 'Unknown',
                submittedAt: sub.submittedAt,
                academicYear: sub.academicYear
            }))
        });
    } catch (error) {
        console.error('Error fetching R&D dashboard stats:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Get Research Faculty
 * Returns list of faculty with research profiles
 */
export const getResearchFaculty = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);

        if (!user || user.role !== 'R&D') {
            return res.status(403).json({ message: 'Access denied. R&D role required.' });
        }

        const {
            search,
            department,
            designation,
            researchArea,
            page = 1,
            limit = 10
        } = req.query;

        // Build query
        const query = { status: 'active' };

        if (search) {
            query.$or = [
                { 'personalInfo.name': { $regex: search, $options: 'i' } },
                { 'basicInfo.name': { $regex: search, $options: 'i' } },
                { 'basicInfo.empId': { $regex: search, $options: 'i' } }
            ];
        }

        if (department) {
            query['basicInfo.branch'] = department;
        }

        if (designation) {
            query['basicInfo.designation'] = designation;
        }

        // Get faculty
        const faculty = await EmployeeProfile.find(query)
            .sort({ 'personalInfo.name': 1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit))
            .lean();

        const total = await EmployeeProfile.countDocuments(query);

        // Format response with research metrics (mock data for now)
        const formattedFaculty = faculty.map(f => ({
            id: f._id,
            empId: f.basicInfo?.empId,
            name: f.personalInfo?.name || f.basicInfo?.name,
            email: f.contactInfo?.personalEmail || f.contactInfo?.officialEmail,
            department: f.basicInfo?.branch,
            designation: f.basicInfo?.designation,
            profilePicture: f.personalInfo?.profilePicture || f.basicInfo?.profilePicture,
            // Mock research data
            projects: Math.floor(Math.random() * 5) + 1,
            publications: Math.floor(Math.random() * 30) + 5,
            citations: Math.floor(Math.random() * 100) + 10,
            hIndex: Math.floor(Math.random() * 10) + 1
        }));

        res.json({
            faculty: formattedFaculty,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit))
        });
    } catch (error) {
        console.error('Error fetching research faculty:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Get Faculty Research Profile by ID
 * Returns detailed research profile of a faculty member
 */
export const getFacultyResearchById = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);

        if (!user || user.role !== 'R&D') {
            return res.status(403).json({ message: 'Access denied. R&D role required.' });
        }

        const { id } = req.params;

        const profile = await EmployeeProfile.findById(id).lean();

        if (!profile) {
            return res.status(404).json({ message: 'Faculty not found' });
        }

        // Format response with research details (mock data for now)
        const researchProfile = {
            id: profile._id,
            empId: profile.basicInfo?.empId,
            name: profile.personalInfo?.name || profile.basicInfo?.name,
            email: profile.contactInfo?.personalEmail || profile.contactInfo?.officialEmail,
            department: profile.basicInfo?.branch,
            designation: profile.basicInfo?.designation,
            profilePicture: profile.personalInfo?.profilePicture || profile.basicInfo?.profilePicture,
            // Mock research data
            projects: [
                { id: 1, title: 'AI-Powered Learning Platform', status: 'In Progress', year: 2024 },
                { id: 2, title: 'IoT Smart Campus', status: 'Completed', year: 2023 }
            ],
            publications: [
                { id: 1, title: 'Machine Learning in Education', journal: 'IEEE', year: 2024, citations: 45 },
                { id: 2, title: 'Smart Campus Architecture', journal: 'ACM', year: 2023, citations: 28 }
            ],
            researchAreas: ['Artificial Intelligence', 'Machine Learning', 'IoT'],
            totalProjects: 5,
            totalPublications: 28,
            totalCitations: 234,
            hIndex: 8
        };

        res.json(researchProfile);
    } catch (error) {
        console.error('Error fetching faculty research profile:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Get Research Projects
 * Returns list of research projects
 */
export const getProjects = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);

        if (!user || user.role !== 'R&D') {
            return res.status(403).json({ message: 'Access denied. R&D role required.' });
        }

        const {
            category,
            status,
            page = 1,
            limit = 10
        } = req.query;

        // Mock projects data (replace with actual Project model)
        const mockProjects = [
            {
                id: 1,
                title: 'AI-Powered Learning Platform',
                category: 'Research',
                status: 'In Progress',
                progress: 65,
                team: 8,
                budget: '₹45L',
                deadline: '2024-08-15',
                lead: 'Dr. Sharma',
                description: 'Developing an intelligent tutoring system using machine learning'
            },
            {
                id: 2,
                title: 'IoT Smart Campus',
                category: 'Development',
                status: 'In Progress',
                progress: 42,
                team: 12,
                budget: '₹80L',
                deadline: '2024-09-30',
                lead: 'Prof. Kumar',
                description: 'Implementing IoT sensors across campus for energy optimization'
            },
            {
                id: 3,
                title: 'Blockchain for Academic Records',
                category: 'Research',
                status: 'In Progress',
                progress: 78,
                team: 6,
                budget: '₹35L',
                deadline: '2024-07-20',
                lead: 'Dr. Patel',
                description: 'Secure academic credential verification using blockchain'
            }
        ];

        let filteredProjects = mockProjects;

        if (category && category !== 'All') {
            filteredProjects = filteredProjects.filter(p => p.category === category);
        }

        if (status) {
            filteredProjects = filteredProjects.filter(p => p.status === status);
        }

        res.json({
            projects: filteredProjects,
            total: filteredProjects.length,
            page: parseInt(page),
            pages: Math.ceil(filteredProjects.length / parseInt(limit))
        });
    } catch (error) {
        console.error('Error fetching projects:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Get Research Analytics
 * Returns analytics data for research activities
 */
export const getAnalytics = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);

        if (!user || user.role !== 'R&D') {
            return res.status(403).json({ message: 'Access denied. R&D role required.' });
        }

        // Mock analytics data (replace with actual data aggregation)
        const analytics = {
            projectDistribution: {
                research: 12,
                development: 8,
                testing: 4
            },
            publicationsTrend: [
                { year: 2020, count: 85 },
                { year: 2021, count: 102 },
                { year: 2022, count: 128 },
                { year: 2023, count: 145 },
                { year: 2024, count: 156 }
            ],
            budgetUtilization: {
                total: '₹2.5Cr',
                utilized: '₹1.95Cr',
                percentage: 78
            },
            topPerformers: [
                { name: 'Dr. Rajesh Sharma', publications: 28, projects: 5 },
                { name: 'Prof. Amit Kumar', publications: 22, projects: 4 },
                { name: 'Dr. Priya Patel', publications: 15, projects: 3 },
                { name: 'Dr. Suresh Reddy', publications: 31, projects: 4 },
                { name: 'Prof. Vikram Singh', publications: 18, projects: 3 }
            ],
            departmentWiseResearch: [
                { department: 'Computer Science', projects: 8, publications: 45 },
                { department: 'Electronics', projects: 6, publications: 32 },
                { department: 'Mechanical', projects: 5, publications: 28 },
                { department: 'Civil', projects: 3, publications: 18 },
                { department: 'Electrical', projects: 2, publications: 12 }
            ]
        };

        res.json(analytics);
    } catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
