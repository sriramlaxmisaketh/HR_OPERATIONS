# HR API Proxy

A simple reverse proxy that forwards API requests to Oracle Cloud backend.

## Environment Variables

- `ORACLE_BACKEND_URL`: URL of the Oracle Cloud backend (default: `http://80.225.254.249:5000`)
- `PORT`: Port to run the proxy on (default: 3000, set by Render)

## Deployment

Deploy to Render as a Web Service.
