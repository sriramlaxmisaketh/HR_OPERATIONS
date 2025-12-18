import Branch from '../models/Branch.js';
import Institute from '../models/Institute.js';

// @desc    Get all branches
// @route   GET /api/branches
// @access  Public
const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find({}).sort({ name: 1 });
    res.json(branches);
  } catch (error) {
    console.error('Get branches error:', error);
    res.status(500).json({ message: 'Server error fetching branches' });
  }
};

// @desc    Get all institutes
// @route   GET /api/institutes
// @access  Public
const getInstitutes = async (req, res) => {
  try {
    const institutes = await Institute.find({}).sort({ name: 1 });
    res.json(institutes);
  } catch (error) {
    console.error('Get institutes error:', error);
    res.status(500).json({ message: 'Server error fetching institutes' });
  }
};

export { getBranches, getInstitutes };
