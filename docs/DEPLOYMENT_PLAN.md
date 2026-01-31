# 🚀 HR Application Deployment Master Plan

**Status**: 🟢 **LIVE & SECURED** (2/6 Nodes Active)  
**Infrastructure**: Oracle Cloud Infrastructure (Free Tier) + Cloudflare  
**Security**: MongoDB Auth Enabled, Secrets Managed via .env

...

## ✅ PHASE 3: Scaling (Next Steps)

...

## ✅ PHASE 4: Security & Update (Completed)

**Objective**: Secure the infrastructure and enable authentication.

- [x] **Audit**: Removed all hardcoded secrets from code and scripts.
- [x] **Auth**: Enabled MongoDB Authentication (`admin` user created).
- [x] **Firewall**: Configured specific port rules (Nodes only).
- [x] **Verification**: Validated End-to-End connectivity with auth.

---

## 💡 Failover Strategy

---

## 📊 Cluster Status Dashboard

|    Node    | Role           | IP Address       |     State     | Services                 | Storage           |
| :--------: | -------------- | ---------------- | :-----------: | ------------------------ | ----------------- |
| **Node 1** | 👑 **Primary** | `80.225.254.249` | 🟢 **Online** | API + MongoDB (Primary)  | 50GB Block Volume |
| **Node 2** | 🔄 **Replica** | `80.225.207.71`  | 🟢 **Online** | API (Connects to Node 1) | Boot Volume       |
| **Node 3** | 🚀 **Scale**   | _Pending_        | ⚪ _Offline_  | API Only                 | -                 |
| **Node 4** | 🗄️ **DB Host** | _Pending_        | ⚪ _Offline_  | Dedicated MongoDB        | 50GB Block Volume |
| **Node 5** | 🛡️ **Backup**  | _Pending_        | ⚪ _Offline_  | MongoDB Replica          | Boot Volume       |
| **Node 6** | 📡 **Monitor** | _Pending_        | ⚪ _Offline_  | Uptime Kuma              | Boot Volume       |

---

## 🏗️ System Architecture

```mermaid
graph TD
    User((👤 Users)) -->|HTTPS| CF[☁️ Cloudflare Pages\nFrontend Hosting]
    CF -->|API Requests| LB[⚡ Cloudflare Worker\nLoad Balancer]

    subgraph Oracle Cloud Region [🇮🇳 AP-MUMBAI-1]

        subgraph "Deployment Phase 1 (Active)"
            LB -->|Traffic| N1[🖥️ Node 1\nPrimary API]
            LB -->|Traffic| N2[🖥️ Node 2\nSecondary API]

            N1 <-->|Read/Write| DB1[(🍃 MongoDB\nLocal Storage)]
            N2 -->|Connect| DB1
        end

        subgraph "Future Phases"
            LB -.->|Traffic| N3[🖥️ Node 3\nScale API]
            DB1 -.->|Migrate| DB4[(🍃 Dedicated DB\nNode 4)]
            DB4 -.->|Replica Sync| DB5[(🍃 DB Replica\nNode 5)]
            Monitor[📡 Node 6\nMonitoring] -.->|Check| N1 & N2 & N3 & DB4 & DB5
        end
    end

    style N1 fill:#00ba55,stroke:#fff,stroke-width:2px
    style N2 fill:#00ba55,stroke:#fff,stroke-width:2px
    style DB1 fill:#00ba55,stroke:#fff,stroke-width:2px
    style CF fill:#f48024,stroke:#fff
    style LB fill:#f48024,stroke:#fff

    style N3 fill:#444,stroke:#888,stroke-dasharray: 5 5
    style DB4 fill:#444,stroke:#888,stroke-dasharray: 5 5
    style DB5 fill:#444,stroke:#888,stroke-dasharray: 5 5
    style Monitor fill:#444,stroke:#888,stroke-dasharray: 5 5
```

---

## ✅ PHASE 1: Foundation (Completed)

**Objective**: Establish the core infrastructure with 2 nodes and a centralized database.

- [x] **Node 1 Setup**: Configured as Primary API Server.
- [x] **DB Configuration**: Installed MongoDB 7.0 locally on Node 1 (Performance optimized).
- [x] **Node 2 Setup**: Launched and configured as Secondary API Server.
- [x] **Networking**: Configured VCN/Ingress rules to allow internal traffic (Port 27017, 5000).
- [x] **Egress Fix**: Allowed detailed outgoing traffic for updates and communication.
- [x] **Connectivity**: Verified Node 2 connects to Node 1's database successfully.

> **Current State**: Application is fully functional and load-balanced between 2 servers.

---

## ✅ PHASE 2: Edge Integration (Completed)

**Objective**: Global content delivery and intelligent routing.

- [x] **Frontend Build**: React application compiled for production.
- [x] **CDN Deployment**: Deployed to **Cloudflare Pages** for sub-second global loading.
- [x] **Load Balancing**: **Cloudflare Worker** deployed to distribute API traffic.
- [x] **Domain Routing**: Configured DNS records for `hr.yourcompany.com`.

---

## ⏳ PHASE 3: Scaling (Next Steps)

**Assignee**: Team Member 1 (New Oracle Account)

**Objective**: Isolate the database to a dedicated server for maximum performance.

1.  **Provision Hardware**
    - Create **Node 3** (API) and **Node 4** (Database) on new account.
2.  **Database Migration**
    - Install MongoDB on **Node 4**.
    - Migrate data from Node 1 to Node 4.
    - Update all API nodes (1, 2, 3) to point to Node 4.
3.  **Scale API**
    - Add Node 3 IP to Cloudflare Worker load balancer list.

---

## ⏳ PHASE 4: High Availability

**Assignee**: Team Member 2 (New Oracle Account)

**Objective**: Zero-downtime redundancy and professional monitoring.

1.  **Replica Set**
    - Setup **Node 5** as MongoDB Secondary.
    - Configure MongoDB Replica Set (`rs.initiate()`) between Node 4 and Node 5.
    - _Benefit_: If Node 4 crashes, Node 5 takes over automatically.
2.  **Monitoring Center**
    - Install **Uptime Kuma** on **Node 6**.
    - Configure 24/7 alerts for all APIs and Database status.

---

## 💡 Failover Strategy

| Failure Scenario        | Impact                | Auto-Recovery? | Manual Action Required             |
| ----------------------- | --------------------- | :------------: | ---------------------------------- |
| **Node 1/2 Crashes**    | 📉 Capacity drops 33% |   ✅ **Yes**   | None (LB routes to healthy nodes)  |
| **Frontend Down**       | 🚫 User access lost   |   ✅ **Yes**   | None (Cloudflare Global Network)   |
| **Node 4 (DB) Crashes** | ⚠️ Database Offline   |   ✅ **Yes**   | **(Phase 4)** Replica Set failover |
| **Region Outage**       | ❌ Total Down         |   ❌ **No**    | Disaster Recovery Protocol         |

---

## 🛠️ Quick Reference Commands

**SSH Access**

```bash
# Node 1
ssh -i <your-key-file> ubuntu@80.225.254.249

# Node 2
ssh -i node2-ssh-key.key ubuntu@80.225.207.71
```

**Check Logs**

```bash
pm2 logs hr-api
```

**Restart Services**

```bash
pm2 restart hr-api
```
