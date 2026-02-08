import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { employeeAPI, dataAPI, hrProfileAPI, hierarchyAPI, BASE_URL } from "../services/api";
import html2pdf from "html2pdf.js";
import * as XLSX from "xlsx";
import HRLayout from "./HRLayout";
import { formatDisplayName } from "../utils/formatDisplayName";
import "./HRDashboard.css";
import HRAppraisalDashboard from "../components/HRAppraisalDashboard";
import VerificationPanel from "../components/VerificationPanel";
import Hierarchy from "./Hierarchy";
import BulkUploadWizard from "../components/BulkUploadWizard";
import AddEmployeeSystem from "../components/AddEmployeeSystem";
import InstitutionManagement from "../components/InstitutionManagement";

const HRDashboard = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || "overview";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Auto-dismiss success message after 5 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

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
    email: "",
    role: "",
    subRole: "",
    institute: "",
    branch: "",
    joiningDate: "",
    reportingRoleId: "",
    reportingTo: "", // Store Reporting Manager's Employee ID
  });

  // Reporting roles for dropdown
  const [reportingRoles, setReportingRoles] = useState([]);
  // Managers for dropdown ("Reporting To" person)
  const [managers, setManagers] = useState([]);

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

  // Early Appraisal Activation Modal state
  const [earlyActivationModal, setEarlyActivationModal] = useState({
    show: false,
    userId: null,
    expectedDate: null,
    reason: ""
  });

  // PDF Preview state
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);

  // Bulk Upload state
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [bulkUploadMode, setBulkUploadMode] = useState(false); // false = single, true = bulk
  const [bulkUploadData, setBulkUploadData] = useState([]);
  const [bulkValidationResults, setBulkValidationResults] = useState(null);
  const [bulkUploadProgress, setBulkUploadProgress] = useState({
    isUploading: false,
    isValidating: false,
    results: null
  });
  const [dragActive, setDragActive] = useState(false);

  // Enhanced Bulk Upload Wizard state
  const [showBulkWizard, setShowBulkWizard] = useState(false);
  // Add Employee Wizard state
  const [showAddEmployeeWizard, setShowAddEmployeeWizard] = useState(false);
  // Add Employee Choice Modal state
  const [showAddEmployeeChoice, setShowAddEmployeeChoice] = useState(false);

  // Search state (for global search in header)
  const [searchQuery, setSearchQuery] = useState("");

  // Filter state for All Employees table
  const [filterRole, setFilterRole] = useState("All");
  const [filterBranch, setFilterBranch] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

  const renderVerificationBadge = (status) => {
    if (status === 'verified') return <span style={{ marginLeft: '8px', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px', backgroundColor: '#def7ec', color: '#03543f', border: '1px solid #bcf0da' }}>Verified ✓</span>;
    if (status === 'pending' || !status) return <span style={{ marginLeft: '8px', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px', backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fce96a' }}>Pending</span>;
    if (status === 'rejected') return <span style={{ marginLeft: '8px', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px', backgroundColor: '#fde8e8', color: '#9b1c1c', border: '1px solid #fbd5d5' }}>Revision</span>;
    return null;
  };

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
      const [branchRes, instituteRes, employeesRes, pendingRes, profileRes, reportingRolesRes, managersRes] =
        await Promise.all([
          dataAPI.getBranches(),
          dataAPI.getInstitutes(),
          employeeAPI.getAll(),
          employeeAPI.getPending(),
          hrProfileAPI.getProfile(),
          hierarchyAPI.getReportingRoles(),
          employeeAPI.getManagers(),
        ]);
      setBranches(branchRes.data);
      setInstitutes(instituteRes.data);
      setEmployees(employeesRes.data);
      setPendingVerifications(pendingRes.data);
      setUserProfile(profileRes.data);
      setReportingRoles(reportingRolesRes.data.roles || []);
      setManagers(managersRes.data || []);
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
      !createForm.email ||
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
        email: createForm.email,
        password: DEFAULT_PASSWORD,
        role: createForm.role,
        institute: createForm.institute,
        joiningDate: createForm.joiningDate || new Date().toISOString(),
      };

      // Only include branch if role requires it
      if (requiresBranch && createForm.branch) {
        employeeData.branch = createForm.branch;
      }

      // Include reporting manager if selected
      if (createForm.reportingTo) {
        employeeData.reportingTo = createForm.reportingTo;
      }
      // Include reporting role if selected (Legacy fallback)
      if (createForm.reportingRoleId) {
        employeeData.reportingRoleId = createForm.reportingRoleId;
      }

      await employeeAPI.create(employeeData);
      setSuccess(
        `Employee created successfully! Welcome email sent to ${createForm.email}. Default password: ${DEFAULT_PASSWORD}`
      );
      setCreateForm({
        employeeId: "",
        username: "",
        email: "",
        role: "",
        institute: "",
        branch: "",
        joiningDate: "",
        reportingRoleId: "",
        reportingTo: "",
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

  // Unlock verified profile so employee can update their details
  const handleUnlockProfile = async (userId) => {
    const reason = window.prompt("Enter reason for unlocking (optional):", "Profile update requested");

    try {
      setLoading(true);
      await employeeAPI.unlock(userId, reason || "");
      setSuccess("Profile unlocked! Employee can now update their details.");
      fetchInitialData();
      handleViewEmployee(userId);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to unlock profile");
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivateEmployee = async (userId) => {
    if (!window.confirm("Are you sure you want to deactivate this employee? They will not be able to login, but data is preserved."))
      return;

    try {
      setLoading(true);
      await employeeAPI.deactivate(userId);
      setSuccess("Employee deactivated successfully!");
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to deactivate employee");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async (userId) => {
    if (!window.confirm("CRITICAL WARNING: This will PERMANENTLY DELETE the employee and ALL related data (Profile, Logs, etc). This cannot be undone.\n\nAre you sure you want to proceed?"))
      return;

    try {
      setLoading(true);
      await employeeAPI.delete(userId);
      setSuccess("Employee permanently deleted!");
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete employee");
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

  const handleToggleAppraisal = async (userId, reason = null) => {
    try {
      setLoading(true);
      console.log('[Frontend] Calling toggleAppraisal for:', userId, 'with reason:', reason);
      const res = await employeeAPI.toggleAppraisal(userId, reason ? { reason } : {});
      console.log('[Frontend] Success response:', res.data);
      setSuccess(res.data.message);
      setEarlyActivationModal({ show: false, userId: null, expectedDate: null, reason: "" });
      fetchInitialData();
    } catch (err) {
      console.log('[Frontend] Error response:', err.response?.data);
      // Check if it's an early activation error
      if (err.response?.data?.isEarlyActivation) {
        console.log('[Frontend] Early activation detected, showing modal');
        setEarlyActivationModal({
          show: true,
          userId: userId,
          expectedDate: err.response.data.expectedDate,
          reason: ""
        });
      } else {
        setError(err.response?.data?.message || "Failed to toggle appraisal");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEarlyActivationSubmit = () => {
    if (!earlyActivationModal.reason.trim()) {
      setError("Please provide a reason for early activation");
      return;
    }
    handleToggleAppraisal(earlyActivationModal.userId, earlyActivationModal.reason);
  };

  const openCredentialsModal = (emp) => {
    setCredentialsForm({
      userId: emp._id,
      employeeId: emp.profile?.basicInfo?.empId || "",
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
        employeeId: credentialsForm.employeeId,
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

  // ========== BULK UPLOAD HANDLERS ==========

  const handleDownloadTemplate = async () => {
    try {
      setSuccess("");
      setError("");
      const response = await employeeAPI.downloadTemplate();
      // response.data is already a blob when responseType: 'blob' is set
      const blob = response.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'employee_bulk_upload_template.csv');
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      setSuccess("Template downloaded successfully!");
    } catch (err) {
      console.error("Download error:", err);
      setError(err.response?.data?.message || "Failed to download template. Please try again.");
    }
  };

  // Helper function to normalize header names from various formats to expected camelCase
  const normalizeHeader = (header) => {
    if (!header) return '';

    // Remove asterisks and trim
    const cleaned = String(header).replace(/\*/g, '').trim().toLowerCase();

    // Header mappings for common variations
    const headerMappings = {
      // Employee ID variations
      'employeeid': 'employeeId',
      'employee id': 'employeeId',
      'employee_id': 'employeeId',
      'emp id': 'employeeId',
      'emp_id': 'employeeId',
      'empid': 'employeeId',
      'id': 'employeeId',

      // Username/Name variations
      'username': 'username',
      'user name': 'username',
      'user_name': 'username',
      'name': 'username',
      'full name': 'username',
      'fullname': 'username',
      'full_name': 'username',
      'employee name': 'username',
      'employeename': 'username',

      // Email variations
      'email': 'email',
      'emailid': 'email',
      'email id': 'email',
      'email_id': 'email',
      'official email': 'email',
      'official_email': 'email',
      'mail': 'email',
      'mailid': 'email',

      // Role variations
      'role': 'role',
      'designation': 'role',
      'position': 'role',

      // Institute Code variations
      'institutecode': 'instituteCode',
      'institute code': 'instituteCode',
      'institute_code': 'instituteCode',
      'institute': 'instituteCode',
      'inst code': 'instituteCode',
      'inst_code': 'instituteCode',

      // Branch Code variations
      'branchcode': 'branchCode',
      'branch code': 'branchCode',
      'branch_code': 'branchCode',
      'branch': 'branchCode',
      'department': 'branchCode',
      'dept': 'branchCode',

      // Joining Date variations
      'joiningdate': 'joiningDate',
      'joining date': 'joiningDate',
      'joining_date': 'joiningDate',
      'doj': 'joiningDate',
      'date of joining': 'joiningDate',
      'dateofjoining': 'joiningDate',

      // Date of Birth variations
      'dateofbirth': 'dateOfBirth',
      'date of birth': 'dateOfBirth',
      'date_of_birth': 'dateOfBirth',
      'dob': 'dateOfBirth',
      'birthdate': 'dateOfBirth',
      'birth date': 'dateOfBirth',

    };

    return headerMappings[cleaned] || header.trim();
  };

  // Check if a row looks like a header row
  const isHeaderRow = (cells) => {
    const normalizedCells = cells.map(c => normalizeHeader(c));
    // Must have at least employeeId or username to be considered a valid header
    return normalizedCells.includes('employeeId') || normalizedCells.includes('username');
  };

  const parseCSV = (text) => {
    // Split by newline and trim
    const lines = text.split(/\r?\n/);

    // Find header row (skip comments and empty lines until we find header)
    let headerIndex = -1;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;

      // Check if this line looks like the header using flexible detection
      const cells = line.split(',').map(c => c.trim());
      if (isHeaderRow(cells)) {
        headerIndex = i;
        break;
      }
    }

    if (headerIndex === -1) return [];

    // Parse headers and normalize them
    const rawHeaders = lines[headerIndex].split(',').map(h => h.replace('*', '').trim());
    const headers = rawHeaders.map(h => normalizeHeader(h));

    const data = [];

    // Parse data rows
    for (let i = headerIndex + 1; i < lines.length; i++) {
      const line = lines[i].trim();
      // Skip comments and lines that are just commas
      if (!line || line.startsWith('#') || line.replace(/,/g, '').trim() === '') continue;

      const values = line.split(',').map(v => v.trim());
      // Ensure row has at least some data
      if (values.some(v => v !== '')) {
        const row = {};
        headers.forEach((header, index) => {
          let value = values[index] || '';

          // ID transformation (if needed)
          if (header === 'employeeId') {
            value = value.toUpperCase();
          }

          // Date format correction: DD-MM-YYYY -> YYYY-MM-DD
          if ((header === 'joiningDate' || header === 'dateOfBirth') && value) {
            // Check if matches DD-MM-YYYY format
            const ddmmyyyy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/;
            const match = value.match(ddmmyyyy);
            if (match) {
              // Convert to YYYY-MM-DD
              value = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
            }
          }

          row[header] = value;
        });
        data.push(row);
      }
    }
    return data;
  };

  const parseExcel = (buffer) => {
    try {
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      if (jsonData.length < 2) return [];

      // Find header row (could be first row or could have instructions above)
      let headerRowIndex = 0;
      for (let i = 0; i < Math.min(jsonData.length, 5); i++) {
        const row = jsonData[i];
        if (row && isHeaderRow(row.map(c => String(c || '')))) {
          headerRowIndex = i;
          break;
        }
      }

      // Get raw headers and normalize them
      const rawHeaders = jsonData[headerRowIndex].map(h => String(h || '').replace('*', '').trim());
      const headers = rawHeaders.map(h => normalizeHeader(h));
      const data = [];

      for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
        const values = jsonData[i];
        if (!values || values.length < 2) continue;

        // Check if row has any non-empty values
        const hasData = values.some(v => v !== undefined && v !== null && String(v).trim() !== '');
        if (!hasData) continue;

        const row = {};
        headers.forEach((header, index) => {
          let value = values[index];

          // Handle Excel dates (they come as numbers)
          // Check both normalized header and if it includes 'date'
          const isDateField = header === 'joiningDate' || header === 'dateOfBirth' ||
            (typeof rawHeaders[index] === 'string' && rawHeaders[index].toLowerCase().includes('date'));

          if (isDateField && typeof value === 'number') {
            const date = XLSX.SSF.parse_date_code(value);
            value = `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
          }

          // Uppercase employee ID
          if (header === 'employeeId' && value) {
            value = String(value).trim().toUpperCase();
          }

          row[header] = value !== undefined ? String(value).trim() : '';
        });
        data.push(row);
      }
      return data;
    } catch (err) {
      console.error('Excel parsing error:', err);
      return [];
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;

    const fileName = file.name.toLowerCase();
    const isCSV = fileName.endsWith('.csv');
    const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');

    if (!isCSV && !isExcel) {
      setError("Please upload a CSV or Excel file (.csv, .xlsx, .xls)");
      return;
    }

    setError("");
    setBulkUploadProgress({ isValidating: true, isUploading: false, results: null });

    const reader = new FileReader();
    reader.onload = async (e) => {
      let parsedData = [];

      if (isCSV) {
        parsedData = parseCSV(e.target.result);
      } else {
        parsedData = parseExcel(new Uint8Array(e.target.result));
      }

      if (parsedData.length === 0) {
        setError("No valid data found in file. Make sure you have headers and at least one data row.");
        setBulkUploadProgress({ isValidating: false, isUploading: false, results: null });
        return;
      }

      setBulkUploadData(parsedData);

      try {
        const response = await employeeAPI.bulkValidate(parsedData);
        setBulkValidationResults(response.data);
        setBulkUploadProgress({ isValidating: false, isUploading: false, results: null });
      } catch (err) {
        setError("Failed to validate data");
        setBulkUploadProgress({ isValidating: false, isUploading: false, results: null });
        console.error(err);
      }
    };

    if (isCSV) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleBulkCreate = async () => {
    if (!bulkValidationResults || bulkValidationResults.validCount === 0) {
      setError("No valid employees to create");
      return;
    }

    const validEmployees = bulkUploadData.filter((emp, index) =>
      bulkValidationResults.results[index]?.isValid
    );

    setBulkUploadProgress({ isValidating: false, isUploading: true, results: null });

    try {
      const response = await employeeAPI.bulkCreate(validEmployees);
      setBulkUploadProgress({
        isValidating: false,
        isUploading: false,
        results: response.data.results
      });
      setSuccess("Bulk upload completed! Welcome emails have been sent to valid entries.");
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create employees");
      setBulkUploadProgress({ isValidating: false, isUploading: false, results: null });
    }
  };

  const resetBulkUpload = () => {
    setBulkUploadMode(false);
    setBulkUploadData([]);
    setBulkValidationResults(null);
    setBulkUploadProgress({ isUploading: false, isValidating: false, results: null });
    setShowAddEmployeeModal(false);
  };

  // ========== END BULK UPLOAD HANDLERS ==========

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
    <HRLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      pendingCount={pendingVerifications.length}
      user={user}
      userProfile={userProfile}
      logo="/logo.png"
      instituteName="GNI"
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      pendingList={pendingVerifications}
      onAddEmployee={() => setShowAddEmployeeChoice(true)}
    >
      <div className="dashboard-container hr-layout-mode">
        {/* Glass Top Navigation - HIDDEN when using HRLayout */}
        <nav className="glass-nav-top" style={{ display: 'none' }}>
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
            <button
              className={`nav-pill-item ${activeTab === "institutions" ? "active" : ""}`}
              onClick={() => setActiveTab("institutions")}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21h18M5 21V7l8-4 8 4v14M8 21v-4h8v4" /></svg>
              Institutions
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
                    src={`${BASE_URL}${userProfile.personalInfo.profilePicture}`}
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
              {/* Premium Hero Section */}
              <div className="dashboard-hero">
                <div className="hero-gradient-bg"></div>
                <div className="hero-content-wrapper">
                  {/* Left: Profile & Greeting */}
                  <div className="hero-profile-section">
                    <div className="hero-avatar">
                      {userProfile?.personalInfo?.profilePicture ? (
                        <img
                          src={(() => {
                            const pic = userProfile.personalInfo.profilePicture;
                            if (pic.startsWith('http')) return pic;
                            const baseUrl = BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL;
                            const path = pic.startsWith('/') ? pic : `/${pic}`;
                            return `${baseUrl}${path}`;
                          })()}
                          alt="Profile"
                          onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                        />
                      ) : (
                        <div className="hero-avatar-fallback">
                          {user?.username?.charAt(0)?.toUpperCase() || 'H'}
                        </div>
                      )}
                    </div>
                    <div className="hero-greeting">
                      <span className="hero-date">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                      <h1 className="hero-title">
                        Welcome back, <span className="hero-highlight">{formatDisplayName(userProfile, user?.username || 'Admin')}</span>! 👋
                      </h1>
                      <p className="hero-subtitle">Here's what's happening with your team today.</p>
                    </div>
                  </div>

                  {/* Right: Quick Stats */}
                  <div className="hero-stats">
                    <div className="hero-stat-item">
                      <div className="hero-stat-value">{employees.length}</div>
                      <div className="hero-stat-label">Total Employees</div>
                    </div>
                    <div className="hero-stat-divider"></div>
                    <div className="hero-stat-item">
                      <div className="hero-stat-value hero-stat-warning">{pendingVerifications.length}</div>
                      <div className="hero-stat-label">Pending</div>
                    </div>
                    <div className="hero-stat-divider"></div>
                    <div className="hero-stat-item">
                      <div className="hero-stat-value hero-stat-success">{employees.filter(e => e.profile?.verificationStatus?.status === "verified").length}</div>
                      <div className="hero-stat-label">Verified</div>
                    </div>
                  </div>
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
                  <button className="quick-action-card" onClick={() => setShowAddEmployeeModal(true)}>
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

              {/* Analytics Charts Section */}
              <div className="analytics-section" style={{ marginTop: '2rem' }}>
                <h3 className="section-title">Analytics Overview</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>

                  {/* Pie Chart - Employee Status */}
                  <div className="hr-card card-hover" style={{ animation: 'fadeIn 0.5s ease 0.2s backwards' }}>
                    <div className="hr-card-header">
                      <h4 className="hr-card-title">Employee Status</h4>
                    </div>
                    <div className="hr-card-body" style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                      {/* SVG Pie Chart */}
                      <svg width="120" height="120" viewBox="0 0 42 42">
                        <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#e2e8f0" strokeWidth="4" />
                        {/* Verified - Blue */}
                        <circle
                          cx="21" cy="21" r="15.915" fill="transparent"
                          stroke="#3b82f6" strokeWidth="4"
                          strokeDasharray={`${(employees.filter(e => e.profile?.verificationStatus?.status === "verified").length / Math.max(employees.length, 1)) * 100} 100`}
                          strokeDashoffset="25"
                          style={{ transition: 'stroke-dasharray 0.5s ease' }}
                        />
                        {/* Pending - Amber */}
                        <circle
                          cx="21" cy="21" r="15.915" fill="transparent"
                          stroke="#f59e0b" strokeWidth="4"
                          strokeDasharray={`${(pendingVerifications.length / Math.max(employees.length, 1)) * 100} 100`}
                          strokeDashoffset={`${25 - (employees.filter(e => e.profile?.verificationStatus?.status === "verified").length / Math.max(employees.length, 1)) * 100}`}
                          style={{ transition: 'stroke-dasharray 0.5s ease' }}
                        />
                      </svg>
                      {/* Legend */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: 12, height: 12, borderRadius: 3, background: '#3b82f6' }}></div>
                          <span style={{ fontSize: '0.875rem', color: 'var(--neutral-600)' }}>Verified ({employees.filter(e => e.profile?.verificationStatus?.status === "verified").length})</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: 12, height: 12, borderRadius: 3, background: '#f59e0b' }}></div>
                          <span style={{ fontSize: '0.875rem', color: 'var(--neutral-600)' }}>Pending ({pendingVerifications.length})</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: 12, height: 12, borderRadius: 3, background: '#e2e8f0' }}></div>
                          <span style={{ fontSize: '0.875rem', color: 'var(--neutral-600)' }}>Other ({employees.length - employees.filter(e => e.profile?.verificationStatus?.status === "verified").length - pendingVerifications.length})</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bar Chart - Employees by Role */}
                  <div className="hr-card card-hover" style={{ animation: 'fadeIn 0.5s ease 0.3s backwards' }}>
                    <div className="hr-card-header">
                      <h4 className="hr-card-title">Employees by Role</h4>
                    </div>
                    <div className="hr-card-body">
                      {(() => {
                        const roleCounts = employees.reduce((acc, emp) => {
                          const role = emp.role || 'Unknown';
                          acc[role] = (acc[role] || 0) + 1;
                          return acc;
                        }, {});
                        const maxCount = Math.max(...Object.values(roleCounts), 1);
                        const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {Object.entries(roleCounts).slice(0, 5).map(([role, count], idx) => (
                              <div key={role} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <span style={{ width: '80px', fontSize: '0.75rem', color: 'var(--neutral-500)', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{role}</span>
                                <div style={{ flex: 1, height: '20px', background: 'var(--neutral-100)', borderRadius: '4px', overflow: 'hidden' }}>
                                  <div
                                    style={{
                                      width: `${(count / maxCount) * 100}%`,
                                      height: '100%',
                                      background: colors[idx % colors.length],
                                      borderRadius: '4px',
                                      transition: 'width 0.5s ease',
                                      animation: `fadeIn 0.5s ease ${0.1 * idx}s backwards`
                                    }}
                                  ></div>
                                </div>
                                <span style={{ width: '30px', fontSize: '0.875rem', fontWeight: 600, color: 'var(--neutral-700)' }}>{count}</span>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}


          {/* Appraisal Management Dashboard */}
          {activeTab === "appraisals" && (
            <HRAppraisalDashboard 
              employees={employees}
              onToggleAppraisal={handleToggleAppraisal}
              branches={branches}
            />
          )}

          {/* Institution Management Tab */}
          {activeTab === "institutions" && (
            <InstitutionManagement />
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
                        Official Email *
                      </label>
                      <input
                        className="glass-input"
                        type="email"
                        value={createForm.email}
                        onChange={(e) =>
                          setCreateForm({
                            ...createForm,
                            email: e.target.value,
                          })
                        }
                        placeholder="e.g., john.doe@gni.edu.in"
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

                      {/* Reporting To Field */}
                    <div className="form-group full-width">
                      <label style={{ display: "block", marginBottom: "8px", fontSize: "0.9rem", fontWeight: 500 }}>
                        Reporting To (Manager)
                      </label>
                      <select
                        className="glass-input"
                        value={createForm.reportingTo}
                        onChange={(e) => setCreateForm({ ...createForm, reportingTo: e.target.value })}
                        disabled={createForm.role !== 'Employee' && createForm.role !== 'HOD'}
                      >
                        <option value="">-- Select Reporting Manager --</option>
                        {managers
                          .filter(m => {
                            if (createForm.institute) {
                              // If institute is selected (Code "GNI"), we filter by it.
                              // m.institute is likely an ObjectId or populated object.
                              // Let's rely on backend returning populated institute or handle it safely.
                              // Our getManagers returns institute as ObjectId. 
                              // BUT createForm.institute is "GNI" (Code) not ID.
                              // We need to match Code -> ID.
                              const inst = institutes.find(i => i.code === createForm.institute);
                              return !inst || (m.institute === inst._id || m.institute?._id === inst._id || m.institute === inst.code);
                            }
                            return true;
                          })
                          .map(m => (
                            <option key={m._id} value={m.employeeId}>
                              {m.name} ({m.employeeId}) - {m.role}
                            </option>
                          ))}
                      </select>
                    </div>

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
                {/* Header with Search and Filters */}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1rem",
                    marginBottom: "1.5rem",
                    padding: "0 0.5rem",
                  }}
                >
                  <h2 style={{ margin: 0 }}>All Employees</h2>

                  {/* Search and Filters Container */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
                    {/* Search Input */}
                    <input
                      type="text"
                      placeholder="Search by name, ID, role..."
                      className="glass-input"
                      style={{ width: "220px" }}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />

                    {/* Role Filter */}
                    <select
                      className="glass-input"
                      style={{ width: "140px", cursor: "pointer" }}
                      value={filterRole}
                      onChange={(e) => setFilterRole(e.target.value)}
                    >
                      <option value="All">All Roles</option>
                      {roles.map((role) => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>

                    {/* Branch/Department Filter */}
                    <select
                      className="glass-input"
                      style={{ width: "160px", cursor: "pointer" }}
                      value={filterBranch}
                      onChange={(e) => setFilterBranch(e.target.value)}
                    >
                      <option value="All">All Departments</option>
                      {[...new Set(employees.map((emp) => emp.branch?.name).filter(Boolean))].sort().map((branchName) => (
                        <option key={branchName} value={branchName}>{branchName}</option>
                      ))}
                    </select>

                    {/* Status Filter */}
                    <select
                      className="glass-input"
                      style={{ width: "150px", cursor: "pointer" }}
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="All">All Statuses</option>
                      <option value="pending_details">Pending Details</option>
                      <option value="submitted">Submitted</option>
                      <option value="verified">Verified</option>
                      <option value="needs_revision">Needs Revision</option>
                    </select>

                    {/* Clear Filters Button */}
                    {(searchQuery || filterRole !== "All" || filterBranch !== "All" || filterStatus !== "All") && (
                      <button
                        onClick={() => {
                          setSearchQuery("");
                          setFilterRole("All");
                          setFilterBranch("All");
                          setFilterStatus("All");
                        }}
                        style={{
                          padding: "8px 12px",
                          borderRadius: "8px",
                          border: "1px solid var(--neutral-300)",
                          background: "transparent",
                          color: "var(--neutral-600)",
                          cursor: "pointer",
                          fontSize: "0.85rem",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px"
                        }}
                        title="Clear all filters"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <table className="glass-table">
                  <thead>
                    <tr>
                      <th>Employee ID</th>
                      <th>Role</th>
                      <th>Branch</th>
                      <th>Institute</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees
                      .filter((emp) => {
                        // Search filter
                        const query = searchQuery.toLowerCase();
                        const matchesSearch = !searchQuery || (
                          emp.username?.toLowerCase().includes(query) ||
                          emp.role?.toLowerCase().includes(query) ||
                          emp.branch?.name?.toLowerCase().includes(query) ||
                          emp.institute?.name?.toLowerCase().includes(query) ||
                          emp.profile?.basicInfo?.empId?.toLowerCase().includes(query)
                        );

                        // Role filter
                        const matchesRole = filterRole === "All" || emp.role === filterRole;

                        // Branch filter
                        const matchesBranch = filterBranch === "All" || emp.branch?.name === filterBranch;

                        // Status filter
                        const empStatus = emp.profile?.verificationStatus?.status || "pending_details";
                        const matchesStatus = filterStatus === "All" || empStatus === filterStatus;

                        return matchesSearch && matchesRole && matchesBranch && matchesStatus;
                      })
                      .map((emp) => (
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
                                {(emp.profile?.basicInfo?.empId || emp.username || '?').charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div style={{ fontWeight: 500 }}>{emp.profile?.basicInfo?.empId || '-'}</div>
                                <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{emp.username}</div>
                              </div>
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
                                  {/* Request Update button - Only for verified profiles */}
                                  {emp.profile?.verificationStatus?.status === 'verified' && (
                                    <button
                                      className="action-menu-item action-menu-warning"
                                      onClick={() => {
                                        handleUnlockProfile(emp._id);
                                        setOpenActionMenu(null);
                                      }}
                                    >
                                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" /></svg>
                                      Request Update
                                    </button>
                                  )}
                                  {emp.isActive ? (
                                    <>
                                      <button
                                        className="action-menu-item action-menu-danger"
                                        onClick={() => {
                                          handleDeactivateEmployee(emp._id);
                                          setOpenActionMenu(null);
                                        }}
                                      >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                                        Deactivate
                                      </button>
                                      <button
                                        className="action-menu-item action-menu-danger"
                                        onClick={() => {
                                          handleDeleteEmployee(emp._id);
                                          setOpenActionMenu(null);
                                        }}
                                      >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                                        Delete Forever
                                      </button>
                                    </>
                                  ) : (
                                    <>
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
                                      <button
                                        className="action-menu-item action-menu-danger"
                                        onClick={() => {
                                          handleDeleteEmployee(emp._id);
                                          setOpenActionMenu(null);
                                        }}
                                      >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2-2v2" /></svg>
                                        Delete Forever
                                      </button>
                                    </>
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

          {/* Employee Detail View - Bio-Data Format */}
          {activeTab === "detail" && employeeDetail && (() => {
            const p = employeeDetail.profile || {};
            const basic = p.basicInfo || {};
            const family = p.familyInfo || {};
            const identity = p.identityInfo || {};
            const contact = p.contactInfo || {};
            const address = p.addressInfo || {};
            const professional = p.professionalInfo || {};
            const experience = p.professionalExperience || [];
            const eduSSC = p.educationMatriculation || {};
            const eduInter = p.educationIntermediate || {};
            const eduUG = p.educationUG || [];
            const eduPG = p.educationPG || [];
            const eduPhD = p.educationPhD || [];
            const journals = p.journalArticles || [];
            const bank = p.bankInfo || {};
            const statutory = p.statutoryInfo || {};

            // Additional sections for comprehensive Bio-Data
            const certifications = p.certifications || {};
            const journalArticles = p.journalArticles || [];
            const patents = p.patents || [];
            const books = p.books || [];
            const grants = p.grants || [];
            const consultancy = p.consultancy || [];
            const moocs = p.moocs || [];
            const participations = p.participations || [];

            // User data (branch, role) from User model - set by HR during creation
            const userBranch = employeeDetail.branch?.name || '';
            const userRole = employeeDetail.role || '';
            const userInstitute = employeeDetail.institute?.name || '';

            const fullName = () => {
              const n = `${basic.salutation || ''} ${basic.name || ''} ${basic.surname || ''}`.trim();
              return n || p.personalInfo?.fullName || employeeDetail.username || '';
            };
            const photo = basic.profilePicture || p.personalInfo?.profilePicture;

            return (
              <div className="detail-section fade-enter-active">
                <div className="resume-actions-bar">
                  <button className="resume-back-btn" onClick={() => { setActiveTab("list"); setSelectedEmployee(null); }}>← Back to Employee List</button>
                  {p.verificationStatus?.status === "verified" && (
                    <button className="resume-print-btn" style={{ background: 'linear-gradient(135deg, #3498db, #2980b9)' }} onClick={() => {
                      const element = document.getElementById('resume-printable');
                      element.classList.add('generating-pdf');

                      const options = {
                        margin: [12, 10, 10, 10],
                        image: { type: 'jpeg', quality: 0.98 },
                        html2canvas: { scale: 2, useCORS: true, logging: false, letterRendering: true },
                        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                        pagebreak: { mode: ['avoid-all', 'css', 'legacy'], avoid: '.biodata-card, .biodata-field, .biodata-section-header, .biodata-footer-block' }
                      };

                      html2pdf().set(options).from(element).toPdf().get('pdf').then((pdf) => {
                        const totalPages = pdf.internal.getNumberOfPages();
                        const pageWidth = pdf.internal.pageSize.getWidth();
                        const pageHeight = pdf.internal.pageSize.getHeight();
                        for (let i = 1; i <= totalPages; i++) {
                          pdf.setPage(i);
                          pdf.setDrawColor(0, 0, 0);
                          pdf.setLineWidth(0.8);
                          pdf.rect(12, 12, pageWidth - 24, pageHeight - 24);
                        }
                        // Show PDF in same window modal
                        const pdfBlob = pdf.output('blob');
                        const blobUrl = URL.createObjectURL(pdfBlob);
                        setPdfPreviewUrl(blobUrl);
                        element.classList.remove('generating-pdf');
                      }).catch(() => {
                        element.classList.remove('generating-pdf');
                      });
                    }}>👁️ Preview PDF</button>
                  )}
                </div>

                <div className="biodata-document" id="resume-printable">
                  {/* Header with Logo and Institution */}
                  <div className="biodata-header">
                    <img src="/logo.png" alt="GNI Logo" className="biodata-logo" />
                    <div className="biodata-inst-box">
                      <div className="biodata-inst-name">GURU NANAK INSTITUTIONS</div>
                      <div className="biodata-inst-affiliation">(Approved by AICTE & Affiliated to JNTUH)</div>
                    </div>
                  </div>

                  {/* Title Row */}
                  <div style={{ textAlign: 'center', marginBottom: '8px', padding: '0 12px' }}>
                    <h2 className="biodata-title" style={{ margin: '0 0 4px 0' }}>EMPLOYEE PROFILE</h2>
                    <div className="biodata-dept">Department: {professional.departmentName || '_______________'}</div>
                  </div>

                  {/* Personal Details with Photo - Side by Side */}
                  {/* Personal Details with Photo - Side by Side */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">PERSONAL DETAILS</div>
                    <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-start' }}>
                      {/* Personal Details Fields - Left Side */}
                      <div className="biodata-fields" style={{ flex: 1 }}>
                        <div className="biodata-field"><span className="biodata-label">Employee ID</span><span className="biodata-value" style={{ fontWeight: 'bold' }}>{p.basicInfo?.empId || '—'}</span></div>
                        <div className="biodata-field"><span className="biodata-label">Full Name</span><span className="biodata-value">{p.basicInfo?.name} {p.basicInfo?.surname}</span></div>
                        <div className="biodata-field"><span className="biodata-label">Gender</span><span className="biodata-value">{p.basicInfo?.gender || '—'}</span></div>
                        <div className="biodata-field"><span className="biodata-label">Date of Birth</span><span className="biodata-value">{formatDateOnly(p.basicInfo?.dateOfBirth)}</span></div>
                        <div className="biodata-field"><span className="biodata-label">Marital Status</span><span className="biodata-value">{p.familyInfo?.maritalStatus || '—'}</span></div>
                        <div className="biodata-field"><span className="biodata-label">Father's Name</span><span className="biodata-value">{p.familyInfo?.fatherName || '—'}</span></div>
                        <div className="biodata-field"><span className="biodata-label">Mother's Name</span><span className="biodata-value">{p.familyInfo?.motherName || '—'}</span></div>
                        {p.familyInfo?.spouseName && <div className="biodata-field"><span className="biodata-label">Spouse Name</span><span className="biodata-value">{p.familyInfo.spouseName}</span></div>}
                        <div className="biodata-field"><span className="biodata-label">Caste</span><span className="biodata-value">{p.identityInfo?.caste || '—'}</span></div>
                        <div className="biodata-field"><span className="biodata-label">Blood Group</span><span className="biodata-value">{p.identityInfo?.bloodGroup || '—'}</span></div>
                        <div className="biodata-field"><span className="biodata-label">Religion</span><span className="biodata-value">{p.identityInfo?.religion || '—'}</span></div>
                        <div className="biodata-field"><span className="biodata-label">Nationality</span><span className="biodata-value">{p.identityInfo?.nationality || '—'}</span></div>

                        <div className="biodata-field">
                          <span className="biodata-label">Aadhar Number</span>
                          <span className="biodata-value">
                            {p.identityInfo?.aadhar || '—'}
                            {p.documents?.aadhar?.url && <a href={p.documents.aadhar.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', marginLeft: '5px' }}>👁️</a>}
                          </span>
                        </div>
                        <div className="biodata-field">
                          <span className="biodata-label">PAN Number</span>
                          <span className="biodata-value">
                            {p.identityInfo?.pan || '—'}
                            {p.documents?.pan?.url && <a href={p.documents.pan.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', marginLeft: '5px' }}>👁️</a>}
                          </span>
                        </div>
                        {p.documents?.passport?.url && (
                          <div className="biodata-field">
                            <span className="biodata-label">Passport</span>
                            <span className="biodata-value">
                              {p.identityInfo?.passport || 'Provided'}
                              <a href={p.documents.passport.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', marginLeft: '5px' }}>👁️</a>
                            </span>
                          </div>
                        )}

                        <div className="biodata-field"><span className="biodata-label">Total Experience</span><span className="biodata-value">{professional.yearsOfExperience ? `${professional.yearsOfExperience} Years` : '—'}</span></div>
                      </div>

                      {/* Photo - Right Side */}
                      <div className="biodata-photo-box" style={{ flexShrink: 0 }}>{photo ? <img src={photo} alt="Photo" /> : <span>Passport<br />Photo</span>}</div>
                    </div>
                  </div>

                  {/* Contact Details */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">CONTACT DETAILS</div>
                    <div className="biodata-fields">
                      <div className="biodata-field"><span className="biodata-label">Mobile</span><span className="biodata-value">{p.contactInfo?.mobile || '—'}</span></div>
                      <div className="biodata-field"><span className="biodata-label">Email</span><span className="biodata-value">{p.contactInfo?.personalEmail || '—'}</span></div>
                      <div className="biodata-field"><span className="biodata-label">Address</span><span className="biodata-value" style={{ gridColumn: 'span 3' }}>{p.addressInfo?.presentAddress || '—'}</span></div>
                    </div>
                  </div>

                  {/* Educational Qualifications - Table Layout */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">EDUCATIONAL QUALIFICATIONS</div>
                    <table className="biodata-table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px' }}>S.No</th>
                          <th style={{ width: '20%' }}>Qualification</th>
                          <th style={{ width: '30%' }}>Institution / University</th>
                          <th style={{ width: '15%' }}>Year</th>
                          <th style={{ width: '15%' }}>% / CGPA</th>
                          <th style={{ width: '15%', textAlign: 'center' }}>Doc</th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* SSC */}
                        <tr>
                          <td>1</td>
                          <td>SSC / Metric</td>
                          <td>{p.educationMatriculation?.schoolName}</td>
                          <td style={{ textAlign: 'center' }}>{p.educationMatriculation?.yearOfPassing}</td>
                          <td style={{ textAlign: 'center' }}>{p.educationMatriculation?.obtainedPercentage ? `${p.educationMatriculation.obtainedPercentage}%` : (p.educationMatriculation?.obtainedCgpa || '—')}</td>
                          <td style={{ textAlign: 'center' }}>
                            {p.certificates?.matriculation?.url ? <a href={p.certificates.matriculation.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }}>👁️</a> : '—'}
                          </td>
                        </tr>
                        {/* Inter */}
                        <tr>
                          <td>2</td>
                          <td>Intermediate</td>
                          <td>{p.educationIntermediate?.collegeName}</td>
                          <td style={{ textAlign: 'center' }}>{p.educationIntermediate?.yearOfPassing}</td>
                          <td style={{ textAlign: 'center' }}>{p.educationIntermediate?.obtainedPercentage ? `${p.educationIntermediate.obtainedPercentage}%` : (p.educationIntermediate?.obtainedCgpa || '—')}</td>
                          <td style={{ textAlign: 'center' }}>
                            {p.certificates?.intermediate?.url ? <a href={p.certificates.intermediate.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }}>👁️</a> : '—'}
                          </td>
                        </tr>
                        {/* UG */}
                        {eduUG.length > 0 && eduUG.map((edu, i) => (
                          <tr key={`ug-${i}`}>
                            <td>{3 + i}</td>
                            <td>{edu.degree} - {edu.specialization}</td>
                            <td>{edu.collegeName}<br />{edu.university}</td>
                            <td style={{ textAlign: 'center' }}>{edu.yearOfPassing}</td>
                            <td style={{ textAlign: 'center' }}>{edu.obtainedPercentage ? `${edu.obtainedPercentage}%` : (edu.obtainedCgpa || '—')}</td>
                            <td style={{ textAlign: 'center' }}>
                              {edu.degreeCertificate && <a href={edu.degreeCertificate} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt', marginRight: '5px' }} title="Degree">🎓</a>}
                              {edu.consolidatedMarks && <a href={edu.consolidatedMarks} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }} title="Marks">📄</a>}
                              {!edu.degreeCertificate && !edu.consolidatedMarks && '—'}
                            </td>
                          </tr>
                        ))}
                        {/* PG */}
                        {eduPG.length > 0 && eduPG.map((edu, i) => (
                          <tr key={`pg-${i}`}>
                            <td>{3 + eduUG.length + i}</td>
                            <td>{edu.degree} - {edu.specialization}</td>
                            <td>{edu.collegeName}<br />{edu.university}</td>
                            <td style={{ textAlign: 'center' }}>{edu.yearOfPassing}</td>
                            <td style={{ textAlign: 'center' }}>{edu.obtainedPercentage ? `${edu.obtainedPercentage}%` : (edu.obtainedCgpa || '—')}</td>
                            <td style={{ textAlign: 'center' }}>
                              {edu.degreeCertificate && <a href={edu.degreeCertificate} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt', marginRight: '5px' }} title="Degree">🎓</a>}
                              {edu.consolidatedMarks && <a href={edu.consolidatedMarks} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }} title="Marks">📄</a>}
                              {!edu.degreeCertificate && !edu.consolidatedMarks && '—'}
                            </td>
                          </tr>
                        ))}
                        {/* PhD */}
                        {eduPhD.length > 0 && eduPhD.map((edu, i) => (
                          <tr key={`phd-${i}`}>
                            <td>{3 + eduUG.length + eduPG.length + i}</td>
                            <td>PhD - {edu.topic}</td>
                            <td>{edu.university}</td>
                            <td style={{ textAlign: 'center' }}>{edu.yearOfCompletion}</td>
                            <td style={{ textAlign: 'center' }}>—</td>
                            <td style={{ textAlign: 'center' }}>
                              {edu.phdCertificate && <a href={edu.phdCertificate} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt', marginRight: '5px' }} title="Certificate">🎓</a>}
                              {edu.thesis && <a href={edu.thesis} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }} title="Thesis">📚</a>}
                              {!edu.phdCertificate && !edu.thesis && '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Professional Experience - Table Layout */}
                  {experience.filter(e => e.organizationName).length > 0 && (
                    <div className="biodata-section">
                      <div className="biodata-section-header">PROFESSIONAL EXPERIENCE</div>
                      <table className="biodata-table">
                        <thead>
                          <tr>
                            <th style={{ width: '40px' }}>S.No</th>
                            <th style={{ width: '25%' }}>Organization</th>
                            <th style={{ width: '20%' }}>Designation</th>
                            <th style={{ width: '15%' }}>From</th>
                            <th style={{ width: '15%' }}>To</th>
                            <th style={{ width: '10%' }}>Type</th>
                            <th style={{ width: '10%', textAlign: 'center' }}>Doc</th>
                          </tr>
                        </thead>
                        <tbody>
                          {experience.filter(e => e.organizationName).map((exp, i) => (
                            <tr key={i}>
                              <td>{i + 1}</td>
                              <td>{exp.organizationName}</td>
                              <td>{exp.designation}</td>
                              <td style={{ textAlign: 'center' }}>{formatDateOnly(exp.fromDate)}</td>
                              <td style={{ textAlign: 'center' }}>{formatDateOnly(exp.toDate)}</td>
                              <td style={{ textAlign: 'center' }}>{exp.experienceType || '—'}</td>
                              <td style={{ textAlign: 'center' }}>
                                {exp.experienceCertificate ? (
                                  <a href={exp.experienceCertificate} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }}>👁️</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Publications - Table Layout */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">RESEARCH PUBLICATIONS</div>
                    <table className="biodata-table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px' }}>S.No</th>
                          <th style={{ width: '35%' }}>Journal Name</th>
                          <th style={{ width: '15%' }}>Year</th>
                          <th style={{ width: '25%' }}>Indexing</th>
                          <th style={{ width: '15%' }}>Author Position</th>
                          <th style={{ width: '10%', textAlign: 'center' }}>Doc</th>
                        </tr>
                      </thead>
                      <tbody>
                        {journals.filter(j => j.journalName).length > 0 ? (
                          journals.filter(j => j.journalName).map((pub, i) => (
                            <tr key={i}>
                              <td>{i + 1}</td>
                              <td>{pub.journalName} {renderVerificationBadge(pub.verificationStatus)}</td>
                              <td style={{ textAlign: 'center' }}>{pub.publicationYear}</td>
                              <td>{pub.indexing || '—'}</td>
                              <td style={{ textAlign: 'center' }}>{pub.authorPosition || '—'}</td>
                              <td style={{ textAlign: 'center' }}>
                                {pub.proofOfPublication ? (
                                  <a href={pub.proofOfPublication} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }}>👁️</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan="6" style={{ textAlign: 'center' }}>NIL</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Professional Info - Show if any professional data exists */}
                  {(professional.doj || professional.designation || userBranch || userRole) && (
                    <div className="biodata-section">
                      <div className="biodata-section-header">PROFESSIONAL INFORMATION</div>
                      <div className="biodata-fields">
                        {professional.designation && <div className="biodata-field"><span className="biodata-label">Designation</span><span className="biodata-value">{professional.designation}</span></div>}
                        {professional.workingDesignation && <div className="biodata-field"><span className="biodata-label">Working Designation</span><span className="biodata-value">{professional.workingDesignation}</span></div>}
                        {userRole && <div className="biodata-field"><span className="biodata-label">Role</span><span className="biodata-value">{userRole}</span></div>}
                        {professional.doj && <div className="biodata-field"><span className="biodata-label">Date of Joining</span><span className="biodata-value">{formatDateOnly(professional.doj)}</span></div>}
                        {professional.physicalDoj && <div className="biodata-field"><span className="biodata-label">Physical DOJ</span><span className="biodata-value">{formatDateOnly(professional.physicalDoj)}</span></div>}
                        {userBranch && <div className="biodata-field"><span className="biodata-label">Branch / Department</span><span className="biodata-value">{userBranch}</span></div>}
                        {professional.workingDepartment && <div className="biodata-field"><span className="biodata-label">Working Department</span><span className="biodata-value">{professional.workingDepartment}</span></div>}
                        {professional.reportingToName && <div className="biodata-field"><span className="biodata-label">Reporting To</span><span className="biodata-value">{professional.reportingToName} ({professional.reportingToPosition || ''})</span></div>}
                        {professional.employeeCategory && <div className="biodata-field"><span className="biodata-label">Employee Category</span><span className="biodata-value">{professional.employeeCategory}</span></div>}
                        {professional.yearsOfExperience > 0 && <div className="biodata-field"><span className="biodata-label">Years of Experience</span><span className="biodata-value">{professional.yearsOfExperience} years</span></div>}
                        {userInstitute && <div className="biodata-field"><span className="biodata-label">Institute</span><span className="biodata-value">{userInstitute}</span></div>}
                      </div>
                    </div>
                  )}

                  {/* Certifications - Only if any certification exists */}
                  {(certifications.netSetSlet || certifications.gate || (certifications.otherCertifications && certifications.otherCertifications.length > 0)) && (
                    <div className="biodata-section">
                      <div className="biodata-section-header">CERTIFICATIONS</div>
                      <div className="biodata-fields">
                        {certifications.netSetSlet && <div className="biodata-field"><span className="biodata-label">NET/SET/SLET</span><span className="biodata-value">{certifications.netSetSlet} ({certifications.netSetSletYear || '—'})</span></div>}
                        {certifications.gate && <div className="biodata-field"><span className="biodata-label">GATE</span><span className="biodata-value">{certifications.gate} ({certifications.gateYear || '—'})</span></div>}
                        {certifications.highestQualification && <div className="biodata-field"><span className="biodata-label">Highest Qualification</span><span className="biodata-value">{certifications.highestQualification}</span></div>}
                      </div>
                      {certifications.otherCertifications && certifications.otherCertifications.filter(c => c.certificationName).length > 0 && (
                        <div className="biodata-cards">
                          {certifications.otherCertifications.filter(c => c.certificationName).map((cert, i) => (
                            <div className="biodata-card" key={i}>
                              <div className="biodata-card-num">{i + 1}</div>
                              <div className="biodata-card-content">
                                <div className="biodata-card-title">{cert.certificationName}</div>
                                <div className="biodata-card-detail">{cert.issuingOrganization || '—'}</div>
                                <div className="biodata-card-meta"><span>{cert.year || '—'}</span></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Patents - Table Layout */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">PATENTS</div>
                    <table className="biodata-table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px' }}>S.No</th>
                          <th style={{ width: '30%' }}>Patent Title</th>
                          <th style={{ width: '25%' }}>Type / Status</th>
                          <th style={{ width: '15%' }}>Filing Date</th>
                          <th style={{ width: '15%' }}>Application No</th>
                          <th style={{ width: '10%', textAlign: 'center' }}>Doc</th>
                        </tr>
                      </thead>
                      <tbody>
                        {patents.filter(p => p.patentTitle).length > 0 ? (
                          patents.filter(p => p.patentTitle).map((patent, i) => (
                            <tr key={i}>
                              <td>{i + 1}</td>
                              <td>{patent.patentTitle} {renderVerificationBadge(patent.verificationStatus)}</td>
                              <td>{patent.patentType || ''} - {patent.patentStatus || '—'}</td>
                              <td style={{ textAlign: 'center' }}>{patent.filingDate ? formatDateOnly(patent.filingDate) : '—'}</td>
                              <td style={{ textAlign: 'center' }}>{patent.applicationNo || '—'}</td>
                              <td style={{ textAlign: 'center' }}>
                                {patent.proofDocument ? (
                                  <a href={patent.proofDocument} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }}>👁️</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan="6" style={{ textAlign: 'center' }}>NIL</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Books Published - Table Layout */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">BOOKS PUBLISHED</div>
                    <table className="biodata-table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px' }}>S.No</th>
                          <th style={{ width: '30%' }}>Book Title</th>
                          <th style={{ width: '30%' }}>Publisher & ISBN</th>
                          <th style={{ width: '10%' }}>Year</th>
                          <th style={{ width: '15%' }}>Role</th>
                          <th style={{ width: '10%', textAlign: 'center' }}>Doc</th>
                        </tr>
                      </thead>
                      <tbody>
                        {books.filter(b => b.bookTitle).length > 0 ? (
                          books.filter(b => b.bookTitle).map((book, i) => (
                            <tr key={i}>
                              <td>{i + 1}</td>
                              <td>{book.bookTitle} {renderVerificationBadge(book.verificationStatus)}</td>
                              <td>{book.publisher || '—'}<br />ISBN: {book.isbn || '—'}</td>
                              <td style={{ textAlign: 'center' }}>{book.publicationYear || '—'}</td>
                              <td style={{ textAlign: 'center' }}>{book.authorRole || '—'}</td>
                              <td style={{ textAlign: 'center' }}>
                                {book.proofDocument ? (
                                  <a href={book.proofDocument} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }}>👁️</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan="6" style={{ textAlign: 'center' }}>NIL</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Grants - Table Layout */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">GRANTS & FUNDED PROJECTS</div>
                    <table className="biodata-table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px' }}>S.No</th>
                          <th style={{ width: '25%' }}>Project Title</th>
                          <th style={{ width: '25%' }}>Funding Agency & Amount</th>
                          <th style={{ width: '15%' }}>Type</th>
                          <th style={{ width: '15%' }}>Status</th>
                          <th style={{ width: '10%', textAlign: 'center' }}>Doc</th>
                        </tr>
                      </thead>
                      <tbody>
                        {grants.filter(g => g.projectTitle).length > 0 ? (
                          grants.filter(g => g.projectTitle).map((grant, i) => (
                            <tr key={i}>
                              <td>{i + 1}</td>
                              <td>{grant.projectTitle} {renderVerificationBadge(grant.verificationStatus)}</td>
                              <td>{grant.fundingAgency || '—'}<br />₹{grant.sanctionedAmount || '—'}</td>
                              <td>{grant.grantType || '—'}</td>
                              <td style={{ textAlign: 'center' }}>{grant.projectStatus || '—'}</td>
                              <td style={{ textAlign: 'center' }}>
                                {grant.proofDocument ? (
                                  <a href={grant.proofDocument} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }}>👁️</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan="6" style={{ textAlign: 'center' }}>NIL</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Consultancy - Table Layout */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">CONSULTANCY PROJECTS</div>
                    <table className="biodata-table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px' }}>S.No</th>
                          <th style={{ width: '30%' }}>Project Title</th>
                          <th style={{ width: '30%' }}>Client Name & Amount</th>
                          <th style={{ width: '20%' }}>Duration</th>
                          <th style={{ width: '10%', textAlign: 'center' }}>Doc</th>
                        </tr>
                      </thead>
                      <tbody>
                        {consultancy.filter(c => c.clientName).length > 0 ? (
                          consultancy.filter(c => c.clientName).map((cons, i) => (
                            <tr key={i}>
                              <td>{i + 1}</td>
                              <td>{cons.projectTitle || '—'} {renderVerificationBadge(cons.verificationStatus)}</td>
                              <td>{cons.clientName}<br />₹{cons.amount || '—'}</td>
                              <td style={{ textAlign: 'center' }}>{formatDateOnly(cons.startDate)} - {formatDateOnly(cons.endDate)}</td>
                              <td style={{ textAlign: 'center' }}>
                                {cons.proofDocument ? (
                                  <a href={cons.proofDocument} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }}>👁️</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan="5" style={{ textAlign: 'center' }}>NIL</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* MOOCs - Only if data exists */}
                  {moocs.filter(m => m.courseName).length > 0 && (
                    <div className="biodata-section">
                      <div className="biodata-section-header">MOOCs / ONLINE COURSES</div>
                      <div className="biodata-cards">
                        {moocs.filter(m => m.courseName).map((mooc, i) => (
                          <div className="biodata-card" key={i}>
                            <div className="biodata-card-num">{i + 1}</div>
                            <div className="biodata-card-content">
                              <div className="biodata-card-title">{mooc.courseName} {renderVerificationBadge(mooc.verificationStatus)}</div>
                              <div className="biodata-card-detail">{mooc.platform || '—'}</div>
                              <div className="biodata-card-meta"><span>{mooc.duration || '—'}</span><span>{mooc.completionDate ? formatDateOnly(mooc.completionDate) : '—'}</span></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Workshops/Conferences - Table Layout */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">WORKSHOPS / FDPs / CONFERENCES</div>
                    <table className="biodata-table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px' }}>S.No</th>
                          <th style={{ width: '25%' }}>Event Name</th>
                          <th style={{ width: '25%' }}>Organizer & Type</th>
                          <th style={{ width: '15%' }}>Scope</th>
                          <th style={{ width: '15%' }}>Date(s)</th>
                          <th style={{ width: '10%', textAlign: 'center' }}>Doc</th>
                        </tr>
                      </thead>
                      <tbody>
                        {participations.filter(p => p.eventName).length > 0 ? (
                          participations.filter(p => p.eventName).map((parti, i) => (
                            <tr key={i}>
                              <td>{i + 1}</td>
                              <td>{parti.eventName} {renderVerificationBadge(parti.verificationStatus)}</td>
                              <td>{parti.organizingInstitution || '—'}<br />{parti.eventType || '—'}</td>
                              <td style={{ textAlign: 'center' }}>{parti.eventScope || '—'}</td>
                              <td style={{ textAlign: 'center' }}>{formatDateOnly(parti.fromDate)} - {formatDateOnly(parti.toDate)}</td>
                              <td style={{ textAlign: 'center' }}>
                                {parti.certificate ? (
                                  <a href={parti.certificate} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', fontSize: '12pt' }}>👁️</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan="6" style={{ textAlign: 'center' }}>NIL</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Bank Details */}
                  <div className="biodata-section">
                    <div className="biodata-section-header">BANK DETAILS</div>
                    <div className="biodata-fields biodata-fields-grid">
                      <div className="biodata-field"><span className="biodata-label">Bank Name</span><span className="biodata-value">{bank.bankName || '—'}</span></div>
                      <div className="biodata-field"><span className="biodata-label">Branch</span><span className="biodata-value">{bank.branchName || '—'}</span></div>
                      <div className="biodata-field"><span className="biodata-label">Account No.</span><span className="biodata-value">{bank.accountNo || '—'}</span></div>
                      <div className="biodata-field"><span className="biodata-label">IFSC Code</span><span className="biodata-value">{bank.ifscCode || '—'}</span></div>
                      <div className="biodata-field"><span className="biodata-label">PF Number</span><span className="biodata-value">{statutory.pfNo || '—'}</span></div>
                      <div className="biodata-field"><span className="biodata-label">UAN</span><span className="biodata-value">{statutory.pfUanNo || '—'}</span></div>
                    </div>
                  </div>



                  {/* Declaration and Signature - Must stay together */}
                  <div className="biodata-footer-block">
                    <div className="biodata-declaration"><strong>Declaration:</strong> I hereby declare that the information furnished above is true and correct to the best of my knowledge and belief.</div>
                    <div className="biodata-signature"><div className="biodata-signature-block"><div className="biodata-signature-line">Date</div></div><div className="biodata-signature-block"><div className="biodata-signature-line">Signature of Employee</div></div></div>
                  </div>
                </div>

                {p.verificationStatus?.status === "submitted" && (
                  <VerificationPanel
                    onApprove={() => handleVerifyEmployee(selectedEmployee)}
                    onUnlock={() => handleUnlockProfile(selectedEmployee)}
                    onRequestChanges={() => handleSendComment(selectedEmployee)}
                    commentText={commentText}
                    onCommentChange={(e) => setCommentText(e.target.value)}
                    loading={loading}
                  />
                )}
              </div>
            );
          })()}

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
                  <label>Employee ID</label>
                  <input
                    className="glass-input"
                    type="text"
                    value={credentialsForm.employeeId}
                    onChange={(e) => setCredentialsForm({ ...credentialsForm, employeeId: e.target.value })}
                    placeholder="Enter Employee ID"
                  />
                </div>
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

        {/* PDF Preview Modal */}
        {pdfPreviewUrl && (
          <div className="pdf-preview-modal" style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.9)',
            zIndex: 10000,
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '15px 25px',
              background: 'linear-gradient(135deg, #1e3a5f, #2c3e50)',
              color: '#fff'
            }}>
              <span style={{ fontSize: '1.2rem', fontWeight: 600 }}>📄 Bio-Data Preview</span>
              <div style={{ display: 'flex', gap: '10px' }}>
                <a
                  href={pdfPreviewUrl}
                  download={`${selectedEmployee?.employeeId || 'employee'}_biodata.pdf`}
                  style={{
                    padding: '8px 20px',
                    background: 'linear-gradient(135deg, #27ae60, #2ecc71)',
                    color: '#fff',
                    borderRadius: '6px',
                    textDecoration: 'none',
                    fontWeight: 600,
                    fontSize: '0.9rem'
                  }}
                >📥 Download PDF</a>
                <button
                  onClick={() => { URL.revokeObjectURL(pdfPreviewUrl); setPdfPreviewUrl(null); }}
                  style={{
                    padding: '8px 20px',
                    background: 'linear-gradient(135deg, #e74c3c, #c0392b)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.9rem'
                  }}
                >✕ Close</button>
              </div>
            </div>
            <iframe
              src={pdfPreviewUrl}
              style={{ flex: 1, border: 'none', background: '#fff' }}
              title="PDF Preview"
            />
          </div>
        )}

        {/* Add Employee Selection Modal */}
        {showAddEmployeeModal && (
          <div className="add-employee-modal-overlay" onClick={(e) => {
            if (e.target.className === 'add-employee-modal-overlay') resetBulkUpload();
          }}>
            <div className="add-employee-modal">
              {/* Modal Header */}
              <div className="add-employee-modal-header">
                <h2>
                  {bulkUploadMode ? (
                    <>
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                      Bulk Upload Employees
                    </>
                  ) : (
                    <>
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" y1="8" x2="19" y2="14" /><line x1="22" y1="11" x2="16" y2="11" /></svg>
                      Add Employee
                    </>
                  )}
                </h2>
                <button className="modal-close-btn" onClick={resetBulkUpload}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>

              {/* Selection Cards - Show when not in bulk mode yet */}
              {!bulkUploadMode && !bulkValidationResults && (
                <div className="add-employee-options">
                  <p className="options-subtitle">Choose how you'd like to add employees</p>
                  <div className="options-grid">
                    {/* Single Employee Card */}
                    <div
                      className="option-card single-card"
                      onClick={() => {
                        setShowAddEmployeeModal(false);
                        setActiveTab('create');
                      }}
                    >
                      <div className="option-icon">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      </div>
                      <h3>Single Employee</h3>
                      <p>Add one employee at a time using the form</p>
                      <div className="option-features">
                        <span>✓ Quick setup</span>
                        <span>✓ Immediate creation</span>
                        <span>✓ Full form control</span>
                      </div>
                      <div className="option-badge">Recommended for 1-5 employees</div>
                    </div>

                    {/* Bulk Upload Card */}
                    <div
                      className="option-card bulk-card"
                      onClick={() => {
                        setShowAddEmployeeModal(false);
                        setShowBulkWizard(true);
                      }}
                    >
                      <div className="option-icon">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                      </div>
                      <h3>Bulk Upload</h3>
                      <p>Import multiple employees via CSV file</p>
                      <div className="option-features">
                        <span>✓ Import from Excel</span>
                        <span>✓ Validation preview</span>
                        <span>✓ Error handling</span>
                      </div>
                      <div className="option-badge bulk-badge">Best for 5+ employees</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Bulk Upload Interface */}
              {bulkUploadMode && !bulkValidationResults && !bulkUploadProgress.results && (
                <div className="bulk-upload-interface">
                  {/* Step 1: Get Template */}
                  <div className="bulk-step">
                    <div className="bulk-step-number">1</div>
                    <div className="bulk-step-content">
                      <h4>Get Template</h4>
                      <p>Choose your preferred format to get started</p>

                      <div style={{ display: 'flex', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
                        {/* Excel/CSV Template Button */}
                        <button
                          className="download-template-btn"
                          onClick={handleDownloadTemplate}
                          style={{ flex: 1, minWidth: '180px' }}
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                          📊 Download Excel Template
                        </button>

                        {/* Google Sheet Button */}
                        <button
                          className="download-template-btn"
                          onClick={() => window.open('https://docs.google.com/spreadsheets/d/1e1JRTXezRTsz-BWe_N1sOmb6xZH1lW5TTOwVqbE9cFY/edit?usp=sharing', '_blank')}
                          style={{
                            flex: 1,
                            minWidth: '180px',
                            background: 'linear-gradient(135deg, #34a853 0%, #4285f4 100%)',
                            border: 'none'
                          }}
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1.99 6H13V7h4.01v2zm0 4H13v-2h4.01v2zm-6 4H7v-2h4.01v2zm0-4H7v-2h4.01v2zm0-4H7V7h4.01v2zm6 8h-4.01v-2H17v2z" />
                          </svg>
                          📝 Open Google Sheet Template
                        </button>
                      </div>

                      <div className="template-hint" style={{ marginTop: '12px' }}>
                        <span className="hint-icon">💡</span>
                        <span>Google Sheet: Make a copy, fill data, then download as Excel/CSV</span>
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Fill Template */}
                  <div className="bulk-step">
                    <div className="bulk-step-number">2</div>
                    <div className="bulk-step-content">
                      <h4>Fill in Employee Data</h4>
                      <p>Complete the template with employee details</p>

                      {/* Clean instructions table */}
                      <div style={{
                        background: 'var(--neutral-50)',
                        borderRadius: '8px',
                        padding: '12px',
                        marginTop: '12px',
                        fontSize: '0.85rem'
                      }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid var(--neutral-200)' }}>
                              <th style={{ textAlign: 'left', padding: '6px', fontWeight: 600 }}>Field</th>
                              <th style={{ textAlign: 'left', padding: '6px', fontWeight: 600 }}>Required</th>
                              <th style={{ textAlign: 'left', padding: '6px', fontWeight: 600 }}>Example</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr><td style={{ padding: '4px 6px' }}>Employee ID</td><td style={{ padding: '4px 6px', color: '#ef4444' }}>✓ Yes</td><td style={{ padding: '4px 6px', color: '#6b7280' }}>EMP001</td></tr>
                            <tr><td style={{ padding: '4px 6px' }}>Name</td><td style={{ padding: '4px 6px', color: '#ef4444' }}>✓ Yes</td><td style={{ padding: '4px 6px', color: '#6b7280' }}>John Doe</td></tr>
                            <tr><td style={{ padding: '4px 6px' }}>Role</td><td style={{ padding: '4px 6px', color: '#ef4444' }}>✓ Yes</td><td style={{ padding: '4px 6px', color: '#6b7280' }}>Employee, HOD, Management</td></tr>
                            <tr><td style={{ padding: '4px 6px' }}>Institute Code</td><td style={{ padding: '4px 6px', color: '#ef4444' }}>✓ Yes</td><td style={{ padding: '4px 6px', color: '#6b7280' }}>GNITC, GNIT, GNIPS...</td></tr>
                            <tr><td style={{ padding: '4px 6px' }}>Branch Code</td><td style={{ padding: '4px 6px', color: '#22c55e' }}>Optional*</td><td style={{ padding: '4px 6px', color: '#6b7280' }}>CSE, ECE, ME...</td></tr>
                            <tr><td style={{ padding: '4px 6px' }}>Joining Date</td><td style={{ padding: '4px 6px', color: '#22c55e' }}>Optional</td><td style={{ padding: '4px 6px', color: '#6b7280' }}>2024-01-15</td></tr>
                          </tbody>
                        </table>
                        <div style={{ marginTop: '8px', fontSize: '0.8rem', color: '#6b7280' }}>
                          * Required for Employee and HOD roles
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Step 3: Upload */}
                  <div className="bulk-step">
                    <div className="bulk-step-number">3</div>
                    <div className="bulk-step-content">
                      <h4>Upload Your File</h4>
                      <p>Drag and drop your CSV file or click to browse</p>

                      <div
                        className={`bulk-dropzone ${dragActive ? 'drag-active' : ''} ${bulkUploadProgress.isValidating ? 'validating' : ''}`}
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={handleDrop}
                        onClick={() => document.getElementById('csv-file-input').click()}
                      >
                        <input
                          type="file"
                          id="csv-file-input"
                          accept=".csv,.xlsx,.xls"
                          style={{ display: 'none' }}
                          onChange={(e) => handleFileUpload(e.target.files[0])}
                        />
                        {bulkUploadProgress.isValidating ? (
                          <div className="dropzone-validating">
                            <div className="spinner"></div>
                            <span>Validating data...</span>
                          </div>
                        ) : (
                          <>
                            <div className="dropzone-icon">
                              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="17 8 12 3 7 8" />
                                <line x1="12" y1="3" x2="12" y2="15" />
                              </svg>
                            </div>
                            <span className="dropzone-text">
                              {dragActive ? 'Drop your file here!' : 'Drag & drop Excel or CSV file here'}
                            </span>
                            <span className="dropzone-subtext">or click to browse</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button className="bulk-back-btn" onClick={() => setBulkUploadMode(false)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
                    Back to Options
                  </button>
                </div>
              )}

              {/* Validation Results Preview */}
              {bulkValidationResults && !bulkUploadProgress.results && (
                <div className="bulk-validation-results">
                  <div className="validation-summary">
                    <div className={`summary-item ${bulkValidationResults.validCount > 0 ? 'valid' : ''}`}>
                      <span className="summary-icon">✓</span>
                      <span className="summary-count">{bulkValidationResults.validCount}</span>
                      <span className="summary-label">Valid</span>
                    </div>
                    <div className={`summary-item ${bulkValidationResults.invalidCount > 0 ? 'invalid' : ''}`}>
                      <span className="summary-icon">✕</span>
                      <span className="summary-count">{bulkValidationResults.invalidCount}</span>
                      <span className="summary-label">Invalid</span>
                    </div>
                    <div className="summary-item total">
                      <span className="summary-icon">∑</span>
                      <span className="summary-count">{bulkValidationResults.totalRows}</span>
                      <span className="summary-label">Total</span>
                    </div>
                  </div>

                  <div className="validation-table-container">
                    <table className="validation-table">
                      <thead>
                        <tr>
                          <th>Row</th>
                          <th>Status</th>
                          <th>Employee ID</th>
                          <th>Username</th>
                          <th>Role</th>
                          <th>Institute</th>
                          <th>Branch</th>
                          <th>Reporting To</th>
                          <th>Issues</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bulkValidationResults.results.map((row, idx) => (
                          <tr key={idx} className={row.isValid ? 'row-valid' : 'row-invalid'}>
                            <td>{row.row}</td>
                            <td>
                              <span className={`status-indicator ${row.isValid ? 'valid' : 'invalid'}`}>
                                {row.isValid ? '✓' : '✕'}
                              </span>
                            </td>
                            <td>{row.employeeId}</td>
                            <td>{row.username}</td>
                            <td>{row.role}</td>
                            <td>{row.instituteCode}</td>
                            <td>{row.branchCode}</td>
                            <td>
                              <select
                                className="bulk-reporting-select"
                                value={bulkUploadData[idx]?.reportingRoleId || ''}
                                onChange={(e) => {
                                  const updated = [...bulkUploadData];
                                  updated[idx] = { ...updated[idx], reportingRoleId: e.target.value };
                                  setBulkUploadData(updated);
                                }}
                                disabled={!row.isValid}
                              >
                                <option value="">-- Select --</option>
                                {reportingRoles.map((role) => (
                                  <option key={role._id} value={role._id}>
                                    {role.designationName} ({role.institute})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="issues-cell">
                              {row.errors.length > 0 && (
                                <div className="error-list">
                                  {row.errors.map((err, i) => (
                                    <span key={i} className="error-tag">{err}</span>
                                  ))}
                                </div>
                              )}
                              {row.warnings.length > 0 && (
                                <div className="warning-list">
                                  {row.warnings.map((warn, i) => (
                                    <span key={i} className="warning-tag">{warn}</span>
                                  ))}
                                </div>
                              )}
                              {row.isValid && row.warnings.length === 0 && <span className="ok-text">Ready to create</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="validation-actions">
                    <button className="bulk-back-btn" onClick={() => {
                      setBulkValidationResults(null);
                      setBulkUploadData([]);
                    }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
                      Upload Different File
                    </button>
                    <button
                      className="bulk-create-btn"
                      onClick={handleBulkCreate}
                      disabled={bulkValidationResults.validCount === 0 || bulkUploadProgress.isUploading}
                    >
                      {bulkUploadProgress.isUploading ? (
                        <>
                          <div className="spinner small"></div>
                          Creating...
                        </>
                      ) : (
                        <>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                            <line x1="19" y1="8" x2="19" y2="14" />
                            <line x1="22" y1="11" x2="16" y2="11" />
                          </svg>
                          Create {bulkValidationResults.validCount} Employee{bulkValidationResults.validCount !== 1 ? 's' : ''}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Upload Results */}
              {bulkUploadProgress.results && (
                <div className="bulk-upload-results">
                  <div className="results-header">
                    <div className="results-icon success">
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="16 8 10 14 8 12" />
                      </svg>
                    </div>
                    <h3>Bulk Upload Complete!</h3>
                    <p>{bulkUploadProgress.results.success.length} employee(s) created successfully</p>
                  </div>

                  {bulkUploadProgress.results.errors.length > 0 && (
                    <div className="results-errors">
                      <h4>⚠️ {bulkUploadProgress.results.errors.length} Failed</h4>
                      <div className="error-details">
                        {bulkUploadProgress.results.errors.map((err, idx) => (
                          <div key={idx} className="error-item">
                            <span className="error-row">Row {err.row}</span>
                            <span className="error-info">{err.employeeId} - {err.errors.join(', ')}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="results-actions">
                    <button className="bulk-done-btn" onClick={resetBulkUpload}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Early Activation Modal */}
      {earlyActivationModal.show && (
        <div
          className="modal-overlay"
          onClick={() => setEarlyActivationModal({ show: false, userId: null, expectedDate: null, reason: "" })}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "480px",
              width: "90%",
              background: "white",
              borderRadius: "20px",
              overflow: "hidden",
              boxShadow: "0 25px 50px rgba(0, 0, 0, 0.25)"
            }}
          >
            {/* Header with gradient */}
            <div style={{
              background: "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)",
              padding: "1.5rem 2rem",
              color: "white"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span style={{ fontSize: "2.5rem" }}>⚠️</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 600 }}>Early Activation Warning</h3>
                  <p style={{ margin: 0, opacity: 0.9, fontSize: "0.9rem" }}>This requires approval justification</p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: "1.5rem 2rem" }}>
              {/* Alert Box */}
              <div style={{
                background: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",
                border: "1px solid #f59e0b",
                borderRadius: "12px",
                padding: "1rem 1.25rem",
                marginBottom: "1.5rem"
              }}>
                <p style={{ margin: 0, color: "#92400e", fontSize: "0.95rem", lineHeight: 1.6 }}>
                  <strong>⏰ Expected Date:</strong>{" "}
                  <span style={{ fontWeight: 700, color: "#b45309" }}>
                    {new Date(earlyActivationModal.expectedDate).toLocaleDateString("en-IN", {
                      weekday: "long",
                      day: "2-digit",
                      month: "long",
                      year: "numeric"
                    })}
                  </span>
                </p>
              </div>

              <p style={{ color: "#374151", marginBottom: "1.25rem", fontSize: "0.95rem", lineHeight: 1.6 }}>
                You are activating this appraisal <strong style={{ color: "#dc2626" }}>before</strong> the scheduled date.
                This action will be notified to <strong>Management, Director, and HOD</strong>.
              </p>

              <div style={{ marginBottom: "0.5rem" }}>
                <label style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  fontWeight: 600,
                  color: "#374151",
                  fontSize: "0.9rem"
                }}>
                  📝 Reason for Early Activation <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <textarea
                  className="glass-input"
                  rows={4}
                  value={earlyActivationModal.reason}
                  onChange={(e) => setEarlyActivationModal({ ...earlyActivationModal, reason: e.target.value })}
                  placeholder="Please explain why you need to activate this appraisal early..."
                  style={{
                    width: "100%",
                    resize: "vertical",
                    borderRadius: "10px",
                    border: "2px solid #e5e7eb",
                    padding: "0.75rem 1rem",
                    fontSize: "0.95rem",
                    transition: "border-color 0.2s",
                    outline: "none"
                  }}
                />
              </div>
            </div>

            {/* Footer */}
            <div style={{
              display: "flex",
              gap: "1rem",
              justifyContent: "flex-end",
              padding: "1rem 2rem 1.5rem",
              borderTop: "1px solid #e5e7eb",
              background: "#f9fafb"
            }}>
              <button
                onClick={() => setEarlyActivationModal({ show: false, userId: null, expectedDate: null, reason: "" })}
                style={{
                  padding: "0.75rem 1.5rem",
                  borderRadius: "10px",
                  border: "2px solid #d1d5db",
                  background: "white",
                  cursor: "pointer",
                  fontWeight: 500,
                  color: "#374151",
                  transition: "all 0.2s"
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleEarlyActivationSubmit}
                disabled={loading || !earlyActivationModal.reason.trim()}
                style={{
                  padding: "0.75rem 1.75rem",
                  borderRadius: "10px",
                  background: loading || !earlyActivationModal.reason.trim()
                    ? "#9ca3af"
                    : "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)",
                  color: "white",
                  border: "none",
                  cursor: loading || !earlyActivationModal.reason.trim() ? "not-allowed" : "pointer",
                  fontWeight: 600,
                  boxShadow: loading || !earlyActivationModal.reason.trim()
                    ? "none"
                    : "0 4px 14px rgba(239, 68, 68, 0.4)",
                  transition: "all 0.2s"
                }}
              >
                {loading ? "⏳ Activating..." : "🚀 Activate Anyway"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hierarchy Tab */}
      {activeTab === "hierarchy" && <Hierarchy />}

      {/* Enhanced Bulk Upload Wizard */}
      {showBulkWizard && (
        <BulkUploadWizard
          institutes={institutes}
          branches={branches}
          reportingRoles={reportingRoles}
          onClose={() => setShowBulkWizard(false)}
          onSuccess={(data) => {
            setSuccess(`Successfully created ${data.results?.success?.length || 0} employees!`);
            // Refresh employee list
            employeeAPI.getAll().then(res => setEmployees(res.data)).catch(console.error);
          }}
        />
      )}

      {/* Add Employee Choice Modal */}
      {showAddEmployeeChoice && (
        <div className="aes-overlay" style={{ alignItems: 'center' }}>
          <div className="aes-modal" style={{ 
            width: 'auto', 
            height: 'auto', 
            maxHeight: '90vh', 
            maxWidth: '600px',
            borderRadius: '24px',
            padding: '0',
            overflow: 'visible'
          }}>
             <div className="aes-header">
               <h2>Add New Employee</h2>
               <button className="aes-close" onClick={() => setShowAddEmployeeChoice(false)}>×</button>
             </div>
             <div className="aes-body" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '10px' }}>
                  Choose how you want to add employees to the system
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                   {/* Single Card */}
                   <div 
                     className="aes-card" 
                     style={{ cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s', border: '2px solid #e2e8f0', margin: 0 }}
                     onClick={() => { setShowAddEmployeeChoice(false); setShowAddEmployeeWizard(true); }}
                     onMouseEnter={(e) => e.currentTarget.style.borderColor = '#2563eb'}
                     onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
                   >
                      <div style={{ fontSize: '3rem', marginBottom: '16px' }}>👤</div>
                      <h3 style={{ margin: '0 0 8px', color: '#1e293b' }}>Single Employee</h3>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                        Add a single employee with step-by-step wizard
                      </p>
                   </div>

                   {/* Bulk Card */}
                   <div 
                     className="aes-card" 
                     style={{ cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s', border: '2px solid #e2e8f0', margin: 0 }}
                     onClick={() => { setShowAddEmployeeChoice(false); setShowBulkWizard(true); }}
                     onMouseEnter={(e) => e.currentTarget.style.borderColor = '#2563eb'}
                     onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
                   >
                      <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📊</div>
                      <h3 style={{ margin: '0 0 8px', color: '#1e293b' }}>Bulk Upload</h3>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                        Upload multiple employees via Excel/CSV
                      </p>
                   </div>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Add Employee System Wizard */}
      {showAddEmployeeWizard && (
        <AddEmployeeSystem
          onSubmit={async (data) => {
            try {
              setLoading(true);
              setError("");
              setSuccess("");
              await employeeAPI.create(data);
              setSuccess("Employee created successfully!");
              setShowAddEmployeeWizard(false);
              await employeeAPI.getAll().then(res => setEmployees(res.data)).catch(console.error);
            } catch (err) {
              console.error("Error creating employee:", err);
              setError(err.response?.data?.message || "Failed to create employee");
            } finally {
              setLoading(false);
            }
          }}
          onClose={() => setShowAddEmployeeWizard(false)}
          loading={loading}
          managers={managers}
        />
      )}
      
    </HRLayout>
  );
};

export default HRDashboard;
