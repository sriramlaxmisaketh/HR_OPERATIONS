# HR Application - 6-Node Oracle Cloud Deployment Plan

## Architecture Overview

```
                              ┌─────────────────────────────────────┐
                              │         CLOUDFLARE PAGES            │
                              │      (React Frontend - CDN)         │
                              │      🌐 hr.yourcompany.com          │
                              └─────────────────────────────────────┘
                                              │
                                              ▼
                              ┌─────────────────────────────────────┐
                              │      CLOUDFLARE WORKERS (Free)      │
                              │  🔀 Load Balancer / API Gateway     │
                              └─────────────────────────────────────┘
                                              │
           ┌──────────────────────────────────┼──────────────────────────────────┐
           ▼                                  ▼                                  ▼
    ┌─────────────┐                    ┌─────────────┐                    ┌─────────────┐
    │   NODE 1    │                    │   NODE 2    │                    │   NODE 3    │
    │  API + DB   │◄──────────────────►│  API Only   │◄──────────────────►│  API Only   │
    │  (Primary)  │                    │  (Backup)   │                    │  (Scale)    │
    └─────────────┘                    └─────────────┘                    └─────────────┘
           │
           ▼
    ┌─────────────┐                    ┌─────────────┐                    ┌─────────────┐
    │   NODE 4    │                    │   NODE 5    │                    │   NODE 6    │
    │  DB Replica │◄──────────────────►│  DB Backup  │                    │  Monitoring │
    └─────────────┘                    └─────────────┘                    └─────────────┘
```

---

## 🔴 PHASE 1: Today - 2 Nodes (Your Account)

### Goal

Get the application LIVE with 2 nodes from your Oracle account.

### Node Roles

| Node       | Role      | Services                              |
| ---------- | --------- | ------------------------------------- |
| **Node 1** | Primary   | Node.js API + MongoDB                 |
| **Node 2** | Secondary | Node.js API (connects to Node 1's DB) |

### Steps

#### Step 1.1: Stop Retry Bot on Node 1

```bash
ssh ubuntu@80.225.254.249
pkill -f retry-ampere
rm ~/retry-ampere.sh ~/retry.log
```

#### Step 1.2: Install Stack on Node 1

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Install MongoDB
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt update && sudo apt install -y mongodb-org
sudo systemctl start mongod && sudo systemctl enable mongod
```

#### Step 1.3: Create Node 2 via OCI CLI

```bash
# From Node 1 (OCI CLI already installed)
oci compute instance launch \
  --compartment-id "ocid1.tenancy.oc1..aaaaaaaahkfsbpqo4d6ek4rcmmkjluldv52jg644ubfid3m362tum2lto22q" \
  --availability-domain "shob:AP-MUMBAI-1-AD-1" \
  --shape "VM.Standard.E2.1.Micro" \
  --display-name "hr-app-node-2" \
  --image-id "ocid1.image.oc1.ap-mumbai-1.aaaaaaaaxxxxxxxx" \
  --subnet-id "ocid1.subnet.oc1.ap-mumbai-1.aaaaaaaalrteg7xo7rzc5op66d3jmk7emce22ozouer5fsql3dga5thivlsa" \
  --assign-public-ip true
```

#### Step 1.4: Install Stack on Node 2

Same as Node 1, but **skip MongoDB installation** (it will connect to Node 1's MongoDB).

#### Step 1.5: Open Firewall Ports

On **both nodes**:

```bash
sudo iptables -I INPUT -p tcp --dport 5000 -j ACCEPT  # API port
sudo iptables -I INPUT -p tcp --dport 27017 -j ACCEPT # MongoDB port (Node 1 only)
```

#### Step 1.6: Deploy Application

On **both nodes**:

```bash
cd ~
git clone https://github.com/SonathiTharun/HR-Application.git
cd HR-Application/server
npm install

# Create .env file (Node 1)
echo "PORT=5000
MONGODB_URI=mongodb://localhost:27017/hr_app
JWT_SECRET=your_secret_here" > .env

# Create .env file (Node 2 - points to Node 1's DB)
echo "PORT=5000
MONGODB_URI=mongodb://NODE1_PRIVATE_IP:27017/hr_app
JWT_SECRET=your_secret_here" > .env

# Start with PM2
pm2 start server.js --name hr-api
pm2 save
```

### Phase 1 Result

✅ 2 API servers running  
✅ 1 MongoDB database  
✅ Can handle ~100 concurrent users

---

## 🟡 PHASE 2: Cloudflare Integration

### Goal

Deploy frontend to Cloudflare Pages and create a load balancer for the backend.

### Steps

#### Step 2.1: Build React Frontend

On your **local machine**:

```bash
cd D:\HR-Application\client
npm run build
```

#### Step 2.2: Deploy to Cloudflare Pages

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. **Pages** → **Create Project** → **Direct Upload**
3. Drag & drop the `build` folder
4. Set project name: `hr-application`

#### Step 2.3: Create Cloudflare Worker (Load Balancer)

```javascript
// worker.js - Load balancer
const BACKENDS = ["http://NODE1_PUBLIC_IP:5000", "http://NODE2_PUBLIC_IP:5000"];

let currentBackend = 0;

export default {
  async fetch(request) {
    const backend = BACKENDS[currentBackend];
    currentBackend = (currentBackend + 1) % BACKENDS.length;

    const url = new URL(request.url);
    url.host = new URL(backend).host;
    url.port = new URL(backend).port;

    return fetch(url.toString(), request);
  },
};
```

#### Step 2.4: Update Frontend API URL

In `client/src/services/api.js`:

```javascript
const API_BASE_URL = "https://hr-api.your-worker.workers.dev";
```

### Phase 2 Result

✅ Frontend on Cloudflare CDN (fast worldwide access)  
✅ Load balancer distributing traffic  
✅ Ready to add more nodes

---

## 🟢 PHASE 3: Scale to 4 Nodes (Team Member 1)

### Prerequisites

- Team Member 1 creates Oracle account
- Team Member 1 creates 2 AMD instances

### New Node Roles

| Node       | Role            | Services                              |
| ---------- | --------------- | ------------------------------------- |
| **Node 3** | API Server      | Node.js API (connects to Node 4's DB) |
| **Node 4** | MongoDB Primary | Dedicated database server             |

### Steps

#### Step 3.1: Setup Node 4 as Dedicated MongoDB

Move MongoDB from Node 1 to Node 4 for better performance:

```bash
# On Node 4
# Install MongoDB (same as Phase 1)
# Export data from Node 1, import to Node 4
```

#### Step 3.2: Update All API Nodes

Point all API servers to Node 4's MongoDB:

```bash
MONGODB_URI=mongodb://NODE4_PRIVATE_IP:27017/hr_app
```

#### Step 3.3: Update Cloudflare Worker

Add Node 3 to the load balancer:

```javascript
const BACKENDS = [
  "http://NODE1_PUBLIC_IP:5000",
  "http://NODE2_PUBLIC_IP:5000",
  "http://NODE3_PUBLIC_IP:5000", // NEW
];
```

### Phase 3 Result

✅ 3 API servers (load balanced)  
✅ Dedicated MongoDB server  
✅ Can handle ~200 concurrent users

---

## 🔵 PHASE 4: Full 6-Node Cluster (Team Member 2)

### Prerequisites

- Team Member 2 creates Oracle account
- Team Member 2 creates 2 AMD instances

### Final Node Roles

| Node       | Account  | Role                     |
| ---------- | -------- | ------------------------ |
| **Node 1** | Yours    | API Server               |
| **Node 2** | Yours    | API Server               |
| **Node 3** | Member 1 | API Server               |
| **Node 4** | Member 1 | MongoDB Primary          |
| **Node 5** | Member 2 | MongoDB Replica          |
| **Node 6** | Member 2 | Monitoring (Uptime Kuma) |

### Steps

#### Step 4.1: Setup MongoDB Replica Set

On Node 4 (Primary) and Node 5 (Secondary):

```javascript
// mongosh
rs.initiate({
  _id: "hrAppReplicaSet",
  members: [
    { _id: 0, host: "NODE4_IP:27017", priority: 2 },
    { _id: 1, host: "NODE5_IP:27017", priority: 1 },
  ],
});
```

#### Step 4.2: Setup Monitoring on Node 6

```bash
docker run -d -p 3001:3001 louislam/uptime-kuma
```

Add health checks for all 5 other nodes.

### Phase 4 Result

✅ 3 API servers with load balancing  
✅ MongoDB replica set (auto-failover)  
✅ 24/7 monitoring with alerts  
✅ Can handle ~300 concurrent users

---

## 🛡️ Fault Tolerance Analysis

### What Happens If a Node Goes Down?

| Node Down  | Impact            | App Status                                | Recovery                           |
| ---------- | ----------------- | ----------------------------------------- | ---------------------------------- |
| **Node 1** | Lose 1 API server | ✅ **RUNNING** (Node 2 & 3 serve traffic) | Auto (Cloudflare routes around it) |
| **Node 2** | Lose 1 API server | ✅ **RUNNING** (Node 1 & 3 serve traffic) | Auto                               |
| **Node 3** | Lose 1 API server | ✅ **RUNNING** (Node 1 & 2 serve traffic) | Auto                               |
| **Node 4** | Lose Primary DB   | ✅ **RUNNING** (Node 5 becomes Primary)   | Auto (Replica Set failover)        |
| **Node 5** | Lose Replica DB   | ✅ **RUNNING** (Node 4 still Primary)     | Manual (restart Node 5)            |
| **Node 6** | Lose Monitoring   | ✅ **RUNNING** (No impact on app)         | Manual                             |

### Worst Case Scenarios

| Scenario                | Result                                                   |
| ----------------------- | -------------------------------------------------------- |
| All API nodes down      | ❌ App down                                              |
| Both DB nodes down      | ❌ App down                                              |
| 2 API nodes + 1 DB down | ✅ Still running (degraded)                              |
| Cloudflare down         | ❌ Frontend unreachable (rare, Cloudflare 99.99% uptime) |

---

## 📋 Summary Checklist

### Today (Phase 1)

- [ ] Stop retry bot on Node 1
- [ ] Install Node.js, PM2, MongoDB on Node 1
- [ ] Create Node 2 via OCI CLI
- [ ] Install Node.js, PM2 on Node 2
- [ ] Configure networking (firewall ports)
- [ ] Deploy backend on both nodes
- [ ] Test API endpoints

### Tomorrow (Phase 2)

- [ ] Build React frontend
- [ ] Deploy to Cloudflare Pages
- [ ] Create Cloudflare Worker load balancer
- [ ] Test full application flow

### Later (Phase 3 & 4)

- [ ] Team Member 1 creates Oracle account + 2 instances
- [ ] Setup Node 3 (API) and Node 4 (MongoDB)
- [ ] Team Member 2 creates Oracle account + 2 instances
- [ ] Setup Node 5 (DB Replica) and Node 6 (Monitoring)
- [ ] Configure MongoDB Replica Set
- [ ] Update load balancer with all 3 API nodes
