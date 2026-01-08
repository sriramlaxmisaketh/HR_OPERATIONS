import RolePriority from '../models/RolePriority.js';
import User from '../models/User.js';

// Default role configurations - Lower priority number = Higher importance (1 = Highest)
const defaultRoles = [
    // Tier 1: Administrative Heads
    { role: 'HR', priority: 1, color: '#d97706', category: 'Administration', icon: '🧑‍💼', description: 'Human Resources' },
    { role: 'Dean', priority: 1, color: '#eab308', category: 'Administration', icon: '📚', description: 'Dean of Studies' },
    { role: 'Controller of Examinations', priority: 1, color: '#facc15', category: 'Administration', icon: '📝', description: 'Controller of Examinations' },

    // Tier 2: Department Heads
    { role: 'HOD', priority: 2, color: '#84cc16', category: 'Faculty', icon: '👨‍🏫', description: 'Head of Department' },
    { role: 'IQAC Coordinator', priority: 2, color: '#22c55e', category: 'Administration', icon: '✅', description: 'IQAC Coordinator' },

    // Tier 3: Senior Roles
    { role: 'R&D', priority: 3, color: '#14b8a6', category: 'Faculty', icon: '🔬', description: 'Research & Development' },
    { role: 'Exam Cell', priority: 3, color: '#06b6d4', category: 'Administration', icon: '📝', description: 'Examination Cell' },
    { role: 'IQAC', priority: 3, color: '#0ea5e9', category: 'Administration', icon: '✅', description: 'Internal Quality Assurance Cell' },

    // Tier 4: General Administration
    { role: 'Administrative Officer', priority: 4, color: '#6366f1', category: 'Administration', icon: '🏢', description: 'Administrative Officer' },
    { role: 'Accountant', priority: 4, color: '#8b5cf6', category: 'Administration', icon: '💰', description: 'Accountant' },
    { role: 'Librarian', priority: 4, color: '#a855f7', category: 'Administration', icon: '📖', description: 'Librarian' },
    { role: 'Physical Director', priority: 4, color: '#c026d3', category: 'Administration', icon: '🏃', description: 'Physical Director' },
    { role: 'System Administrator', priority: 4, color: '#d946ef', category: 'Administration', icon: '💻', description: 'System Administrator' },

    // Tier 5: Faculty
    { role: 'Professor', priority: 5, color: '#0284c7', category: 'Faculty', icon: '👨‍🎓', description: 'Professor' },
    { role: 'Associate Professor', priority: 5, color: '#0369a1', category: 'Faculty', icon: '👩‍🏫', description: 'Associate Professor' },
    { role: 'Assistant Professor', priority: 5, color: '#075985', category: 'Faculty', icon: '👨‍🏫', description: 'Assistant Professor' },

    // Tier 6: Support Staff
    { role: 'Lab Technician', priority: 6, color: '#7c3aed', category: 'Administration', icon: '🔧', description: 'Lab Technician' },
    { role: 'Office Staff', priority: 6, color: '#9333ea', category: 'Administration', icon: '📠', description: 'Office Staff' },

    // Tier 7: General
    { role: 'Employee', priority: 7, color: '#64748b', category: 'Faculty', icon: '👤', description: 'General Employee' },

    // Tier 8: Testing
    { role: 'Testing', priority: 8, color: '#94a3b8', category: 'Custom', icon: '🧪', description: 'Testing & QA' }
];

// @desc    Get all role priorities
// @route   GET /api/roles/priorities
// @access  Private (HR only)
export const getRolePriorities = async (req, res) => {
    try {
        // Sort by priority ascending (1 = Highest, at top)
        let roles = await RolePriority.find().sort({ priority: 1, role: 1 });

        // If no roles exist, seed with defaults
        if (roles.length === 0) {
            roles = await RolePriority.insertMany(defaultRoles);
            roles = roles.sort((a, b) => a.priority - b.priority || a.role.localeCompare(b.role));
        }

        res.json(roles);
    } catch (error) {
        console.error('Error fetching role priorities:', error);
        res.status(500).json({ message: 'Failed to fetch role priorities' });
    }
};

// @desc    Update role priorities (bulk update)
// @route   PUT /api/roles/priorities
// @access  Private (HR only)
export const updateRolePriorities = async (req, res) => {
    try {
        const { priorities } = req.body;

        if (!priorities || !Array.isArray(priorities)) {
            return res.status(400).json({ message: 'Invalid priorities data' });
        }

        console.log('[DEBUG] Received priorities to save:');
        priorities.forEach(p => console.log(`  ${p.role}: priority=${p.priority}`));

        // Update each role's priority - supports same priority for multiple roles (tiers)
        for (const item of priorities) {
            await RolePriority.findOneAndUpdate(
                { role: item.role },
                {
                    priority: item.priority,
                    color: item.color || '#6366f1',
                    description: item.description || '',
                    category: item.category || 'Custom',
                    icon: item.icon || '👤'
                },
                { new: true, upsert: true }
            );
        }

        const updatedRoles = await RolePriority.find().sort({ priority: 1, role: 1 });

        console.log('[DEBUG] After save, roles from DB:');
        updatedRoles.forEach(r => console.log(`  ${r.role}: priority=${r.priority}`));

        res.json({
            message: 'Role priorities updated successfully',
            roles: updatedRoles
        });
    } catch (error) {
        console.error('Error updating role priorities:', error);
        res.status(500).json({ message: 'Failed to update role priorities' });
    }
};

// @desc    Create a new custom role
// @route   POST /api/roles/create
// @access  Private (HR only)
export const createRole = async (req, res) => {
    try {
        const { role, priority, color, description, category, icon } = req.body;

        if (!role || !role.trim()) {
            return res.status(400).json({ message: 'Role name is required' });
        }

        // Check if role already exists
        const existingRole = await RolePriority.findOne({ role: role.trim() });
        if (existingRole) {
            return res.status(400).json({ message: 'Role already exists' });
        }

        // Get max priority if not provided
        let newPriority = priority;
        if (!newPriority) {
            const maxPriorityRole = await RolePriority.findOne().sort({ priority: -1 });
            newPriority = maxPriorityRole ? maxPriorityRole.priority + 1 : 10;
        }

        const newRole = new RolePriority({
            role: role.trim(),
            priority: newPriority,
            color: color || '#6366f1',
            description: description || '',
            category: category || 'Custom',
            icon: icon || '👤',
            isCustom: true
        });

        await newRole.save();

        const allRoles = await RolePriority.find().sort({ priority: 1, role: 1 });

        res.status(201).json({
            message: 'Role created successfully',
            role: newRole,
            roles: allRoles
        });
    } catch (error) {
        console.error('Error creating role:', error);
        res.status(500).json({ message: 'Failed to create role' });
    }
};

// @desc    Delete a role (any role - system or custom)
// @route   DELETE /api/roles/:id
// @access  Private (HR only)
export const deleteRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { force } = req.query; // Optional force flag to bypass warnings

        const role = await RolePriority.findById(id);
        if (!role) {
            return res.status(404).json({ message: 'Role not found' });
        }

        // Check if any users are assigned to this role
        const usersWithRole = await User.countDocuments({ role: role.role });
        if (usersWithRole > 0) {
            return res.status(400).json({
                message: `Cannot delete role "${role.role}". ${usersWithRole} user(s) are assigned to this role. Please reassign them first.`,
                usersCount: usersWithRole
            });
        }

        // Delete the role
        await RolePriority.findByIdAndDelete(id);

        // Renumber priorities to avoid gaps
        // Group remaining roles by priority, then reassign consecutive numbers
        const remainingRoles = await RolePriority.find().sort({ priority: 1, role: 1 });

        if (remainingRoles.length > 0) {
            // Group by current priority
            const priorityGroups = new Map();
            remainingRoles.forEach(r => {
                const p = r.priority;
                if (!priorityGroups.has(p)) priorityGroups.set(p, []);
                priorityGroups.get(p).push(r);
            });

            // Reassign consecutive priority numbers starting from 1
            let newPriority = 1;
            for (const [oldPriority, roles] of Array.from(priorityGroups.entries()).sort((a, b) => a[0] - b[0])) {
                for (const r of roles) {
                    if (r.priority !== newPriority) {
                        await RolePriority.findByIdAndUpdate(r._id, { priority: newPriority });
                    }
                }
                newPriority++;
            }
        }

        // Fetch updated roles list
        const allRoles = await RolePriority.find().sort({ priority: 1, role: 1 });

        res.json({
            message: `Role "${role.role}" deleted successfully`,
            deletedRole: role.role,
            wasSystemRole: !role.isCustom,
            roles: allRoles
        });
    } catch (error) {
        console.error('Error deleting role:', error);
        res.status(500).json({ message: 'Failed to delete role' });
    }
};

// @desc    Reset role priorities to default
// @route   POST /api/roles/priorities/reset
// @access  Private (HR only)
export const resetRolePriorities = async (req, res) => {
    try {
        console.log('[RESET] Starting reset - deleting all existing roles...');
        const deleteResult = await RolePriority.deleteMany({});
        console.log(`[RESET] Deleted ${deleteResult.deletedCount} roles`);

        console.log('[RESET] Inserting default roles:', defaultRoles.length);
        const roles = await RolePriority.insertMany(defaultRoles);
        console.log('[RESET] Inserted', roles.length, 'roles');

        res.json({
            message: 'Role priorities reset to default',
            roles: roles.sort((a, b) => a.priority - b.priority || a.role.localeCompare(b.role))
        });
    } catch (error) {
        console.error('[RESET] Error resetting role priorities:', error);
        res.status(500).json({ message: 'Failed to reset role priorities', error: error.message });
    }
};

// @desc    Get all available roles for dropdowns
// @route   GET /api/roles/list
// @access  Private
export const getRolesList = async (req, res) => {
    try {
        // Fetch ALL roles (no isActive filter) - HR can manage visibility separately
        const roles = await RolePriority.find().sort({ priority: 1, role: 1 });
        res.json(roles.map(r => ({
            value: r.role,
            label: r.role,
            icon: r.icon,
            color: r.color,
            priority: r.priority,
            isCustom: r.isCustom
        })));
    } catch (error) {
        console.error('Error fetching roles list:', error);
        res.status(500).json({ message: 'Failed to fetch roles' });
    }
};
