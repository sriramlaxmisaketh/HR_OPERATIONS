import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import HRDashboard from './pages/HRDashboard';
import HRProfileSettings from './pages/HRProfileSettings';
import EmployeeHome from './pages/EmployeeHome';
import EmployeeDashboard from './pages/EmployeeDashboard';
import TestingDashboard from './pages/TestingDashboard';
import HODHome from './pages/HODHome';
import RNDHome from './pages/RNDHome';
import SettingsPage from './pages/SettingsPage';
import AutoLogout from './components/AutoLogout';

// Protected Route component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Determine redirect target based on role
    let target = '/login';
    if (user.role === 'HR') target = '/hr-dashboard';
    else if (user.role === 'HOD') target = '/hod-dashboard';
    else if (user.role === 'R&D') target = '/rnd-dashboard';
    else if (user.role === 'Testing') target = '/testing-dashboard';
    else if (user.role) target = '/employee-dashboard';

    // Prevent infinite redirect loop if we're already at the target
    if (location.pathname === target) {
      return (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
          <h2>Access Denied</h2>
          <p>Your role ({user.role}) is not authorized to view this page.</p>
          <p>Please contact the administrator or <a href="/login" onClick={() => { localStorage.clear(); }}>login with a different account</a>.</p>
        </div>
      );
    }

    return <Navigate to={target} replace />;
  }

  return children;
};

// Dashboard redirect based on role
const DashboardRedirect = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // HR role goes to HR dashboard
  if (user.role === 'HR') {
    return <Navigate to="/hr-dashboard" replace />;
  }

  // Testing role goes to Testing dashboard
  if (user.role === 'Testing') {
    return <Navigate to="/testing-dashboard" replace />;
  }

  // HOD role goes to HOD dashboard
  if (user.role === 'HOD') {
    return <Navigate to="/hod-dashboard" replace />;
  }

  // R&D role goes to R&D dashboard
  if (user.role === 'R&D') {
    return <Navigate to="/rnd-dashboard" replace />;
  }

  // All other roles (Employee, Management, Director, Exam Cell, etc.) go to employee dashboard
  if (user.role) {
    return <Navigate to="/employee-dashboard" replace />;
  }

  // No role means not logged in properly
  return <Navigate to="/login" replace />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <AutoLogout />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route
            path="/hr-dashboard"
            element={
              <ProtectedRoute allowedRoles={['HR']}>
                <HRDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr-profile"
            element={
              <ProtectedRoute allowedRoles={['HR']}>
                <HRProfileSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr-settings"
            element={
              <ProtectedRoute allowedRoles={['HR']}>
                <HRProfileSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee-dashboard"
            element={
              <ProtectedRoute allowedRoles={['Employee', 'Management', 'Director', 'HOD', 'R&D', 'Exam Cell', 'IQAC', 'General Administration']}>
                <EmployeeHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee-profile"
            element={
              <ProtectedRoute allowedRoles={['Employee', 'Management', 'Director', 'HOD', 'R&D', 'Exam Cell', 'IQAC', 'General Administration']}>
                <EmployeeDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee-settings"
            element={
              <ProtectedRoute allowedRoles={['Employee', 'Management', 'Director', 'HOD', 'R&D', 'Exam Cell', 'IQAC', 'General Administration']}>
                <SettingsPage portalType="employee" />
              </ProtectedRoute>
            }
          />
          <Route
            element={
              <ProtectedRoute allowedRoles={['Testing', 'HR']}>
                <TestingDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hod-dashboard"
            element={
              <ProtectedRoute allowedRoles={['HOD']}>
                <HODHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hod-settings"
            element={
              <ProtectedRoute allowedRoles={['HOD']}>
                <SettingsPage portalType="hod" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rnd-dashboard"
            element={
              <ProtectedRoute allowedRoles={['R&D']}>
                <RNDHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rnd-settings"
            element={
              <ProtectedRoute allowedRoles={['R&D']}>
                <SettingsPage portalType="rnd" />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;

