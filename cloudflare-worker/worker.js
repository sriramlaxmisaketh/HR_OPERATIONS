// Cloudflare Worker - API Proxy & Load Balancer for HR Application
// This worker proxies HTTPS requests to HTTP backend servers

const BACKENDS = [
  'http://80.225.254.249:5000',
  'http://80.225.207.71:5000'
];

let currentBackend = 0;

// Simple round-robin load balancer
function getNextBackend() {
  const backend = BACKENDS[currentBackend];
  currentBackend = (currentBackend + 1) % BACKENDS.length;
  return backend;
}

// Health check for backends
async function isBackendHealthy(url) {
  try {
    const response = await fetch(`${url}/api/health`, { 
      method: 'GET',
      cf: { cacheTtl: 0 }
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Get a healthy backend
async function getHealthyBackend() {
  for (let i = 0; i < BACKENDS.length; i++) {
    const backend = getNextBackend();
    if (await isBackendHealthy(backend)) {
      return backend;
    }
  }
  // If no healthy backend, return first one anyway
  return BACKENDS[0];
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // Only proxy /api/* requests
    if (!url.pathname.startsWith('/api')) {
      return new Response('Not Found', { status: 404 });
    }

    // Get a healthy backend
    const backend = await getHealthyBackend();
    
    // Build the backend URL
    const backendUrl = new URL(url.pathname + url.search, backend);
    
    // Clone and modify the request
    const modifiedRequest = new Request(backendUrl.toString(), {
      method: request.method,
      headers: request.headers,
      body: request.body,
      redirect: 'follow'
    });

    try {
      // Proxy the request to backend
      const response = await fetch(modifiedRequest);
      
      // Create a new response with CORS headers
      const newResponse = new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers
      });
      
      // Add CORS headers
      newResponse.headers.set('Access-Control-Allow-Origin', '*');
      newResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      newResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      
      return newResponse;
    } catch (error) {
      return new Response(JSON.stringify({ error: 'Backend unavailable', message: error.message }), {
        status: 502,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }
  }
};
