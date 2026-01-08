import React, { useState, useEffect } from 'react';
import { rolePriorityAPI } from '../services/api';
import './RoleManagement.css';

const RoleManagement = () => {
    const [tiers, setTiers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [hasChanges, setHasChanges] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newRole, setNewRole] = useState({ role: '', description: '', color: '#6366f1', icon: '👤' });
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [roleToDelete, setRoleToDelete] = useState(null);

    // Drag state
    const [draggedRole, setDraggedRole] = useState(null);

    useEffect(() => {
        fetchRoles();
    }, []);

    const fetchRoles = async () => {
        try {
            setLoading(true);
            const response = await rolePriorityAPI.getAll();
            const grouped = groupByPriority(response.data);
            setTiers(grouped);
            setError('');
        } catch (err) {
            setError('Failed to load roles');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const groupByPriority = (roles) => {
        const priorityMap = new Map();
        roles.forEach(role => {
            const p = role.priority || 10;
            if (!priorityMap.has(p)) priorityMap.set(p, []);
            priorityMap.get(p).push(role);
        });

        return Array.from(priorityMap.entries())
            .sort((a, b) => a[0] - b[0])
            .map(([priority, roles]) => ({ priority, roles }));
    };

    const flattenTiers = () => {
        const result = [];
        tiers.forEach(tier => {
            tier.roles.forEach(role => {
                result.push({
                    role: role.role,
                    priority: tier.priority,
                    color: role.color,
                    description: role.description,
                    category: role.category,
                    icon: role.icon,
                    isCustom: role.isCustom
                });
            });
        });
        return result;
    };

    // Drag handlers
    const handleDragStart = (e, tierIndex, roleIndex) => {
        if (!isEditing) return;
        setDraggedRole({ tierIndex, roleIndex, role: tiers[tierIndex].roles[roleIndex] });
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragEnd = () => {
        setDraggedRole(null);
    };

    // Drop on existing tier (join that tier)
    const handleDropOnTier = (e, targetTierIndex) => {
        e.preventDefault();
        if (!draggedRole || !isEditing) return;

        const { tierIndex: srcTierIndex, roleIndex: srcRoleIndex, role } = draggedRole;
        if (srcTierIndex === targetTierIndex) return;

        const newTiers = JSON.parse(JSON.stringify(tiers));
        newTiers[srcTierIndex].roles.splice(srcRoleIndex, 1);
        newTiers[targetTierIndex].roles.push(role);

        // Remove empty tiers and renumber
        const cleaned = newTiers.filter(t => t.roles.length > 0);
        cleaned.forEach((t, i) => t.priority = i + 1);

        setTiers(cleaned);
        setHasChanges(true);
        setDraggedRole(null);
    };

    // Drop between tiers (create new tier)
    const handleDropBetween = (e, insertAt) => {
        e.preventDefault();
        if (!draggedRole || !isEditing) return;

        const { tierIndex: srcTierIndex, roleIndex: srcRoleIndex, role } = draggedRole;
        const newTiers = JSON.parse(JSON.stringify(tiers));

        newTiers[srcTierIndex].roles.splice(srcRoleIndex, 1);

        const cleaned = newTiers.filter(t => t.roles.length > 0);

        // Insert new tier
        const newTier = { priority: insertAt + 1, roles: [role] };
        cleaned.splice(insertAt, 0, newTier);

        // Renumber all
        cleaned.forEach((t, i) => t.priority = i + 1);

        setTiers(cleaned);
        setHasChanges(true);
        setDraggedRole(null);
    };

    // Reorder within same tier (left/right)
    const handleDropOnRole = (e, targetTierIndex, targetRoleIndex) => {
        e.preventDefault();
        e.stopPropagation();
        if (!draggedRole || !isEditing) return;

        const { tierIndex: srcTierIndex, roleIndex: srcRoleIndex } = draggedRole;

        // Same tier reordering
        if (srcTierIndex === targetTierIndex) {
            if (srcRoleIndex === targetRoleIndex) return;

            const newTiers = JSON.parse(JSON.stringify(tiers));
            const tier = newTiers[targetTierIndex];
            const [moved] = tier.roles.splice(srcRoleIndex, 1);
            tier.roles.splice(targetRoleIndex, 0, moved);

            setTiers(newTiers);
            setHasChanges(true);
        } else {
            // Move to different tier at specific position
            const newTiers = JSON.parse(JSON.stringify(tiers));
            const [moved] = newTiers[srcTierIndex].roles.splice(srcRoleIndex, 1);
            newTiers[targetTierIndex].roles.splice(targetRoleIndex, 0, moved);

            const cleaned = newTiers.filter(t => t.roles.length > 0);
            cleaned.forEach((t, i) => t.priority = i + 1);

            setTiers(cleaned);
            setHasChanges(true);
        }
        setDraggedRole(null);
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            setError('');

            const priorityData = flattenTiers();
            console.log('Saving:', priorityData);

            const response = await rolePriorityAPI.update(priorityData);
            console.log('Save response:', response);

            // Refresh from server
            const grouped = groupByPriority(response.data.roles);
            setTiers(grouped);

            setSuccess('Saved successfully!');
            setHasChanges(false);
            setIsEditing(false);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            console.error('Save error:', err);
            setError(err.response?.data?.message || 'Failed to save');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = async () => {
        if (!window.confirm('Reset all roles to default? This will delete ALL current roles and restore defaults.')) return;
        try {
            setSaving(true);
            setError('');
            console.log('Calling reset API...');
            const response = await rolePriorityAPI.reset();
            console.log('Reset response:', response.data);
            setTiers(groupByPriority(response.data.roles));
            setSuccess('Reset complete! ' + response.data.roles.length + ' roles restored.');
            setHasChanges(false);
            setIsEditing(false);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            console.error('Reset error:', err);
            setError(err.response?.data?.message || err.message || 'Failed to reset');
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        if (hasChanges && !window.confirm('Discard changes?')) return;
        setHasChanges(false);
        setIsEditing(false);
        fetchRoles();
    };

    const handleCreateRole = async () => {
        if (!newRole.role.trim()) {
            setError('Role name required');
            return;
        }
        try {
            setSaving(true);
            const response = await rolePriorityAPI.create({
                role: newRole.role.trim(),
                description: newRole.description,
                color: newRole.color,
                icon: newRole.icon
            });
            setTiers(groupByPriority(response.data.roles));
            setSuccess('Role created!');
            setShowCreateModal(false);
            setNewRole({ role: '', description: '', color: '#6366f1', icon: '👤' });
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create');
        } finally {
            setSaving(false);
        }
    };

    const openDeleteModal = (role) => {
        setRoleToDelete(role);
        setShowDeleteModal(true);
    };

    const closeDeleteModal = () => {
        setShowDeleteModal(false);
        setRoleToDelete(null);
    };

    const handleDeleteRole = async () => {
        if (!roleToDelete) return;
        try {
            setSaving(true);
            const response = await rolePriorityAPI.delete(roleToDelete._id);
            setTiers(groupByPriority(response.data.roles));
            setSuccess(`"${response.data.deletedRole}" deleted successfully!`);
            closeDeleteModal();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete');
            closeDeleteModal();
        } finally {
            setSaving(false);
        }
    };

    const iconOptions = ['👤', '👑', '🎖️', '📜', '📋', '✉️', '🎯', '🏛️', '🧑‍💼', '📚', '📝', '👨‍🏫', '✅', '🔬', '🏢', '💰', '📖', '🏃', '💻', '👨‍🎓', '👩‍🏫', '🔧', '📠', '🧪'];

    if (loading) {
        return (
            <div className="rm-loading">
                <div className="rm-spinner"></div>
                <p>Loading roles...</p>
            </div>
        );
    }

    return (
        <div className="rm-container">
            {/* Header */}
            <div className="rm-header">
                <div className="rm-header-left">
                    <h2>🎯 Role Hierarchy</h2>
                    <p>{isEditing ? 'Drag roles to reorder • Drop beside = same level' : 'Priority 1 = Highest'}</p>
                </div>
                <div className="rm-header-actions">
                    {!isEditing ? (
                        <>
                            <button className="rm-btn rm-btn-secondary" onClick={() => setShowCreateModal(true)}>
                                + New Role
                            </button>
                            <button className="rm-btn rm-btn-primary" onClick={() => setIsEditing(true)}>
                                ✏️ Edit Order
                            </button>
                        </>
                    ) : (
                        <>
                            <button className="rm-btn rm-btn-danger" onClick={handleReset} disabled={saving}>
                                🔄 Reset
                            </button>
                            <button className="rm-btn rm-btn-ghost" onClick={handleCancel} disabled={saving}>
                                Cancel
                            </button>
                            <button
                                className={`rm-btn rm-btn-success ${hasChanges ? 'pulse' : ''}`}
                                onClick={handleSave}
                                disabled={saving || !hasChanges}
                            >
                                {saving ? '⏳ Saving...' : '💾 Save'}
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Messages */}
            {error && <div className="rm-toast rm-toast-error">{error} <button onClick={() => setError('')}>×</button></div>}
            {success && <div className="rm-toast rm-toast-success">{success}</div>}

            {/* Tier List */}
            <div className="rm-tiers">
                {/* Top drop zone */}
                {isEditing && (
                    <div
                        className="rm-dropzone rm-dropzone-between"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleDropBetween(e, 0)}
                    >
                        ↑ Drop here for highest priority
                    </div>
                )}

                {tiers.map((tier, tierIndex) => (
                    <div key={tier.priority}>
                        {/* Tier Row */}
                        <div
                            className={`rm-tier ${isEditing ? 'rm-tier-editing' : ''}`}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleDropOnTier(e, tierIndex)}
                        >
                            {/* Priority indicator */}
                            <div className="rm-tier-priority">
                                <span className="rm-priority-num">{tier.priority}</span>
                            </div>

                            {/* Roles */}
                            <div className="rm-tier-roles">
                                {tier.roles.map((role, roleIndex) => (
                                    <div
                                        key={role._id || role.role}
                                        className={`rm-role ${isEditing ? 'rm-role-draggable' : ''} ${role.isCustom ? 'rm-role-custom' : ''}`}
                                        style={{
                                            '--role-color': role.color,
                                            borderColor: role.color,
                                            background: `linear-gradient(135deg, ${role.color}08 0%, ${role.color}15 100%)`
                                        }}
                                        draggable={isEditing}
                                        onDragStart={(e) => handleDragStart(e, tierIndex, roleIndex)}
                                        onDragEnd={handleDragEnd}
                                        onDragOver={(e) => e.preventDefault()}
                                        onDrop={(e) => handleDropOnRole(e, tierIndex, roleIndex)}
                                    >
                                        <span className="rm-role-icon">{role.icon || '👤'}</span>
                                        <span className="rm-role-name">{role.role}</span>
                                        {!isEditing && (
                                            <button
                                                className={`rm-role-delete ${!role.isCustom ? 'rm-role-delete-system' : ''}`}
                                                onClick={(e) => { e.stopPropagation(); openDeleteModal(role); }}
                                                title={role.isCustom ? 'Delete custom role' : 'Delete system role'}
                                            >×</button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Between drop zone */}
                        {isEditing && tierIndex < tiers.length - 1 && (
                            <div
                                className="rm-dropzone rm-dropzone-between"
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDropBetween(e, tierIndex + 1)}
                            >
                                ── Create new tier here ──
                            </div>
                        )}
                    </div>
                ))}

                {/* Bottom drop zone */}
                {isEditing && (
                    <div
                        className="rm-dropzone rm-dropzone-between"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleDropBetween(e, tiers.length)}
                    >
                        ↓ Drop here for lowest priority
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {showCreateModal && (
                <div className="rm-modal-overlay" onClick={() => setShowCreateModal(false)}>
                    <div className="rm-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="rm-modal-header">
                            <h3>Create New Role</h3>
                            <button onClick={() => setShowCreateModal(false)}>×</button>
                        </div>
                        <div className="rm-modal-body">
                            <label>Role Name *</label>
                            <input
                                type="text"
                                value={newRole.role}
                                onChange={(e) => setNewRole({ ...newRole, role: e.target.value })}
                                placeholder="e.g., Chef"
                            />
                            <label>Description</label>
                            <input
                                type="text"
                                value={newRole.description}
                                onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                                placeholder="Brief description"
                            />
                            <div className="rm-modal-row">
                                <div>
                                    <label>Icon</label>
                                    <div className="rm-icon-grid">
                                        {iconOptions.map((icon) => (
                                            <button
                                                key={icon}
                                                type="button"
                                                className={newRole.icon === icon ? 'selected' : ''}
                                                onClick={() => setNewRole({ ...newRole, icon })}
                                            >{icon}</button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label>Color</label>
                                    <input
                                        type="color"
                                        value={newRole.color}
                                        onChange={(e) => setNewRole({ ...newRole, color: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="rm-modal-footer">
                            <button className="rm-btn rm-btn-ghost" onClick={() => setShowCreateModal(false)}>Cancel</button>
                            <button className="rm-btn rm-btn-primary" onClick={handleCreateRole} disabled={saving}>
                                {saving ? 'Creating...' : 'Create'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && roleToDelete && (
                <div className="rm-modal-overlay" onClick={closeDeleteModal}>
                    <div className="rm-modal rm-delete-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="rm-modal-header rm-delete-header">
                            <h3>🗑️ Delete Role</h3>
                            <button onClick={closeDeleteModal}>×</button>
                        </div>
                        <div className="rm-modal-body rm-delete-body">
                            <div className="rm-delete-role-preview" style={{ borderColor: roleToDelete.color }}>
                                <span className="rm-delete-icon">{roleToDelete.icon || '👤'}</span>
                                <span className="rm-delete-name">{roleToDelete.role}</span>
                            </div>

                            {!roleToDelete.isCustom && (
                                <div className="rm-delete-warning">
                                    <span className="rm-warning-icon">⚠️</span>
                                    <div>
                                        <strong>System Role</strong>
                                        <p>This is a built-in system role. Deleting it will remove it from the available roles across the entire application.</p>
                                    </div>
                                </div>
                            )}

                            <p className="rm-delete-confirm-text">
                                Are you sure you want to delete this role? This action cannot be undone.
                            </p>
                        </div>
                        <div className="rm-modal-footer rm-delete-footer">
                            <button className="rm-btn rm-btn-ghost" onClick={closeDeleteModal} disabled={saving}>
                                Cancel
                            </button>
                            <button className="rm-btn rm-btn-delete" onClick={handleDeleteRole} disabled={saving}>
                                {saving ? '⏳ Deleting...' : '🗑️ Delete Role'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RoleManagement;
