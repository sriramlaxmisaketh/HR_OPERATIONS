import Branch from '../models/Branch.js';
import Institute from '../models/Institute.js';

// @desc    Get all branches
// @route   GET /api/branches
// @access  Public
const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find({}).populate('institute', 'name code type').sort({ name: 1 });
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

// @desc    Create new institute
// @route   POST /api/data/institutes
// @access  HR only
const createInstitute = async (req, res) => {
  try {
    const { name, code, type, category } = req.body;
    
    if (!name || !code || !type) {
      return res.status(400).json({ message: 'Name, code, and type are required' });
    }
    
    const existingInstitute = await Institute.findOne({ 
      $or: [{ code: code.toUpperCase() }, { name }] 
    });
    
    if (existingInstitute) {
      return res.status(400).json({ message: 'Institute with this name or code already exists' });
    }
    
    const institute = await Institute.create({
      name,
      code: code.toUpperCase(),
      type: type.toUpperCase(),
      category: category || 'Teaching',
      isActive: true
    });
    
    res.status(201).json(institute);
  } catch (error) {
    console.error('Create institute error:', error);
    res.status(500).json({ message: 'Server error creating institute' });
  }
};

// @desc    Update institute
// @route   PUT /api/data/institutes/:id
// @access  HR only
const updateInstitute = async (req, res) => {
  try {
    const { name, code, type, category, isActive } = req.body;
    
    const institute = await Institute.findById(req.params.id);
    if (!institute) {
      return res.status(404).json({ message: 'Institute not found' });
    }
    
    // Check for duplicate code/name
    if (code || name) {
      const duplicate = await Institute.findOne({
        _id: { $ne: req.params.id },
        $or: [
          ...(code ? [{ code: code.toUpperCase() }] : []),
          ...(name ? [{ name }] : [])
        ]
      });
      
      if (duplicate) {
        return res.status(400).json({ message: 'Another institute with this name or code exists' });
      }
    }
    
    if (name) institute.name = name;
    if (code) institute.code = code.toUpperCase();
    if (type) institute.type = type.toUpperCase();
    if (category) institute.category = category;
    if (typeof isActive === 'boolean') institute.isActive = isActive;
    
    await institute.save();
    res.json(institute);
  } catch (error) {
    console.error('Update institute error:', error);
    res.status(500).json({ message: 'Server error updating institute' });
  }
};

// @desc    Delete institute
// @route   DELETE /api/data/institutes/:id
// @access  HR only
const deleteInstitute = async (req, res) => {
  try {
    const institute = await Institute.findById(req.params.id);
    if (!institute) {
      return res.status(404).json({ message: 'Institute not found' });
    }
    
    // Check if there are branches linked to this institute
    const linkedBranches = await Branch.countDocuments({ institute: req.params.id });
    if (linkedBranches > 0) {
      return res.status(400).json({ 
        message: `Cannot delete: ${linkedBranches} branch(es) are linked to this institute. Delete branches first.` 
      });
    }
    
    await Institute.findByIdAndDelete(req.params.id);
    res.json({ message: 'Institute deleted successfully' });
  } catch (error) {
    console.error('Delete institute error:', error);
    res.status(500).json({ message: 'Server error deleting institute' });
  }
};

// @desc    Create new branch
// @route   POST /api/data/branches
// @access  HR only
const createBranch = async (req, res) => {
  try {
    const { name, code, institute, category } = req.body;
    
    if (!name || !code || !institute) {
      return res.status(400).json({ message: 'Name, code, and institute are required' });
    }
    
    // Check if institute exists
    const inst = await Institute.findById(institute);
    if (!inst) {
      return res.status(404).json({ message: 'Institute not found' });
    }
    
    // Check for duplicate branch code within same institute
    const existingBranch = await Branch.findOne({ 
      code: code.toUpperCase(),
      institute 
    });
    
    if (existingBranch) {
      return res.status(400).json({ message: 'Branch with this code already exists in this institute' });
    }
    
    const branch = await Branch.create({
      name,
      code: code.toUpperCase(),
      institute,
      category: category || 'Teaching',
      isActive: true
    });
    
    const populatedBranch = await Branch.findById(branch._id).populate('institute', 'name code type');
    res.status(201).json(populatedBranch);
  } catch (error) {
    console.error('Create branch error:', error);
    res.status(500).json({ message: 'Server error creating branch' });
  }
};

// @desc    Update branch
// @route   PUT /api/data/branches/:id
// @access  HR only
const updateBranch = async (req, res) => {
  try {
    const { name, code, institute, category, isActive } = req.body;
    
    const branch = await Branch.findById(req.params.id);
    if (!branch) {
      return res.status(404).json({ message: 'Branch not found' });
    }
    
    // Check for duplicate code within same institute
    if (code) {
      const duplicate = await Branch.findOne({
        _id: { $ne: req.params.id },
        code: code.toUpperCase(),
        institute: institute || branch.institute
      });
      
      if (duplicate) {
        return res.status(400).json({ message: 'Another branch with this code exists in this institute' });
      }
    }
    
    if (name) branch.name = name;
    if (code) branch.code = code.toUpperCase();
    if (institute) branch.institute = institute;
    if (category) branch.category = category;
    if (typeof isActive === 'boolean') branch.isActive = isActive;
    
    await branch.save();
    const populatedBranch = await Branch.findById(branch._id).populate('institute', 'name code type');
    res.json(populatedBranch);
  } catch (error) {
    console.error('Update branch error:', error);
    res.status(500).json({ message: 'Server error updating branch' });
  }
};

// @desc    Delete branch
// @route   DELETE /api/data/branches/:id
// @access  HR only
const deleteBranch = async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id);
    if (!branch) {
      return res.status(404).json({ message: 'Branch not found' });
    }
    
    await Branch.findByIdAndDelete(req.params.id);
    res.json({ message: 'Branch deleted successfully' });
  } catch (error) {
    console.error('Delete branch error:', error);
    res.status(500).json({ message: 'Server error deleting branch' });
  }
};

export { 
  getBranches, 
  getInstitutes, 
  createInstitute, 
  updateInstitute, 
  deleteInstitute,
  createBranch,
  updateBranch,
  deleteBranch
};

