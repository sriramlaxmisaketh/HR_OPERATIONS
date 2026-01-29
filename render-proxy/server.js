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

// Oracle Cloud backend URL
const ORACLE_BACKEND = process.env.ORACLE_BACKEND_URL || 'http://80.225.254.249:5000';

// Proxy all /api requests to Oracle
app.use('/api', createProxyMiddleware({
  target: ORACLE_BACKEND,
  changeOrigin: true,
  timeout: 30000,
  proxyTimeout: 30000,
  onProxyReq: (proxyReq, req, res) => {
    console.log(`Proxying ${req.method} ${req.path} -> ${ORACLE_BACKEND}`);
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
  console.log(`Forwarding to: ${ORACLE_BACKEND}`);
});
