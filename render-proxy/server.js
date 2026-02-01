import express from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();

// CORS handling
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Handle preflight
app.options('*', cors());

// Health check for Render
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Proxy is running' });
});

// Backends (Round Robin)
const BACKENDS = [
  process.env.ORACLE_BACKEND_URL || 'http://80.225.254.249:5000', // Node 1
  process.env.NODE2_BACKEND_URL || 'http://80.225.207.71:5000'     // Node 2
];

let currentIndex = 0;

// Load Balancer Logic
const getNextBackend = () => {
    const backend = BACKENDS[currentIndex];
    currentIndex = (currentIndex + 1) % BACKENDS.length;
    return backend;
};

// Proxy all /api requests to Oracle Nodes
app.use('/api', createProxyMiddleware({
  target: BACKENDS[0], // Default
  router: (req) => {
    const target = getNextBackend();
    console.log(`[LB] ${req.method} ${req.path} -> ${target}`);
    return target;
  },
  changeOrigin: true,
  timeout: 30000,
  proxyTimeout: 30000,
  onProxyReq: (proxyReq, req, res) => {
    // console.log(`Proxying ${req.method} ${req.path}`); // Reduced noise
  },
  onError: (err, req, res) => {
    console.error('Proxy error:', err.message);
    res.status(502).json({ 
      error: 'Backend unavailable', 
      message: err.message 
    });
  }
}));

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'HR API Proxy - Use /api/* endpoints',
    backend: ORACLE_BACKEND
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Proxy server running on port ${PORT}`);
  console.log(`Load Balancing between:`);
  BACKENDS.forEach(b => console.log(` - ${b}`));
});
