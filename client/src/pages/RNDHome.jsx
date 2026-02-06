/**
 * RNDHome - Main R&D Portal Page
 * 
 * Features:
 * - Dashboard with hero section and quick stats
 * - Projects grid with filtering
 * - Publications tracking
 * - Team member profiles
 * - Research analytics
 * - Quick action buttons
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileAPI } from '../services/api';
import RNDLayout from '../components/RNDLayout';
import { formatDisplayName } from '../utils/formatDisplayName';
import './RNDHome.css';

const RNDHome = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // User data
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const [userProfile, setUserProfile] = useState(null);

    // Dashboard stats
    const [stats, setStats] = useState({
        totalProjects: 24,
        totalTeamMembers: 48,
        totalPublications: 156,
        activeExperiments: 12,
        completedProjects: 18,
        ongoingDevelopments: 6,
        totalBudget: '₹2.5Cr',
        utilizationRate: 78
    });

    // Projects data
    const [projects, setProjects] = useState([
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
        },
        {
            id: 4,
            title: 'Renewable Energy Lab',
            category: 'Testing',
            status: 'Testing',
            progress: 90,
            team: 10,
            budget: '₹120L',
            deadline: '2024-06-30',
            lead: 'Dr. Reddy',
            description: 'Solar and wind energy research facility'
        },
        {
            id: 5,
            title: 'AR/VR Learning Modules',
            category: 'Development',
            status: 'In Progress',
            progress: 55,
            team: 7,
            budget: '₹50L',
            deadline: '2024-10-15',
            lead: 'Prof. Singh',
            description: 'Immersive learning experiences for engineering students'
        },
        {
            id: 6,
            title: 'Robotics Automation',
            category: 'Research',
            status: 'Planning',
            progress: 25,
            team: 9,
            budget: '₹65L',
            deadline: '2024-12-31',
            lead: 'Dr. Gupta',
            description: 'Industrial automation using collaborative robots'
        }
    ]);

    const [projectFilter, setProjectFilter] = useState('All');

    // Publications data
    const [publications, setPublications] = useState([
        {
            id: 1,
            title: 'Machine Learning Applications in Higher Education',
            authors: 'Dr. Sharma, Prof. Kumar',
            journal: 'IEEE Transactions on Education',
            year: 2024,
            citations: 45,
            impact: 4.2,
            type: 'Journal'
        },
        {
            id: 2,
            title: 'IoT-Based Smart Campus Architecture',
            authors: 'Prof. Kumar, Dr. Patel',
            journal: 'International Journal of Smart Technology',
            year: 2024,
            citations: 28,
            impact: 3.8,
            type: 'Journal'
        },
        {
            id: 3,
            title: 'Blockchain for Academic Credential Verification',
            authors: 'Dr. Patel, Dr. Reddy',
            journal: 'ACM Conference on Security',
            year: 2023,
            citations: 62,
            impact: 5.1,
            type: 'Conference'
        },
        {
            id: 4,
            title: 'Renewable Energy Integration in Educational Institutions',
            authors: 'Dr. Reddy, Prof. Singh',
            journal: 'Energy and Buildings',
            year: 2023,
            citations: 89,
            impact: 6.3,
            type: 'Journal'
        }
    ]);

    // Team members data
    const [teamMembers, setTeamMembers] = useState([
        {
            id: 1,
            name: 'Dr. Rajesh Sharma',
            role: 'Principal Investigator',
            expertise: ['AI', 'Machine Learning', 'Data Science'],
            projects: 5,
            publications: 28,
            avatar: null
        },
        {
            id: 2,
            name: 'Prof. Amit Kumar',
            role: 'Senior Researcher',
            expertise: ['IoT', 'Embedded Systems', 'Networks'],
            projects: 4,
            publications: 22,
            avatar: null
        },
        {
            id: 3,
            name: 'Dr. Priya Patel',
            role: 'Research Associate',
            expertise: ['Blockchain', 'Cybersecurity', 'Cryptography'],
            projects: 3,
            publications: 15,
            avatar: null
        },
        {
            id: 4,
            name: 'Dr. Suresh Reddy',
            role: 'Lead Scientist',
            expertise: ['Renewable Energy', 'Sustainability', 'Green Tech'],
            projects: 4,
            publications: 31,
            avatar: null
        },
        {
            id: 5,
            name: 'Prof. Vikram Singh',
            role: 'Technology Lead',
            expertise: ['AR/VR', 'Computer Graphics', 'HCI'],
            projects: 3,
            publications: 18,
            avatar: null
        },
        {
            id: 6,
            name: 'Dr. Neha Gupta',
            role: 'Robotics Specialist',
            expertise: ['Robotics', 'Automation', 'Control Systems'],
            projects: 3,
            publications: 20,
            avatar: null
        }
    ]);

    useEffect(() => {
        if (user.role !== 'R&D') {
            navigate('/login');
            return;
        }
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            setLoading(true);
            const profileRes = await profileAPI.getMe();
            setUserProfile(profileRes.data);
        } catch (err) {
            console.error('Error fetching initial data:', err);
            setError('Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    const filteredProjects = projectFilter === 'All'
        ? projects
        : projects.filter(p => p.category === projectFilter);

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const getStatusColor = (status) => {
        const colors = {
            'In Progress': 'status-progress',
            'Testing': 'status-testing',
            'Planning': 'status-planning',
            'Completed': 'status-completed'
        };
        return colors[status] || 'status-default';
    };

    const quickActions = [
        {
            id: 1,
            title: 'New Project',
            icon: '📁',
            color: 'action-blue',
            action: () => setSuccess('New Project feature coming soon!')
        },
        {
            id: 2,
            title: 'Add Publication',
            icon: '📚',
            color: 'action-green',
            action: () => setSuccess('Add Publication feature coming soon!')
        },
        {
            id: 3,
            title: 'Team Member',
            icon: '👥',
            color: 'action-purple',
            action: () => setSuccess('Add Team Member feature coming soon!')
        },
        {
            id: 4,
            title: 'Budget Report',
            icon: '💰',
            color: 'action-orange',
            action: () => setSuccess('Budget Report feature coming soon!')
        },
        {
            id: 5,
            title: 'Analytics',
            icon: '📊',
            color: 'action-teal',
            action: () => setActiveTab('analytics')
        },
        {
            id: 6,
            title: 'Export Data',
            icon: '📥',
            color: 'action-pink',
            action: () => setSuccess('Export Data feature coming soon!')
        }
    ];

    // Loading screen
    if (loading && !userProfile) {
        return (
            <div className="rnd-loading-screen">
                <div className="rnd-loader">
                    <div className="loader-ring"></div>
                    <div className="loader-ring"></div>
                    <div className="loader-ring"></div>
                    <div className="loader-logo">
                        <img src="/logo.png" alt="Loading..." />
                    </div>
                </div>
                <p className="loader-text">Loading R&D Portal...</p>
            </div>
        );
    }

    return (
        <RNDLayout
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            user={user}
            userProfile={userProfile}
            activeProjects={stats.totalProjects}
            logo="/logo.png"
        >
            <div className="rnd-container">
                {/* Messages */}
                {error && (
                    <div className="rnd-message error">
                        ⚠️ {error}
                        <button onClick={() => setError('')}>×</button>
                    </div>
                )}
                {success && (
                    <div className="rnd-message success">
                        ✅ {success}
                        <button onClick={() => setSuccess('')}>×</button>
                    </div>
                )}

                {/* Dashboard Tab */}
                {activeTab === 'dashboard' && (
                    <div className="rnd-dashboard fade-in">
                        {/* Hero Section */}
                        <div className="rnd-hero">
                            <div className="hero-content">
                                <div className="hero-text">
                                    <span className="hero-date">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                                    <h1 className="hero-title">
                                        Welcome to <span className="hero-highlight">R&D Portal</span>! 🚀
                                    </h1>
                                    <p className="hero-subtitle">Driving innovation and research excellence</p>
                                </div>
                                <div className="hero-stats-compact">
                                    <div className="hero-stat-compact">
                                        <div className="hero-stat-value">{stats.totalProjects}</div>
                                        <div className="hero-stat-label">Projects</div>
                                    </div>
                                    <div className="hero-stat-divider"></div>
                                    <div className="hero-stat-compact">
                                        <div className="hero-stat-value">{stats.totalTeamMembers}</div>
                                        <div className="hero-stat-label">Team Members</div>
                                    </div>
                                    <div className="hero-stat-divider"></div>
                                    <div className="hero-stat-compact">
                                        <div className="hero-stat-value">{stats.totalPublications}</div>
                                        <div className="hero-stat-label">Publications</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Stats Grid */}
                        <div className="rnd-stats-grid">
                            <div className="rnd-stat-card stat-cyan glass-card" onClick={() => setActiveTab('projects')}>
                                <div className="stat-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M9 11l3 3L22 4" />
                                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                                    </svg>
                                </div>
                                <div className="stat-info">
                                    <p className="stat-label">Active Experiments</p>
                                    <h2 className="stat-value">{stats.activeExperiments}</h2>
                                    <span className="stat-link">View all →</span>
                                </div>
                            </div>

                            <div className="rnd-stat-card stat-purple glass-card">
                                <div className="stat-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M12 2v20M2 12h20" />
                                    </svg>
                                </div>
                                <div className="stat-info">
                                    <p className="stat-label">Ongoing Developments</p>
                                    <h2 className="stat-value">{stats.ongoingDevelopments}</h2>
                                    <span className="stat-trend">In progress</span>
                                </div>
                            </div>

                            <div className="rnd-stat-card stat-green glass-card">
                                <div className="stat-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                        <polyline points="22 4 12 14.01 9 11.01" />
                                    </svg>
                                </div>
                                <div className="stat-info">
                                    <p className="stat-label">Completed Projects</p>
                                    <h2 className="stat-value">{stats.completedProjects}</h2>
                                    <span className="stat-trend positive">Success rate: 95%</span>
                                </div>
                            </div>

                            <div className="rnd-stat-card stat-orange glass-card">
                                <div className="stat-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <line x1="12" y1="1" x2="12" y2="23" />
                                        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                                    </svg>
                                </div>
                                <div className="stat-info">
                                    <p className="stat-label">Total Budget</p>
                                    <h2 className="stat-value">{stats.totalBudget}</h2>
                                    <span className="stat-trend">Utilization: {stats.utilizationRate}%</span>
                                </div>
                            </div>
                        </div>

                        {/* Quick Actions */}
                        <div className="rnd-section">
                            <h2 className="section-title">Quick Actions</h2>
                            <div className="quick-actions-grid">
                                {quickActions.map(action => (
                                    <button
                                        key={action.id}
                                        className={`quick-action-card glass-card ${action.color}`}
                                        onClick={action.action}
                                    >
                                        <div className="action-icon">{action.icon}</div>
                                        <div className="action-title">{action.title}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Recent Projects Preview */}
                        <div className="rnd-section">
                            <div className="section-header">
                                <h2 className="section-title">Recent Projects</h2>
                                <button className="view-all-btn" onClick={() => setActiveTab('projects')}>View All</button>
                            </div>
                            <div className="projects-preview-grid">
                                {projects.slice(0, 3).map(project => (
                                    <div key={project.id} className="project-preview-card glass-card">
                                        <div className="project-header">
                                            <h3>{project.title}</h3>
                                            <span className={`project-category ${project.category.toLowerCase()}`}>
                                                {project.category}
                                            </span>
                                        </div>
                                        <p className="project-description">{project.description}</p>
                                        <div className="project-progress">
                                            <div className="progress-info">
                                                <span>Progress</span>
                                                <span>{project.progress}%</span>
                                            </div>
                                            <div className="progress-bar">
                                                <div className="progress-fill" style={{ width: `${project.progress}%` }}></div>
                                            </div>
                                        </div>
                                        <div className="project-meta">
                                            <span>👥 {project.team} members</span>
                                            <span>💰 {project.budget}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Projects Tab */}
                {activeTab === 'projects' && (
                    <div className="rnd-projects fade-in">
                        <div className="rnd-toolbar">
                            <h2 className="toolbar-title">Research Projects</h2>
                            <div className="filter-buttons">
                                {['All', 'Research', 'Development', 'Testing'].map(filter => (
                                    <button
                                        key={filter}
                                        className={`filter-btn ${projectFilter === filter ? 'active' : ''}`}
                                        onClick={() => setProjectFilter(filter)}
                                    >
                                        {filter}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="projects-grid">
                            {filteredProjects.map(project => (
                                <div key={project.id} className="project-card glass-card">
                                    <div className="project-card-header">
                                        <div>
                                            <h3 className="project-title">{project.title}</h3>
                                            <p className="project-lead">Lead: {project.lead}</p>
                                        </div>
                                        <span className={`project-status ${getStatusColor(project.status)}`}>
                                            {project.status}
                                        </span>
                                    </div>

                                    <p className="project-description">{project.description}</p>

                                    <div className="project-progress-section">
                                        <div className="progress-header">
                                            <span>Progress</span>
                                            <span className="progress-percentage">{project.progress}%</span>
                                        </div>
                                        <div className="progress-bar">
                                            <div
                                                className="progress-fill"
                                                style={{ width: `${project.progress}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    <div className="project-details">
                                        <div className="detail-item">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                                <circle cx="9" cy="7" r="4" />
                                            </svg>
                                            <span>{project.team} members</span>
                                        </div>
                                        <div className="detail-item">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <line x1="12" y1="1" x2="12" y2="23" />
                                                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                                            </svg>
                                            <span>{project.budget}</span>
                                        </div>
                                        <div className="detail-item">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                                <line x1="16" y1="2" x2="16" y2="6" />
                                                <line x1="8" y1="2" x2="8" y2="6" />
                                                <line x1="3" y1="10" x2="21" y2="10" />
                                            </svg>
                                            <span>{formatDate(project.deadline)}</span>
                                        </div>
                                    </div>

                                    <div className="project-actions">
                                        <button className="btn-secondary">View Details</button>
                                        <button className="btn-primary">Update Progress</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Publications Tab */}
                {activeTab === 'publications' && (
                    <div className="rnd-publications fade-in">
                        <div className="rnd-toolbar">
                            <h2 className="toolbar-title">Research Publications</h2>
                            <button className="btn-primary">Add Publication</button>
                        </div>

                        <div className="publications-grid">
                            {publications.map(pub => (
                                <div key={pub.id} className="publication-card glass-card">
                                    <div className="publication-header">
                                        <span className={`pub-type ${pub.type.toLowerCase()}`}>{pub.type}</span>
                                        <span className="pub-year">{pub.year}</span>
                                    </div>
                                    <h3 className="publication-title">{pub.title}</h3>
                                    <p className="publication-authors">{pub.authors}</p>
                                    <p className="publication-journal">{pub.journal}</p>
                                    <div className="publication-metrics">
                                        <div className="metric">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                                <polyline points="14 2 14 8 20 8" />
                                            </svg>
                                            <span>{pub.citations} citations</span>
                                        </div>
                                        <div className="metric">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                            </svg>
                                            <span>Impact: {pub.impact}</span>
                                        </div>
                                    </div>
                                    <div className="publication-actions">
                                        <button className="btn-link">View Paper</button>
                                        <button className="btn-link">Download PDF</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Team Tab */}
                {activeTab === 'team' && (
                    <div className="rnd-team fade-in">
                        <div className="rnd-toolbar">
                            <h2 className="toolbar-title">Research Team</h2>
                            <button className="btn-primary">Add Member</button>
                        </div>

                        <div className="team-grid">
                            {teamMembers.map(member => (
                                <div key={member.id} className="team-card glass-card">
                                    <div className="team-avatar">
                                        {member.avatar ? (
                                            <img src={member.avatar} alt={member.name} />
                                        ) : (
                                            <div className="avatar-fallback">
                                                {member.name.split(' ').map(n => n[0]).join('')}
                                            </div>
                                        )}
                                    </div>
                                    <h3 className="team-name">{member.name}</h3>
                                    <p className="team-role">{member.role}</p>
                                    <div className="team-expertise">
                                        {member.expertise.map((skill, idx) => (
                                            <span key={idx} className="expertise-tag">{skill}</span>
                                        ))}
                                    </div>
                                    <div className="team-stats">
                                        <div className="team-stat">
                                            <span className="stat-value">{member.projects}</span>
                                            <span className="stat-label">Projects</span>
                                        </div>
                                        <div className="team-stat">
                                            <span className="stat-value">{member.publications}</span>
                                            <span className="stat-label">Publications</span>
                                        </div>
                                    </div>
                                    <button className="btn-secondary full-width">View Profile</button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Analytics Tab */}
                {activeTab === 'analytics' && (
                    <div className="rnd-analytics fade-in">
                        <h2 className="section-title">Research Analytics</h2>

                        <div className="analytics-grid">
                            <div className="analytics-card glass-card">
                                <h3 className="card-title">Project Distribution</h3>
                                <div className="chart-placeholder">
                                    <div className="chart-bar" style={{ height: '60%', background: 'var(--rnd-primary)' }}>
                                        <span>Research</span>
                                        <span>12</span>
                                    </div>
                                    <div className="chart-bar" style={{ height: '40%', background: 'var(--rnd-secondary)' }}>
                                        <span>Development</span>
                                        <span>8</span>
                                    </div>
                                    <div className="chart-bar" style={{ height: '20%', background: 'var(--rnd-accent)' }}>
                                        <span>Testing</span>
                                        <span>4</span>
                                    </div>
                                </div>
                            </div>

                            <div className="analytics-card glass-card">
                                <h3 className="card-title">Publications Trend</h3>
                                <div className="trend-chart">
                                    <div className="trend-line">
                                        <div className="trend-point" style={{ left: '10%', bottom: '20%' }}></div>
                                        <div className="trend-point" style={{ left: '30%', bottom: '35%' }}></div>
                                        <div className="trend-point" style={{ left: '50%', bottom: '55%' }}></div>
                                        <div className="trend-point" style={{ left: '70%', bottom: '70%' }}></div>
                                        <div className="trend-point" style={{ left: '90%', bottom: '85%' }}></div>
                                    </div>
                                    <p className="trend-info">📈 45% increase from last year</p>
                                </div>
                            </div>

                            <div className="analytics-card glass-card">
                                <h3 className="card-title">Budget Utilization</h3>
                                <div className="budget-chart">
                                    <div className="budget-circle">
                                        <svg viewBox="0 0 100 100">
                                            <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
                                            <circle
                                                cx="50"
                                                cy="50"
                                                r="40"
                                                fill="none"
                                                stroke="var(--rnd-primary)"
                                                strokeWidth="8"
                                                strokeDasharray="251.2"
                                                strokeDashoffset={251.2 * (1 - stats.utilizationRate / 100)}
                                                transform="rotate(-90 50 50)"
                                            />
                                        </svg>
                                        <div className="budget-percentage">{stats.utilizationRate}%</div>
                                    </div>
                                    <p className="budget-info">₹1.95Cr utilized of {stats.totalBudget}</p>
                                </div>
                            </div>

                            <div className="analytics-card glass-card">
                                <h3 className="card-title">Top Performers</h3>
                                <div className="performers-list">
                                    {teamMembers.slice(0, 5).map((member, idx) => (
                                        <div key={member.id} className="performer-item">
                                            <span className="performer-rank">#{idx + 1}</span>
                                            <span className="performer-name">{member.name}</span>
                                            <span className="performer-score">{member.publications} pubs</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Profile Tab */}
                {activeTab === 'profile' && (
                    <div className="rnd-profile fade-in">
                        <div className="profile-header glass-card">
                            <div className="profile-avatar-large">
                                {userProfile?.personalInfo?.profilePicture ? (
                                    <img src={userProfile.personalInfo.profilePicture} alt="Profile" />
                                ) : (
                                    <div className="avatar-fallback-large">
                                        {user?.username?.charAt(0)?.toUpperCase() || 'R'}
                                    </div>
                                )}
                            </div>
                            <div className="profile-info">
                                <h2>{formatDisplayName(userProfile, user?.username || 'R&D Admin')}</h2>
                                <p className="profile-role">R&D Administrator</p>
                                <p className="profile-email">{user?.username}</p>
                            </div>
                        </div>

                        <div className="profile-details glass-card">
                            <h3>Profile Details</h3>
                            <div className="detail-grid">
                                <div className="detail-row">
                                    <span className="detail-label">Employee ID</span>
                                    <span className="detail-value">{userProfile?.basicInfo?.empId || '-'}</span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">Department</span>
                                    <span className="detail-value">Research & Development</span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">Email</span>
                                    <span className="detail-value">{userProfile?.contactInfo?.personalEmail || user?.username}</span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">Mobile</span>
                                    <span className="detail-value">{userProfile?.contactInfo?.mobile || '-'}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </RNDLayout>
    );
};

export default RNDHome;
