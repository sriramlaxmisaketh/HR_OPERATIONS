import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import HRDashboard from './pages/HRDashboard';
import HrProfile from './pages/HrProfile';
import EmployeeHome from './pages/EmployeeHome';
import EmployeeDashboard from './pages/EmployeeDashboard';
import TestingDashboard from './pages/TestingDashboard';

// Protected Route component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    if (user.role === 'HR') return <Navigate to="/hr-dashboard" replace />;
    if (user.role === 'Testing') return <Navigate to="/testing-dashboard" replace />;
    // All other roles go to employee dashboard
    if (user.role) return <Navigate to="/employee-dashboard" replace />;
    return <Navigate to="/login" replace />;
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

  // All other roles (Employee, Management, Director, HOD, R&D, etc.) go to employee dashboard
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
        <Routes>
          <Route path="/login" element={<Login />} />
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
                <HrProfile />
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
            path="/testing-dashboard"
            element={
              <ProtectedRoute allowedRoles={['Testing', 'HR']}>
                <TestingDashboard />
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

