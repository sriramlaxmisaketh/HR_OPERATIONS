#!/bin/bash
# =============================================================================
# Node 1 MongoDB Setup Script
# Run this on: 80.225.254.249 (Node 1 - Primary)
# =============================================================================

echo "=== Starting MongoDB Installation on Node 1 ==="

# Step 1: Import MongoDB GPG key
echo "[1/7] Importing MongoDB GPG key..."
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | \
  sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor

# Step 2: Add MongoDB repository
echo "[2/7] Adding MongoDB repository..."
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | \
  sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Step 3: Install MongoDB
echo "[3/7] Installing MongoDB..."
sudo apt update && sudo apt install -y mongodb-org

# Step 4: Start MongoDB
echo "[4/7] Starting MongoDB service..."
sudo systemctl start mongod
sudo systemctl enable mongod

# Step 5: Configure MongoDB for remote access
echo "[5/7] Configuring MongoDB for remote access..."
# Enable MongoDB Authentication
echo "Enabling MongoDB authentication..."
sudo sed -i '/^#security:/a security:\n  authorization: enabled' /etc/mongod.conf

sudo systemctl restart mongod

# Create Admin User (Interactive)
echo "---------------------------------------------------------"
echo "Create MongoDB Admin User"
echo "---------------------------------------------------------"
echo "Enter password for 'admin' user:"
read -s ADMIN_PASSWORD
echo ""
mongosh admin --eval "db.createUser({user: 'admin', pwd: '$ADMIN_PASSWORD', roles: ['root']})"

# Step 7: Copy data from Atlas (Secure Prompt)
echo "[7/7] Copying data from Atlas..."
echo "Enter your MongoDB Atlas Connection String (e.g. mongodb+srv://...):"
read ATLAS_URI

if [ -n "$ATLAS_URI" ]; then
    echo "Dumping data from Atlas..."
    mongodump --uri="$ATLAS_URI" --out=/tmp/atlas_backup
    
    echo "Restoring to local MongoDB..."
    mongorestore --uri="mongodb://admin:$ADMIN_PASSWORD@localhost:27017" --db hr_management /tmp/atlas_backup/hr_management --authenticationDatabase admin
else
    echo "Skipping data migration (no URI provided)."
fi

echo "=== MongoDB Installation Complete ==="
echo ""
echo "Now update the .env file:"
echo "cd ~/HR-Application/server"
echo "nano .env"
echo ""
echo "Change MONGODB_URI to:"
echo "MONGODB_URI=mongodb://localhost:27017/hr_management"
echo ""
echo "Then restart PM2:"
echo "pm2 restart hr-api"

# Get private IP for Node 2 configuration
echo ""
echo "=== Node 1 Private IP (for Node 2 configuration) ==="
ip addr show | grep "inet 10\." | awk '{print $2}' | cut -d'/' -f1
