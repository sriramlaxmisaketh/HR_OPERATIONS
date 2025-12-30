import { useState, useEffect } from 'react';
import { employeeAPI } from '../services/api';
import './UserAuditLog.css';

const UserAuditLog = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: 20
    });

    // Filter states
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [actionFilter, setActionFilter] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // Available roles and actions for filters
    const roles = ['HR', 'Employee', 'Management', 'Director', 'HOD', 'R&D', 'Exam Cell', 'IQAC', 'General Administration'];
    const actions = ['created', 'updated', 'deleted', 'reactivated'];

    useEffect(() => {
        fetchLogs();
    }, [pagination.currentPage, roleFilter, actionFilter]);

    const fetchLogs = async () => {
        try {
            setLoading(true);
            setError('');

            const params = {
                page: pagination.currentPage,
                limit: pagination.itemsPerPage
            };

            if (search) params.search = search;
            if (roleFilter) params.role = roleFilter;
            if (actionFilter) params.action = actionFilter;
            if (startDate) params.startDate = startDate;
            if (endDate) params.endDate = endDate;

            const response = await employeeAPI.getLogs(params);
            setLogs(response.data.logs);
            setPagination(response.data.pagination);
        } catch (err) {
            console.error('Error fetching logs:', err);
            setError('Failed to load audit logs');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPagination(prev => ({ ...prev, currentPage: 1 }));
        fetchLogs();
    };

    const handleClearFilters = () => {
        setSearch('');
        setRoleFilter('');
        setActionFilter('');
        setStartDate('');
        setEndDate('');
        setPagination(prev => ({ ...prev, currentPage: 1 }));
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getActionBadge = (action) => {
        const actionConfig = {
            created: { label: 'Created', class: 'action-created' },
            updated: { label: 'Updated', class: 'action-updated' },
            deleted: { label: 'Deleted', class: 'action-deleted' },
            reactivated: { label: 'Reactivated', class: 'action-reactivated' }
        };
        const config = actionConfig[action] || { label: action, class: '' };
        return <span className={`action-badge ${config.class}`}>{config.label}</span>;
    };

    return (
        <div className="audit-log-container">
            <div className="audit-log-header">
                <h2>User Audit Log</h2>
                <p className="audit-log-subtitle">Track all user creation and modification activities</p>
            </div>

            {/* Filters Section */}
            <div className="audit-filters-card">
                <form onSubmit={handleSearch} className="audit-filters-form">
                    <div className="filters-row">
                        <div className="filter-group search-group">
                            <label>Search</label>
                            <input
                                type="text"
                                placeholder="Search by username or created by..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="filter-input"
                            />
                        </div>

                        <div className="filter-group">
                            <label>Role</label>
                            <select
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                                className="filter-select"
                            >
                                <option value="">All Roles</option>
                                {roles.map(role => (
                                    <option key={role} value={role}>{role}</option>
                                ))}
                            </select>
                        </div>

                        <div className="filter-group">
                            <label>Action</label>
                            <select
                                value={actionFilter}
                                onChange={(e) => setActionFilter(e.target.value)}
                                className="filter-select"
                            >
                                <option value="">All Actions</option>
                                {actions.map(action => (
                                    <option key={action} value={action}>{action.charAt(0).toUpperCase() + action.slice(1)}</option>
                                ))}
                            </select>
                        </div>

                        <div className="filter-group">
                            <label>From Date</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="filter-input"
                            />
                        </div>

                        <div className="filter-group">
                            <label>To Date</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="filter-input"
                            />
                        </div>
                    </div>

                    <div className="filter-actions">
                        <button type="submit" className="filter-btn primary">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="11" cy="11" r="8" />
                                <path d="M21 21l-4.35-4.35" />
                            </svg>
                            Search
                        </button>
                        <button type="button" onClick={handleClearFilters} className="filter-btn secondary">
                            Clear Filters
                        </button>
                    </div>
                </form>
            </div>

            {/* Error Message */}
            {error && (
                <div className="audit-error">
                    ⚠️ {error}
                </div>
            )}

            {/* Results Table */}
            <div className="audit-table-card">
                {loading ? (
                    <div className="audit-loading">
                        <div className="spinner"></div>
                        <p>Loading audit logs...</p>
                    </div>
                ) : (
                    <>
                        <div className="audit-table-wrapper">
                            <table className="audit-table">
                                <thead>
                                    <tr>
                                        <th>Employee ID</th>
                                        <th>Username</th>
                                        <th>Role</th>
                                        <th>Institute</th>
                                        <th>Branch</th>
                                        <th>Action</th>
                                        <th>Performed By</th>
                                        <th>Date & Time</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.length === 0 ? (
                                        <tr>
                                            <td colSpan="8" className="no-data">
                                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                                    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                                                    <rect x="9" y="3" width="6" height="4" rx="2" />
                                                    <path d="M9 14h.01" />
                                                    <path d="M13 14h2" />
                                                    <path d="M9 17h.01" />
                                                    <path d="M13 17h2" />
                                                </svg>
                                                <p>No audit logs found</p>
                                                <span>Try adjusting your filters</span>
                                            </td>
                                        </tr>
                                    ) : (
                                        logs.map((log) => (
                                            <tr key={log._id}>
                                                <td className="employee-id-cell">
                                                    <span className="employee-id-badge">{log.employeeId || '-'}</span>
                                                </td>
                                                <td className="username-cell">
                                                    <span className="username-badge">{log.username}</span>
                                                </td>
                                                <td>{log.role || '-'}</td>
                                                <td>{log.institute?.name || '-'}</td>
                                                <td>{log.branch?.name || '-'}</td>
                                                <td>{getActionBadge(log.action)}</td>
                                                <td className="created-by-cell">{log.createdByName}</td>
                                                <td className="date-cell">{formatDate(log.createdAt)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {pagination.totalPages > 1 && (
                            <div className="audit-pagination">
                                <div className="pagination-info">
                                    Showing {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} - {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} entries
                                </div>
                                <div className="pagination-controls">
                                    <button
                                        onClick={() => setPagination(prev => ({ ...prev, currentPage: prev.currentPage - 1 }))}
                                        disabled={pagination.currentPage === 1}
                                        className="page-btn"
                                    >
                                        ← Previous
                                    </button>
                                    <span className="page-indicator">
                                        Page {pagination.currentPage} of {pagination.totalPages}
                                    </span>
                                    <button
                                        onClick={() => setPagination(prev => ({ ...prev, currentPage: prev.currentPage + 1 }))}
                                        disabled={pagination.currentPage === pagination.totalPages}
                                        className="page-btn"
                                    >
                                        Next →
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default UserAuditLog;
