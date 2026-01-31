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
# Step 1: Backup current .env
echo "[1/3] Backing up current .env..."
cd ~/HR-Application/server || { echo "Failed to cd to server directory"; exit 1; }
cp .env ".env.backup.$(date +%Y%m%d)"

# Step 2: Update .env with Node 1's MongoDB
echo "[2/3] Updating .env file..."

# Securely prompt for secrets
echo "Enter JWT_SECRET (Press Enter to auto-generate):"
read -s JWT_SECRET_INPUT
if [ -z "$JWT_SECRET_INPUT" ]; then
    # Generate a random 32-byte hex string
    JWT_SECRET=$(openssl rand -hex 32)
    echo "Generated Random JWT Secret: $JWT_SECRET"
    echo "Note: Copy this secret if you need to share it with other nodes!"
else
    JWT_SECRET="$JWT_SECRET_INPUT"
fi
echo ""

echo "Enter CLOUDINARY_CLOUD_NAME:"
read CLOUDINARY_CLOUD_NAME

echo "Enter CLOUDINARY_API_KEY:"
read CLOUDINARY_API_KEY

echo "Enter CLOUDINARY_API_SECRET:"
read -s CLOUDINARY_API_SECRET
echo ""

if [[ -z "$CLOUDINARY_CLOUD_NAME" || -z "$CLOUDINARY_API_KEY" || -z "$CLOUDINARY_API_SECRET" ]]; then
    echo "Warning: Cloudinary credentials missing. File uploads may fail."
fi

cat > .env << EOF
MONGODB_URI=mongodb://${NODE1_PRIVATE_IP}:27017/hr_management
JWT_SECRET=${JWT_SECRET}
PORT=5000

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=${CLOUDINARY_CLOUD_NAME}
CLOUDINARY_API_KEY=${CLOUDINARY_API_KEY}
CLOUDINARY_API_SECRET=${CLOUDINARY_API_SECRET}
EOF

echo ".env updated successfully (secrets hidden)"

# Step 3: Restart PM2
echo "[3/3] Restarting PM2..."
pm2 restart hr-api
sleep 3
pm2 logs hr-api --lines 10

echo ""
echo "=== Configuration Complete ==="
echo "Test: curl http://localhost:5000/api/institutes"
