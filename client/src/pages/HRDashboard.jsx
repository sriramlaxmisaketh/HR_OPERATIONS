import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { employeeAPI, dataAPI, hrProfileAPI } from "../services/api";
import "./HRDashboard.css";

const HRDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [userProfile, setUserProfile] = useState(null);

  // Data states
  const [employees, setEmployees] = useState([]);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [branches, setBranches] = useState([]);
  const [institutes, setInstitutes] = useState([]);

  // Create employee form state
  const [createForm, setCreateForm] = useState({
    employeeId: "",
    username: "",
    role: "",
    subRole: "",
    institute: "",
    branch: "",
    joiningDate: "",
  });

  // Available roles
  const roles = ["Management", "HR", "Director", "HOD", "R&D", "Exam Cell", "IQAC", "Employee", "General Administration"];

  // Sub-roles for specific roles
  const managementSubRoles = ["VC", "MD", "JD", "GM", "AGM", "Associate Director", "Assistant Director", "Placement"];
  const generalAdminSubRoles = ["Hostel", "Security", "Transport", "Attender"];

  // Institute toggle state (GNI or GNU) for Create Employee
  const [selectedInstitute, setSelectedInstitute] = useState("GNI");
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Default password for all new employees
  const DEFAULT_PASSWORD = "Welcome@123";

  // Selected employee for detail view
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeDetail, setEmployeeDetail] = useState(null);
  const [commentText, setCommentText] = useState("");

  // Action menu state
  const [openActionMenu, setOpenActionMenu] = useState(null);

  // Credentials modal state
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [credentialsForm, setCredentialsForm] = useState({
    userId: "",
    username: "",
    password: "",
    role: "",
    institute: "",
    branch: "",
  });
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Get current user
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    if (user.role !== "HR") {
      navigate("/login");
      return;
    }
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [branchRes, instituteRes, employeesRes, pendingRes, profileRes] =
        await Promise.all([
          dataAPI.getBranches(),
          dataAPI.getInstitutes(),
          employeeAPI.getAll(),
          employeeAPI.getPending(),
          hrProfileAPI.getProfile(),
        ]);
      setBranches(branchRes.data);
      setInstitutes(instituteRes.data);
      setEmployees(employeesRes.data);
      setPendingVerifications(pendingRes.data);
      setUserProfile(profileRes.data); // Need to add state for this
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Branch is required only for Employee and HOD roles
    const requiresBranch =
      createForm.role === "Employee" || createForm.role === "HOD";

    if (
      !createForm.employeeId ||
      !createForm.username ||
      !createForm.role ||
      !createForm.institute
    ) {
      setError("Please fill all required fields");
      return;
    }

    if (requiresBranch && !createForm.branch) {
      setError("Branch is required for Employee and HOD roles");
      return;
    }

    try {
      setLoading(true);
      const employeeData = {
        employeeId: createForm.employeeId,
        username: createForm.username,
        password: DEFAULT_PASSWORD,
        role: createForm.role,
        institute: createForm.institute,
        joiningDate: createForm.joiningDate || new Date().toISOString(),
      };

      // Only include branch if role requires it
      if (requiresBranch && createForm.branch) {
        employeeData.branch = createForm.branch;
      }

      await employeeAPI.create(employeeData);
      setSuccess(
        `Employee created successfully! Default password: ${DEFAULT_PASSWORD}`
      );
      setCreateForm({
        employeeId: "",
        username: "",
        role: "",
        institute: "",
        branch: "",
        joiningDate: "",
      });
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create employee");
    } finally {
      setLoading(false);
    }
  };

  const handleViewEmployee = async (userId) => {
    try {
      setLoading(true);
      const res = await employeeAPI.getById(userId);
      setEmployeeDetail(res.data);
      setSelectedEmployee(userId);
      setActiveTab("detail");
    } catch (err) {
      setError("Failed to load employee details");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmployee = async (userId) => {
    try {
      setLoading(true);
      await employeeAPI.verify(userId);
      setSuccess("Employee verified successfully!");
      fetchInitialData();
      setActiveTab("pending");
      setSelectedEmployee(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to verify employee");
    } finally {
      setLoading(false);
    }
  };

  const handleSendComment = async (userId) => {
    if (!commentText.trim()) {
      setError("Please enter a comment");
      return;
    }

    try {
      setLoading(true);
      await employeeAPI.sendComment(userId, commentText);
      setSuccess("Comment sent successfully!");
      setCommentText("");
      fetchInitialData();
      handleViewEmployee(userId);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send comment");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async (userId) => {
    if (!window.confirm("Are you sure you want to deactivate this employee?"))
      return;

    try {
      setLoading(true);
      await employeeAPI.delete(userId);
      setSuccess("Employee deactivated successfully!");
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to deactivate employee");
    } finally {
      setLoading(false);
    }
  };

  const handleReactivateEmployee = async (userId) => {
    if (!window.confirm("Are you sure you want to reactivate this employee?"))
      return;

    try {
      setLoading(true);
      await employeeAPI.reactivate(userId);
      setSuccess("Employee reactivated successfully!");
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reactivate employee");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAppraisal = async (userId) => {
    try {
      setLoading(true);
      const res = await employeeAPI.toggleAppraisal(userId);
      setSuccess(res.data.message);
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to toggle appraisal");
    } finally {
      setLoading(false);
    }
  };

  const openCredentialsModal = (emp) => {
    setCredentialsForm({
      userId: emp._id,
      username: emp.username,
      password: "",
      role: emp.role,
      institute: emp.institute?._id || "",
      branch: emp.branch?._id || "",
    });
    setShowCredentialsModal(true);
    setOpenActionMenu(null);
  };

  const handleUpdateCredentials = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const dataToSend = {
        username: credentialsForm.username,
        role: credentialsForm.role,
        institute: credentialsForm.institute,
        branch: credentialsForm.branch,
      };
      if (credentialsForm.password) {
        dataToSend.password = credentialsForm.password;
      }
      await employeeAPI.updateCredentials(credentialsForm.userId, dataToSend);
      setSuccess("Employee credentials updated successfully!");
      setShowCredentialsModal(false);
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const cancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending_details: { label: "Pending Details", class: "status-pending" },
      submitted: { label: "Submitted", class: "status-submitted" },
      verified: { label: "Verified", class: "status-verified" },
      needs_revision: { label: "Needs Revision", class: "status-revision" },
    };
    const config = statusConfig[status] || { label: status, class: "" };
    return (
      <span className={`status-badge ${config.class}`}>{config.label}</span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDateOnly = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Detail Row Component for employee detail view
  const DetailRow = ({ label, value }) => (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #eee" }}>
      <span style={{ color: "#6b7280" }}>{label}</span>
      <span style={{ fontWeight: 500 }}>{value || "-"}</span>
    </div>
  );

  // Show loading screen with logo while data loads initially
  if (loading && employees.length === 0) {
    return (
      <div className="dashboard-loading-screen">
        <div className="dashboard-loader">
          <div className="loader-ring"></div>
          <div className="loader-ring"></div>
          <div className="loader-ring"></div>
          <div className="loader-logo">
            <img src="/logo.png" alt="Loading..." />
          </div>
        </div>
        <p className="loader-text">Loading HR Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Glass Top Navigation */}
      <nav className="glass-nav-top">
        <div className="nav-brand">
          <img src="/logo.png" alt="GNI Logo" className="nav-logo" />
          <div className="brand-text">
            <h1>HR Portal</h1>
            <p>Employee Management</p>
          </div>
        </div>

        <div className="nav-links-pill-container">
          <button
            className={`nav-pill-item ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></svg>
            Overview
          </button>
          <button
            className={`nav-pill-item ${activeTab === "create" ? "active" : ""}`}
            onClick={() => setActiveTab("create")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" y1="8" x2="19" y2="14" /><line x1="22" y1="11" x2="16" y2="11" /></svg>
            Create
          </button>
          <button
            className={`nav-pill-item ${activeTab === "list" ? "active" : ""}`}
            onClick={() => setActiveTab("list")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
            Employees
          </button>
          <button
            className={`nav-pill-item ${activeTab === "pending" ? "active" : ""}`}
            onClick={() => setActiveTab("pending")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
            Pending
            {pendingVerifications.length > 0 && (
              <span className="pill-badge">{pendingVerifications.length}</span>
            )}
          </button>
        </div>

        <div className="nav-user">
          <button
            onClick={() => navigate("/hr-profile")}
            className="profile-pill-btn"
          >
            <div className="profile-avatar-ring">
              {userProfile?.personalInfo?.profilePicture ? (
                <img
                  src={`http://localhost:5000${userProfile.personalInfo.profilePicture}`}
                  alt="Profile"
                  className="profile-avatar-img"
                  onError={(e) => {
                    e.target.style.display = "none";
                    e.target.nextSibling.style.display = "flex";
                  }}
                />
              ) : null}
              <div className="profile-avatar-fallback" style={{ display: userProfile?.personalInfo?.profilePicture ? 'none' : 'flex' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
            </div>
            <span className="profile-name">{user.username}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
          </button>
          <div className="logout-container">
            <button onClick={handleLogout} className="logout-pill-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
            {showLogoutConfirm && (
              <div className="logout-popover">
                <div className="logout-popover-content">
                  <p>Are you sure you want to logout?</p>
                  <div className="logout-popover-actions">
                    <button className="logout-cancel-btn" onClick={cancelLogout}>Cancel</button>
                    <button className="logout-confirm-btn" onClick={confirmLogout}>Logout</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Messages */}
      {error && (
        <div
          style={{
            position: "fixed",
            top: "90px",
            right: "20px",
            zIndex: 1100,
          }}
          className="message error"
        >
          ⚠️ {error}
        </div>
      )}
      {success && (
        <div
          style={{
            position: "fixed",
            top: "90px",
            right: "20px",
            zIndex: 1100,
          }}
          className="message success"
        >
          ✅ {success}
        </div>
      )}

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="overview-section fade-enter-active">
            {/* Welcome Banner */}
            <div className="welcome-banner">
              <div className="welcome-content">
                <h1>Welcome back, <span className="highlight-text">{user.username}</span> 👋</h1>
                <p>Here's what's happening with your team today.</p>
              </div>
              <div className="welcome-illustration">
                <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="url(#grad1)" strokeWidth="1">
                  <defs>
                    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#4f46e5" />
                      <stop offset="100%" stopColor="#ec4899" />
                    </linearGradient>
                  </defs>
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid-enhanced">
              <div className="stat-card-enhanced stat-blue">
                <div className="stat-icon-enhanced">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                </div>
                <div className="stat-details">
                  <p className="stat-label">Total Employees</p>
                  <h2 className="stat-value">{employees.length}</h2>
                  <span className="stat-trend positive">+12% from last month</span>
                </div>
              </div>

              <div className="stat-card-enhanced stat-red">
                <div className="stat-icon-enhanced">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                </div>
                <div className="stat-details">
                  <p className="stat-label">Pending Verifications</p>
                  <h2 className="stat-value">{pendingVerifications.length}</h2>
                  <span className="stat-trend">Needs attention</span>
                </div>
              </div>

              <div className="stat-card-enhanced stat-green">
                <div className="stat-icon-enhanced">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                </div>
                <div className="stat-details">
                  <p className="stat-label">Verified Profiles</p>
                  <h2 className="stat-value">{employees.filter(e => e.profile?.verificationStatus?.status === "verified").length}</h2>
                  <span className="stat-trend positive">All good!</span>
                </div>
              </div>

              <div className="stat-card-enhanced stat-amber">
                <div className="stat-icon-enhanced">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>
                </div>
                <div className="stat-details">
                  <p className="stat-label">Pending Details</p>
                  <h2 className="stat-value">{employees.filter(e => e.profile?.verificationStatus?.status === "pending_details").length}</h2>
                  <span className="stat-trend">Awaiting input</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="quick-actions-section">
              <h3 className="section-title">Quick Actions</h3>
              <div className="quick-actions-grid">
                <button className="quick-action-card" onClick={() => setActiveTab('create')}>
                  <div className="qa-icon blue"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" y1="8" x2="19" y2="14" /><line x1="22" y1="11" x2="16" y2="11" /></svg></div>
                  <span>Add Employee</span>
                </button>
                <button className="quick-action-card" onClick={() => setActiveTab('pending')}>
                  <div className="qa-icon orange"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg></div>
                  <span>Review Pending</span>
                </button>
                <button className="quick-action-card" onClick={() => setActiveTab('list')}>
                  <div className="qa-icon green"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg></div>
                  <span>View All</span>
                </button>
                <button className="quick-action-card" onClick={() => navigate('/hr-profile')}>
                  <div className="qa-icon purple"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg></div>
                  <span>Settings</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Create Employee Tab */}
        {activeTab === "create" && (
          <div className="create-section fade-enter-active">
            <div className="glass-form-card">
              <h2
                style={{
                  marginBottom: "2rem",
                  fontSize: "1.5rem",
                  borderBottom: "1px solid #eee",
                  paddingBottom: "1rem",
                }}
              >
                Create New Employee
              </h2>

              <form onSubmit={handleCreateEmployee}>
                {/* Institute Toggle */}
                <div
                  style={{
                    marginBottom: "2rem",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <label
                    style={{
                      marginBottom: "10px",
                      fontSize: "0.9rem",
                      color: "#6b7280",
                    }}
                  >
                    Select Institute Type
                  </label>
                  <div className="institute-pills">
                    <button
                      type="button"
                      className={`institute-pill gni-pill ${selectedInstitute === "GNI" ? "active" : ""
                        }`}
                      onClick={() => {
                        if (!isTransitioning) {
                          setIsTransitioning(true);
                          setSelectedInstitute("GNI");
                          setTimeout(() => setIsTransitioning(false), 500);
                          setCreateForm({
                            ...createForm,
                            institute: "",
                            branch: "",
                          });
                        }
                      }}
                    >
                      🏛️ GNI
                    </button>
                    <button
                      type="button"
                      className={`institute-pill gnu-pill ${selectedInstitute === "GNU" ? "active" : ""
                        }`}
                      onClick={() => {
                        if (!isTransitioning) {
                          setIsTransitioning(true);
                          setSelectedInstitute("GNU");
                          setTimeout(() => setIsTransitioning(false), 500);
                          setCreateForm({
                            ...createForm,
                            institute: "",
                            branch: "",
                          });
                        }
                      }}
                    >
                      🎓 GNU
                    </button>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label
                      style={{
                        display: "block",
                        marginBottom: "8px",
                        fontSize: "0.9rem",
                        fontWeight: 500,
                      }}
                    >
                      Employee ID *
                    </label>
                    <input
                      className="glass-input"
                      type="text"
                      value={createForm.employeeId}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          employeeId: e.target.value,
                        })
                      }
                      placeholder="e.g., EMP001"
                    />
                  </div>

                  <div className="form-group">
                    <label
                      style={{
                        display: "block",
                        marginBottom: "8px",
                        fontSize: "0.9rem",
                        fontWeight: 500,
                      }}
                    >
                      Username *
                    </label>
                    <input
                      className="glass-input"
                      type="text"
                      value={createForm.username}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          username: e.target.value,
                        })
                      }
                      placeholder="e.g., john_doe"
                    />
                  </div>

                  <div className="form-group">
                    <label
                      style={{
                        display: "block",
                        marginBottom: "8px",
                        fontSize: "0.9rem",
                        fontWeight: 500,
                      }}
                    >
                      Role *
                    </label>
                    <select
                      className="glass-input"
                      value={createForm.role}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, role: e.target.value, subRole: "" })
                      }
                    >
                      <option value="">Select Role</option>
                      {roles.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Sub-Role for Management */}
                  {createForm.role === "Management" && (
                    <div className="form-group">
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.9rem",
                          fontWeight: 500,
                        }}
                      >
                        Position *
                      </label>
                      <select
                        className="glass-input"
                        value={createForm.subRole}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, subRole: e.target.value })
                        }
                      >
                        <option value="">Select Position</option>
                        {managementSubRoles.map((subRole) => (
                          <option key={subRole} value={subRole}>
                            {subRole}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Sub-Role for General Administration */}
                  {createForm.role === "General Administration" && (
                    <div className="form-group">
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.9rem",
                          fontWeight: 500,
                        }}
                      >
                        Department *
                      </label>
                      <select
                        className="glass-input"
                        value={createForm.subRole}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, subRole: e.target.value })
                        }
                      >
                        <option value="">Select Department</option>
                        {generalAdminSubRoles.map((subRole) => (
                          <option key={subRole} value={subRole}>
                            {subRole}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="form-group">
                    <label
                      style={{
                        display: "block",
                        marginBottom: "8px",
                        fontSize: "0.9rem",
                        fontWeight: 500,
                      }}
                    >
                      Institute *
                    </label>
                    <select
                      className="glass-input"
                      value={createForm.institute}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          institute: e.target.value,
                          branch: "",
                        })
                      }
                    >
                      <option value="">Select Institute</option>
                      {institutes
                        .filter((i) => i.type === selectedInstitute)
                        .map((i) => (
                          <option key={i._id} value={i._id}>
                            {i.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  {(createForm.role === "Employee" ||
                    createForm.role === "HOD") && (
                      <div className="form-group full-width">
                        <label
                          style={{
                            display: "block",
                            marginBottom: "8px",
                            fontSize: "0.9rem",
                            fontWeight: 500,
                          }}
                        >
                          Branch *
                        </label>
                        <select
                          className="glass-input"
                          value={createForm.branch}
                          onChange={(e) =>
                            setCreateForm({
                              ...createForm,
                              branch: e.target.value,
                            })
                          }
                          disabled={!createForm.institute}
                        >
                          <option value="">Select Branch</option>
                          {branches
                            .filter(
                              (b) =>
                                b.institute === createForm.institute ||
                                b.institute?._id === createForm.institute
                            )
                            .map((b) => (
                              <option key={b._id} value={b._id}>
                                {b.name}
                              </option>
                            ))}
                        </select>
                      </div>
                    )}

                  {/* Joining Date Field */}
                  <div className="form-group full-width">
                    <label
                      style={{
                        display: "block",
                        marginBottom: "8px",
                        fontSize: "0.9rem",
                        fontWeight: 500,
                      }}
                    >
                      Joining Date *
                    </label>
                    <input
                      className="glass-input"
                      type="date"
                      value={createForm.joiningDate}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          joiningDate: e.target.value,
                        })
                      }
                      max={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="submit-btn-glass"
                  disabled={loading}
                >
                  {loading ? "Creating..." : "Create Employee Account"}
                </button>

                <p
                  style={{
                    marginTop: "1rem",
                    fontSize: "0.85rem",
                    color: "#6b7280",
                    textAlign: "center",
                  }}
                >
                  Default password for all new accounts is{" "}
                  <strong>{DEFAULT_PASSWORD}</strong>
                </p>
              </form>
            </div>

            {/* Info Panel */}
            <div className="info-panel-glass">
              <h3>✨ Welcome to the Hub</h3>
              <p
                style={{
                  lineHeight: "1.6",
                  color: "#4b5563",
                  marginBottom: "1.5rem",
                }}
              >
                Create and manage your organization's talent pool with ease.
                This simplified form allows you to quickly onboard new staff
                members.
              </p>

              <div
                style={{
                  background: "rgba(255,255,255,0.5)",
                  padding: "1rem",
                  borderRadius: "12px",
                  marginBottom: "1.5rem",
                }}
              >
                <h4 style={{ marginBottom: "0.5rem", color: "#4f46e5" }}>
                  🚀 Quick Tips
                </h4>
                <ul
                  style={{
                    paddingLeft: "1.2rem",
                    color: "#4b5563",
                    fontSize: "0.9rem",
                  }}
                >
                  <li>Select the correct Institute (GNI/GNU) first.</li>
                  <li>Branch is mandatory for Employees and HODs.</li>
                  <li>Directors and R&D roles bypass branch selection.</li>
                </ul>
              </div>

              <div
                className="mini-stats"
                style={{ display: "flex", gap: "1rem" }}
              >
                <div
                  style={{
                    flex: 1,
                    background: "white",
                    padding: "1rem",
                    borderRadius: "12px",
                    textAlign: "center",
                    boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
                  }}
                >
                  <div
                    style={{
                      fontSize: "1.5rem",
                      fontWeight: "bold",
                      color: "#4f46e5",
                    }}
                  >
                    {employees.length}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#6b7280" }}>
                    Total Staff
                  </div>
                </div>
                <div
                  style={{
                    flex: 1,
                    background: "white",
                    padding: "1rem",
                    borderRadius: "12px",
                    textAlign: "center",
                    boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
                  }}
                >
                  <div
                    style={{
                      fontSize: "1.5rem",
                      fontWeight: "bold",
                      color: "#10b981",
                    }}
                  >
                    {activeTab === "create" ? "Active" : ""}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#6b7280" }}>
                    System Status
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* List Tab */}
        {activeTab === "list" && (
          <div className="list-section fade-enter-active">
            <div className="glass-table-container">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "1.5rem",
                  padding: "0 0.5rem",
                }}
              >
                <h2>All Employees</h2>
                <input
                  type="text"
                  placeholder="Search employees..."
                  className="glass-input"
                  style={{ width: "300px" }}
                />
              </div>
              <table className="glass-table">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Branch</th>
                    <th>Institute</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                          }}
                        >
                          <div
                            style={{
                              width: "32px",
                              height: "32px",
                              borderRadius: "50%",
                              background: "#e0e7ff",
                              color: "#4f46e5",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "0.8rem",
                              fontWeight: "bold",
                            }}
                          >
                            {emp.username.charAt(0).toUpperCase()}
                          </div>
                          {emp.username}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 500 }}>{emp.role}</span>
                      </td>
                      <td>{emp.branch?.name || "-"}</td>
                      <td>{emp.institute?.name || "-"}</td>
                      <td>
                        {getStatusBadge(
                          emp.profile?.verificationStatus?.status ||
                          "pending_details"
                        )}
                      </td>
                      <td>
                        <div className="action-menu-container">
                          <button
                            className="action-menu-trigger"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenActionMenu(openActionMenu === emp._id ? null : emp._id);
                            }}
                          >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                              <circle cx="12" cy="5" r="2" />
                              <circle cx="12" cy="12" r="2" />
                              <circle cx="12" cy="19" r="2" />
                            </svg>
                          </button>
                          {openActionMenu === emp._id && (
                            <div className="action-menu-dropdown">
                              <button
                                className="action-menu-item"
                                onClick={() => {
                                  handleViewEmployee(emp._id);
                                  setOpenActionMenu(null);
                                }}
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                                View
                              </button>
                              <button
                                className="action-menu-item"
                                onClick={() => openCredentialsModal(emp)}
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
                                Update Credentials
                              </button>
                              {emp.isActive ? (
                                <button
                                  className="action-menu-item action-menu-danger"
                                  onClick={() => {
                                    handleDeleteEmployee(emp._id);
                                    setOpenActionMenu(null);
                                  }}
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                                  Deactivate
                                </button>
                              ) : (
                                <button
                                  className="action-menu-item action-menu-success"
                                  onClick={() => {
                                    handleReactivateEmployee(emp._id);
                                    setOpenActionMenu(null);
                                  }}
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                                  Reactivate
                                </button>
                              )}
                              <button
                                className="action-menu-item"
                                onClick={() => {
                                  handleToggleAppraisal(emp._id);
                                  setOpenActionMenu(null);
                                }}
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>
                                {emp.profile?.appraisalStatus?.isActive ? 'Deactivate Appraisal' : 'Activate Appraisal'}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {employees.length === 0 && (
                    <tr>
                      <td
                        colSpan="6"
                        style={{
                          textAlign: "center",
                          padding: "2rem",
                          color: "#6b7280",
                        }}
                      >
                        No employees found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pending Tab */}
        {activeTab === "pending" && (
          <div className="list-section fade-enter-active">
            <div className="glass-table-container">
              <h2 style={{ marginBottom: "1.5rem" }}>
                Pending Verification Requests
              </h2>
              <div
                className="pending-grid"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                  gap: "1.5rem",
                }}
              >
                {pendingVerifications.map((profile) => (
                  <div
                    key={profile._id}
                    className="stat-card"
                    style={{ display: "block" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "start",
                        marginBottom: "1rem",
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            fontSize: "1.1rem",
                            fontWeight: 700,
                            color: "#1f2937",
                          }}
                        >
                          {profile.personalInfo?.fullName || "Unknown"}
                        </h3>
                        <p style={{ fontSize: "0.9rem", color: "#6b7280" }}>
                          @{profile.userId?.username}
                        </p>
                      </div>
                      <span className="status-badge status-submitted">
                        Submitted
                      </span>
                    </div>
                    <div
                      style={{
                        marginBottom: "1rem",
                        fontSize: "0.9rem",
                        color: "#4b5563",
                      }}
                    >
                      <p>
                        Submitted:{" "}
                        {formatDate(
                          profile.verificationStatus?.lastSubmittedAt
                        )}
                      </p>
                    </div>
                    <button
                      className="action-btn view-btn"
                      style={{
                        width: "100%",
                        textAlign: "center",
                        marginTop: "auto",
                      }}
                      onClick={() => handleViewEmployee(profile.userId?._id)}
                    >
                      Review Application
                    </button>
                  </div>
                ))}
                {pendingVerifications.length === 0 && (
                  <div
                    style={{
                      gridColumn: "1/-1",
                      textAlign: "center",
                      padding: "3rem",
                      color: "#6b7280",
                    }}
                  >
                    <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>
                      🎉
                    </div>
                    <h3>All caught up!</h3>
                    <p>No pending verifications at the moment.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Detail View Overlay or Section */}
        {activeTab === "detail" && employeeDetail && (
          <div
            className="detail-section fade-enter-active"
            style={{
              background: "rgba(255,255,255,0.8)",
              backdropFilter: "blur(20px)",
              borderRadius: "20px",
              padding: "2rem",
              marginTop: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "2rem",
              }}
            >
              <button
                className="nav-item"
                onClick={() => {
                  setActiveTab("list");
                  setSelectedEmployee(null);
                }}
                style={{ padding: 0 }}
              >
                ← Back to List
              </button>
              <h2 style={{ margin: 0 }}>Employee Profile</h2>
              <div></div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: "1.5rem" }}>
              {/* Basic Info */}
              <div className="glass-form-card">
                <h3 style={{ marginBottom: "1rem", color: "#4f46e5" }}>👤 Basic Information</h3>
                <DetailRow label="Employee ID" value={employeeDetail.profile?.basicInfo?.empId || employeeDetail.employeeId} />
                <DetailRow label="Name" value={`${employeeDetail.profile?.basicInfo?.salutation || ''} ${employeeDetail.profile?.basicInfo?.name || ''} ${employeeDetail.profile?.basicInfo?.surname || ''}`.trim() || employeeDetail.profile?.personalInfo?.fullName} />
                <DetailRow label="Date of Birth" value={formatDateOnly(employeeDetail.profile?.basicInfo?.dateOfBirth)} />
                <DetailRow label="Gender" value={employeeDetail.profile?.basicInfo?.gender || employeeDetail.profile?.personalInfo?.gender} />
              </div>

              {/* Contact Info */}
              <div className="glass-form-card">
                <h3 style={{ marginBottom: "1rem", color: "#4f46e5" }}>📞 Contact Information</h3>
                <DetailRow label="Mobile" value={employeeDetail.profile?.contactInfo?.mobile || employeeDetail.profile?.personalInfo?.phone} />
                <DetailRow label="Personal Email" value={employeeDetail.profile?.contactInfo?.personalEmail || employeeDetail.profile?.personalInfo?.email} />
                <DetailRow label="Official Email" value={employeeDetail.profile?.contactInfo?.officialEmail} />
                <DetailRow label="Emergency Contact" value={employeeDetail.profile?.contactInfo?.emergencyContact} />
              </div>

              {/* Family Info */}
              <div className="glass-form-card">
                <h3 style={{ marginBottom: "1rem", color: "#4f46e5" }}>👨‍👩‍👧 Family Details</h3>
                <DetailRow label="Father's Name" value={employeeDetail.profile?.familyInfo?.fatherName} />
                <DetailRow label="Mother's Name" value={employeeDetail.profile?.familyInfo?.motherName} />
                <DetailRow label="Marital Status" value={employeeDetail.profile?.familyInfo?.maritalStatus} />
                <DetailRow label="Spouse Name" value={employeeDetail.profile?.familyInfo?.spouseName} />
              </div>

              {/* Identity Info */}
              <div className="glass-form-card">
                <h3 style={{ marginBottom: "1rem", color: "#4f46e5" }}>🪪 Identity Documents</h3>
                <DetailRow label="Blood Group" value={employeeDetail.profile?.identityInfo?.bloodGroup} />
                <DetailRow label="Aadhar" value={employeeDetail.profile?.identityInfo?.aadhar} />
                <DetailRow label="PAN" value={employeeDetail.profile?.identityInfo?.pan} />
                <DetailRow label="Passport" value={employeeDetail.profile?.identityInfo?.passport} />
              </div>

              {/* Professional Info */}
              <div className="glass-form-card">
                <h3 style={{ marginBottom: "1rem", color: "#4f46e5" }}>💼 Professional Information</h3>
                <DetailRow label="Date of Joining" value={formatDateOnly(employeeDetail.profile?.professionalInfo?.doj)} />
                <DetailRow label="Department" value={employeeDetail.profile?.professionalInfo?.departmentName} />
                <DetailRow label="Designation" value={employeeDetail.profile?.professionalInfo?.designation} />
                <DetailRow label="Category" value={employeeDetail.profile?.professionalInfo?.employeeCategory} />
                <DetailRow label="Experience" value={employeeDetail.profile?.professionalInfo?.yearsOfExperience ? `${employeeDetail.profile.professionalInfo.yearsOfExperience} years` : '-'} />
                <DetailRow label="Status" value={getStatusBadge(employeeDetail.profile?.verificationStatus?.status)} />
              </div>

              {/* Education */}
              <div className="glass-form-card">
                <h3 style={{ marginBottom: "1rem", color: "#4f46e5" }}>🎓 Education</h3>
                <DetailRow label="Highest Qualification" value={employeeDetail.profile?.certifications?.highestQualification} />
                <DetailRow label="UG Degree" value={employeeDetail.profile?.educationUG?.degree} />
                <DetailRow label="PG Degree" value={employeeDetail.profile?.educationPG?.degree} />
                <DetailRow label="PhD" value={employeeDetail.profile?.educationPhD?.topic ? 'Yes' : 'No'} />
                <DetailRow label="NET/SET/SLET" value={employeeDetail.profile?.certifications?.netSetSlet} />
              </div>

              {/* Academic Output */}
              <div className="glass-form-card">
                <h3 style={{ marginBottom: "1rem", color: "#4f46e5" }}>📊 Academic Output</h3>
                <DetailRow label="Publications" value={employeeDetail.profile?.academicOutput?.noOfPublications} />
                <DetailRow label="Books Published" value={employeeDetail.profile?.academicOutput?.noOfBooksPublished} />
                <DetailRow label="Patents" value={employeeDetail.profile?.academicOutput?.noOfPatents} />
                <DetailRow label="PhD Scholars" value={employeeDetail.profile?.academicOutput?.noOfPhDScholars} />
              </div>

              {/* Bank & Statutory */}
              <div className="glass-form-card">
                <h3 style={{ marginBottom: "1rem", color: "#4f46e5" }}>🏦 Bank & Statutory</h3>
                <DetailRow label="Bank Name" value={employeeDetail.profile?.bankInfo?.bankName} />
                <DetailRow label="Account No" value={employeeDetail.profile?.bankInfo?.accountNo} />
                <DetailRow label="PF No." value={employeeDetail.profile?.statutoryInfo?.pfNo} />
                <DetailRow label="UAN No." value={employeeDetail.profile?.statutoryInfo?.pfUanNo} />
              </div>

              {/* Nominee */}
              <div className="glass-form-card">
                <h3 style={{ marginBottom: "1rem", color: "#4f46e5" }}>👥 Nominee</h3>
                <DetailRow label="Nominee Name" value={employeeDetail.profile?.nomineeInfo?.nomineeName} />
                <DetailRow label="Relationship" value={employeeDetail.profile?.nomineeInfo?.nomineeRelationship} />
                <DetailRow label="Contact" value={employeeDetail.profile?.nomineeInfo?.nomineeContact} />
              </div>
            </div>

            {/* Verification Actions */}
            {employeeDetail.profile?.verificationStatus?.status ===
              "submitted" && (
                <div
                  className="glass-form-card"
                  style={{
                    marginTop: "2rem",
                    background: "#fffbeb",
                    border: "1px solid #fde68a",
                  }}
                >
                  <h3 style={{ color: "#92400e", marginBottom: "1rem" }}>
                    Verification Required
                  </h3>
                  <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                    <button
                      onClick={() => handleVerifyEmployee(selectedEmployee)}
                      className="submit-btn-glass"
                      style={{ flex: 1, background: "#16a34a" }}
                    >
                      Approve & Verify
                    </button>
                    <div style={{ flex: 2, display: "flex", gap: "10px" }}>
                      <input
                        type="text"
                        className="glass-input"
                        placeholder="Reason for revision..."
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                      />
                      <button
                        onClick={() => handleSendComment(selectedEmployee)}
                        className="action-btn delete-btn"
                        style={{ padding: "0 20px" }}
                      >
                        Request Changes
                      </button>
                    </div>
                  </div>
                </div>
              )}

            {/* Comments History can be added here similar to before */}
          </div>
        )}
      </main>

      {/* Credentials Update Modal */}
      {showCredentialsModal && (
        <div className="modal-overlay" onClick={() => setShowCredentialsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Update Employee Credentials</h2>
              <button className="modal-close" onClick={() => setShowCredentialsModal(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleUpdateCredentials} className="modal-form">
              <div className="form-group">
                <label>Username</label>
                <input
                  className="glass-input"
                  type="text"
                  value={credentialsForm.username}
                  onChange={(e) => setCredentialsForm({ ...credentialsForm, username: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>New Password (leave blank to keep current)</label>
                <input
                  className="glass-input"
                  type="password"
                  value={credentialsForm.password}
                  onChange={(e) => setCredentialsForm({ ...credentialsForm, password: e.target.value })}
                  placeholder="Enter new password..."
                />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select
                  className="glass-input"
                  value={credentialsForm.role}
                  onChange={(e) => setCredentialsForm({ ...credentialsForm, role: e.target.value })}
                  required
                >
                  {roles.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Institute</label>
                <select
                  className="glass-input"
                  value={credentialsForm.institute}
                  onChange={(e) => setCredentialsForm({ ...credentialsForm, institute: e.target.value, branch: "" })}
                  required
                >
                  <option value="">Select Institute</option>
                  {institutes.map((i) => (
                    <option key={i._id} value={i._id}>{i.name}</option>
                  ))}
                </select>
              </div>
              {(credentialsForm.role === "Employee" || credentialsForm.role === "HOD") && (
                <div className="form-group">
                  <label>Branch</label>
                  <select
                    className="glass-input"
                    value={credentialsForm.branch}
                    onChange={(e) => setCredentialsForm({ ...credentialsForm, branch: e.target.value })}
                    required
                  >
                    <option value="">Select Branch</option>
                    {branches
                      .filter((b) => b.institute === credentialsForm.institute || b.institute?._id === credentialsForm.institute)
                      .map((b) => (
                        <option key={b._id} value={b._id}>{b.name}</option>
                      ))}
                  </select>
                </div>
              )}
              <div className="modal-actions">
                <button type="button" className="action-btn" onClick={() => setShowCredentialsModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="submit-btn-glass" disabled={loading}>
                  {loading ? "Updating..." : "Update Credentials"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HRDashboard;
