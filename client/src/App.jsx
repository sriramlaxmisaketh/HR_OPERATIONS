import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import HRDashboard from './pages/HRDashboard';
import HrProfile from './pages/HrProfile';
import EmployeeHome from './pages/EmployeeHome';
import EmployeeDashboard from './pages/EmployeeDashboard';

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
    if (user.role === 'Employee') return <Navigate to="/employee-dashboard" replace />;
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Dashboard redirect based on role
const DashboardRedirect = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  switch (user.role) {
    case 'HR':
      return <Navigate to="/hr-dashboard" replace />;
    case 'Employee':
      return <Navigate to="/employee-dashboard" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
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
          {/* Employee Dashboard - Overview/Home page */}
          <Route
            path="/employee-dashboard"
            element={
              <ProtectedRoute allowedRoles={['Employee']}>
                <EmployeeHome />
              </ProtectedRoute>
            }
          />
          {/* Employee Profile - Form page */}
          <Route
            path="/employee-profile"
            element={
              <ProtectedRoute allowedRoles={['Employee']}>
                <EmployeeDashboard />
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

