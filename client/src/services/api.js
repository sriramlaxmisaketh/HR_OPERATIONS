import axios from 'axios';

export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Always use full URL since frontend and backend are on different domains
const API_BASE_URL = `${BASE_URL}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses (Token expired/invalid)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  verifyOtp: (email, otp) => api.post('/auth/verify-otp', { email, otp }),
  resetPassword: (resetToken, newPassword) => api.post('/auth/reset-password', { resetToken, newPassword }),
  updatePassword: (data) => api.put('/auth/update-password', data),
  // Email change with OTP verification
  sendEmailOTP: (newEmail) => api.post('/auth/send-email-otp', { newEmail }),
  verifyEmailChange: (newEmail, otp) => api.post('/auth/verify-email-change', { newEmail, otp })
};


// Data API
export const dataAPI = {
  getBranches: () => api.get('/branches'),
  getInstitutes: () => api.get('/institutes')
};

// Employee Management API (HR only)
export const employeeAPI = {
  create: (data) => api.post('/employees/create', data),
  getAll: () => api.get('/employees'),
  getById: (id) => api.get(`/employees/${id}`),
  delete: (id) => api.delete(`/employees/${id}`),
  deactivate: (id) => api.post(`/employees/${id}/deactivate`),
  getPending: () => api.get('/employees/pending'),
  verify: (id) => api.post(`/employees/${id}/verify`),
  sendComment: (id, comment) => api.post(`/employees/${id}/comment`, { comment }),
  updateCredentials: (id, data) => api.put(`/employees/${id}/credentials`, data),
  updateProfile: (id, data) => api.put(`/employees/${id}/profile`, data),
  toggleAppraisal: (id, data = {}) => api.post(`/employees/${id}/toggle-appraisal`, data),
  reactivate: (id) => api.post(`/employees/${id}/reactivate`),
  unlock: (id, reason) => api.post(`/employees/${id}/unlock`, { reason }),
  getLogs: (params) => api.get('/employees/logs', { params }),
  // Bulk upload methods
  downloadTemplate: () => api.get('/employees/template', { responseType: 'blob' }),
  bulkValidate: (employees) => api.post('/employees/bulk-validate', { employees }),
  bulkValidateEnhanced: (employees) => api.post('/employees/bulk-validate-enhanced', { employees }),
  bulkCreate: (employees) => api.post('/employees/bulk-create', { employees }),
  getManagers: () => api.get('/employees/managers')
};

// Profile API (Employee only)
export const profileAPI = {
  getMe: () => api.get('/profile/me'),
  update: (data) => api.put('/profile/me', data),
  submit: () => api.post('/profile/submit'),
  getComments: () => api.get('/profile/comments'),
  getUnreadCount: () => api.get('/profile/comments/unread')
};

// HR Profile API
export const hrProfileAPI = {
  getProfile: () => api.get('/hr/profile'),
  updateProfile: (data) => api.put('/hr/profile', data),
  updatePassword: (data) => api.put('/auth/update-password', data),
  uploadAvatar: (data) => api.post('/hr/profile/avatar', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
};

// Upload API (Cloudinary)
export const uploadAPI = {
  profilePicture: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload/profile-picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  document: (documentType, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/upload/document/${documentType}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  certificate: (certificateType, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/upload/certificate/${certificateType}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  appraisalDocument: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload/appraisal-document', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  delete: (fileType, documentType) => api.delete(`/upload/${fileType}/${documentType}`)
};

// Appraisal API (Teaching Appraisal Form)
export const appraisalAPI = {
  getMe: (academicYear) => api.get('/appraisal/me', { params: { academicYear } }),
  save: (data) => api.post('/appraisal/save', data),
  submit: (data) => api.post('/appraisal/submit', data),
  // HR functions
  activate: (employeeProfileId) => api.post(`/appraisal/activate/${employeeProfileId}`),
  deactivate: (employeeProfileId) => api.post(`/appraisal/deactivate/${employeeProfileId}`),
  getAll: (params) => api.get('/appraisal/all', { params })
};

// HOD API (Head of Department Portal)
export const hodAPI = {
  // Dashboard
  getDashboardStats: () => api.get('/hod/dashboard'),

  // Faculty management
  getFaculty: (params) => api.get('/hod/faculty', { params }),
  getFacultyById: (id) => api.get(`/hod/faculty/${id}`),
  updateFacultyProfile: (id, data) => api.put(`/hod/faculty/${id}/profile`, data),

  // Appraisal review
  getAppraisals: (params) => api.get('/hod/appraisals', { params }),
  getAppraisalById: (id) => api.get(`/hod/appraisals/${id}`),
  reviewAppraisal: (id, data) => api.put(`/hod/appraisals/${id}/review`, data),

  // Analytics
  getAnalytics: () => api.get('/hod/analytics')
};

// R&D API (Research & Development Portal)
export const rndAPI = {
  // Dashboard
  getDashboardStats: () => api.get('/rnd/dashboard'),

  // Research Faculty management
  getResearchFaculty: (params) => api.get('/rnd/faculty', { params }),
  getFacultyResearchById: (id) => api.get(`/rnd/faculty/${id}`),

  // Projects management
  getProjects: (params) => api.get('/rnd/projects', { params }),
  getProjectById: (id) => api.get(`/rnd/projects/${id}`),
  reviewProject: (id, data) => api.put(`/rnd/projects/${id}/review`, data),

  // Analytics
  getAnalytics: () => api.get('/rnd/analytics')
};

// Notification API
export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

// Form Validation Utilities
export const validators = {
  // Aadhar: 12 digits
  aadhar: (value) => {
    if (!value) return { valid: true };
    const cleaned = value.replace(/\s/g, '');
    const isValid = /^\d{12}$/.test(cleaned);
    return { valid: isValid, message: isValid ? '' : 'Aadhar must be 12 digits' };
  },

  // PAN: ABCDE1234F format
  pan: (value) => {
    if (!value) return { valid: true };
    const isValid = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value.toUpperCase());
    return { valid: isValid, message: isValid ? '' : 'PAN format: ABCDE1234F' };
  },

  // Mobile: 10 digits (Indian format)
  mobile: (value) => {
    if (!value) return { valid: true };
    const cleaned = value.replace(/[\s-+]/g, '');
    const isValid = /^[6-9]\d{9}$/.test(cleaned) || /^91[6-9]\d{9}$/.test(cleaned);
    return { valid: isValid, message: isValid ? '' : 'Enter valid 10-digit mobile number' };
  },

  // Email validation
  email: (value) => {
    if (!value) return { valid: true };
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    return { valid: isValid, message: isValid ? '' : 'Enter valid email address' };
  },

  // Pincode: 6 digits (Indian)
  pincode: (value) => {
    if (!value) return { valid: true };
    const isValid = /^\d{6}$/.test(value);
    return { valid: isValid, message: isValid ? '' : 'Pincode must be 6 digits' };
  },

  // IFSC: 4 letters + 0 + 6 alphanumeric
  ifsc: (value) => {
    if (!value) return { valid: true };
    const isValid = /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.toUpperCase());
    return { valid: isValid, message: isValid ? '' : 'Invalid IFSC code format' };
  },

  // Account number: 9-18 digits
  accountNo: (value) => {
    if (!value) return { valid: true };
    const isValid = /^\d{9,18}$/.test(value);
    return { valid: isValid, message: isValid ? '' : 'Account number: 9-18 digits' };
  },

  // Year: 4 digits, reasonable range
  year: (value) => {
    if (!value) return { valid: true };
    const year = parseInt(value);
    const currentYear = new Date().getFullYear();
    const isValid = year >= 1950 && year <= currentYear + 5;
    return { valid: isValid, message: isValid ? '' : `Year must be between 1950 and ${currentYear + 5}` };
  },

  // Percentage: 0-100
  percentage: (value) => {
    if (!value) return { valid: true };
    const num = parseFloat(value);
    const isValid = !isNaN(num) && num >= 0 && num <= 100;
    return { valid: isValid, message: isValid ? '' : 'Percentage must be 0-100' };
  },

  // Date of Birth: not in future, reasonable age
  dateOfBirth: (value) => {
    if (!value) return { valid: true };
    const dob = new Date(value);
    const today = new Date();
    const age = Math.floor((today - dob) / (365.25 * 24 * 60 * 60 * 1000));
    const isValid = dob < today && age >= 18 && age <= 100;
    return { valid: isValid, message: isValid ? '' : 'Age must be 18-100 years' };
  },

  // Joining date: not in future, after DOB
  joiningDate: (value, dob) => {
    if (!value) return { valid: true };
    const jd = new Date(value);
    const today = new Date();
    let isValid = jd <= today;
    let message = '';

    if (!isValid) {
      message = 'Joining date cannot be in future';
    } else if (dob && jd < new Date(dob)) {
      isValid = false;
      message = 'Joining date must be after date of birth';
    }
    return { valid: isValid, message };
  }
};

// Testing API (Testing role - Excel upload for appraisals)
export const testingAPI = {
  upload: (file, section = 'A') => {
    const formData = new FormData();
    formData.append('section', section);
    formData.append('file', file);
    return api.post('/testing/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  confirm: (data, academicYear, section = 'A') => api.post('/testing/confirm', { data, academicYear, section })
};

// Hierarchy API (HR only - Manage organizational hierarchy)
export const hierarchyAPI = {
  getActive: (purpose) => api.get('/hierarchy/active', { params: { purpose } }),
  getReportingRoles: () => api.get('/hierarchy/reporting-roles'),
  getAll: (purpose) => api.get('/hierarchy/all', { params: purpose ? { purpose } : {} }),
  getById: (id) => api.get(`/hierarchy/${id}`),
  create: (data) => api.post('/hierarchy/create', data),
  update: (id, data) => api.put(`/hierarchy/${id}`, data),
  activate: (id) => api.post(`/hierarchy/${id}/activate`),
  createNewVersion: (id) => api.post(`/hierarchy/${id}/new-version`),
  delete: (id) => api.delete(`/hierarchy/${id}`),
  // Role management within hierarchy
  addRole: (hierarchyId, roleData) => api.post(`/hierarchy/${hierarchyId}/role`, roleData),
  updateRole: (hierarchyId, roleId, data) => api.put(`/hierarchy/${hierarchyId}/role/${roleId}`, data),
  deleteRole: (hierarchyId, roleId) => api.delete(`/hierarchy/${hierarchyId}/role/${roleId}`),
  // Template management
  getDefaultTemplate: (purpose) => api.get('/hierarchy/template/default', { params: { purpose } }),
  saveAsTemplate: (id, templateName) => api.post(`/hierarchy/${id}/save-template`, { templateName })
};

export default api;


