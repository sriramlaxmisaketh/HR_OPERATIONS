import 'dotenv/config'; // Load env vars before any other imports
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import dataRoutes from './routes/dataRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import hrRoutes from './routes/hrRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import appraisalRoutes from './routes/appraisalRoutes.js';
import hodRoutes from './routes/hodRoutes.js';
import rndRoutes from './routes/rndRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import testingRoutes from './routes/testingRoutes.js';
import hierarchyRoutes from './routes/hierarchyRoutes.js';
import seedData from './utils/seedData.js';
import { startScheduler } from './utils/scheduler.js';

// Connect to MongoDB

// Connect to MongoDB
connectDB().then(() => {
  // Seed initial data after connection
  seedData();
});

const app = express();

// Middleware - CORS configuration for Cloudflare proxy
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: false
}));

// Handle preflight requests
app.options('*', cors());

app.use(express.json());

// Rate limiter for auth routes (prevents brute-force attacks)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 login requests per windowMs
  message: { message: 'Too many login attempts, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use('/uploads', express.static(path.join(__dirname, '/uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', dataRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/hr', hrRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/appraisal', appraisalRoutes);
app.use('/api/hod', hodRoutes);
app.use('/api/rnd', rndRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/testing', testingRoutes);
app.use('/api/hierarchy', hierarchyRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  // Start the appraisal scheduler
  startScheduler();
});
