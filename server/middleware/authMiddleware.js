import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');

      // Check if user exists (may have been deleted)
      if (!req.user) {
        return res.status(401).json({ message: 'User not found' });
      }

      // Check if user is active
      if (!req.user.isActive) {
        return res.status(401).json({ message: 'Account has been deactivated' });
      }

      return next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// HR-only route protection
const requireHR = (req, res, next) => {
  if (req.user.role !== 'HR') {
    return res.status(403).json({ message: 'HR access required' });
  }
  next();
};

// Employee-only route protection (also allows HOD since they have employee profiles)
const requireEmployee = (req, res, next) => {
  if (!['Employee', 'HOD', 'Director', 'R&D', 'Management', 'Exam Cell', 'IQAC', 'General Administration'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Employee access required' });
  }
  next();
};

// Generic role authorization - allows any of the specified roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: `Access denied. Required roles: ${roles.join(', ')}` });
    }
    next();
  };
};

export { protect, requireHR, requireEmployee, authorize };
