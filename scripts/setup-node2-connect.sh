#!/bin/bash
# =============================================================================
# Node 2 Configuration Script
# Run this on: 80.225.207.71 (Node 2 - hr-app-node-2)
# =============================================================================

# IMPORTANT: Replace NODE1_PRIVATE_IP with the actual private IP from Node 1
# You get this by running: ip addr show | grep "inet 10\." on Node 1

NODE1_PRIVATE_IP="${1:-10.0.0.XXX}"  # Pass as argument or replace XXX

echo "=== Configuring Node 2 to connect to Node 1's MongoDB ==="
echo "Using Node 1 Private IP: $NODE1_PRIVATE_IP"

# Step 1: Backup current .env
echo "[1/3] Backing up current .env..."
cd ~/HR-Application/server
cp .env .env.backup.$(date +%Y%m%d)

# Step 2: Update .env with Node 1's MongoDB
echo "[2/3] Updating .env file..."
cat > .env << EOF
MONGODB_URI=mongodb://${NODE1_PRIVATE_IP}:27017/hr_management
JWT_SECRET=hr_management_jwt_secret_key_2024
PORT=5000

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=dle1zhgwe
CLOUDINARY_API_KEY=841249117621176
CLOUDINARY_API_SECRET=RhD88Ui9_-VctXqH63jdORYlOTc
EOF

echo ".env updated with:"
cat .env

# Step 3: Restart PM2
echo "[3/3] Restarting PM2..."
pm2 restart hr-api
sleep 3
pm2 logs hr-api --lines 10

echo ""
echo "=== Configuration Complete ==="
echo "Test: curl http://localhost:5000/api/institutes"
