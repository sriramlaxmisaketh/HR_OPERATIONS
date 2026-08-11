# 🏢 HR Management System

![Deployment Status](https://img.shields.io/badge/Deployment-Live-success?style=for-the-badge&logo=oracle)
![Stack](https://img.shields.io/badge/Stack-MERN-blue?style=for-the-badge&logo=react)
![Infrastructure](https://img.shields.io/badge/Infra-Oracle_Cloud_%2B_Cloudflare-orange?style=for-the-badge)

A robust, enterprise-grade Human Resources Management System deployed on a high-availability Oracle Cloud cluster.

## 🚀 Deployment Status (Production)

The application is currently live and running on a **Secure 2-Node Cluster**.

| Component              | Status         | Details                                     |
| ---------------------- | -------------- | ------------------------------------------- |
| **Frontend**           | 🟢 **Online**  | Hosted on **Cloudflare Pages** (Global CDN) |
| **API Load Balancer**  | 🟢 **Online**  | **Cloudflare Worker** (Smart Routing)       |
| **Node 1 (Primary)**   | 🟢 **Online**  | Oracle Cloud Ampere (`80.225.254.249`)      |
| **Node 2 (Secondary)** | 🟢 **Online**  | Oracle Cloud Micro (`80.225.207.71`)        |
| **Database**           | 🔒 **Secured** | **MongoDB 7.0** (Auth Enabled, Local)       |

> **Last Major Update**: **Security Hardening Completed** on Jan 31, 2026.
> _Removed hardcoded secrets, enabled DB authentication, and secured scripts._

---

## 🛠️ Tech Stack & Architecture

### Core

- **Frontend**: React.js (Vite)
- **Backend**: Node.js + Express
- **Database**: MongoDB 7.0 (Local Replica Ready)

### Infrastructure

- **Cloud Provider**: Oracle Cloud Infrastructure (OCI)
- **Frontend Hosting**: Cloudflare Pages
- **Load Balancing**: Cloudflare Workers
- **Process Management**: PM2

---

## 📂 Documentation

- [📜 Deployment Master Plan](docs/DEPLOYMENT_PLAN.md) - Detailed 6-Node scaling roadmap.
- [🔧 MongoDB Setup Guide](docs/MONGODB_SETUP_GUIDE.md) - How we migrated to local DB.

---

## ⚡ Quick Start (Local Development)

### 1. Clone & Install

```bash
git clone https://github.com/SonathiTharun/HR-Application.git
cd HR-Application

# Install Backend
cd server && npm install

# Install Frontend
cd ../client && npm install
```

### 2. Configure Environment

Create `.env` in `server/` directory:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/hr_app
JWT_SECRET=your_secret_key
CLOUDINARY_CLOUD_NAME=...
```

### 3. Run

```bash
# Backend
cd server && npm run dev

# Frontend
cd client && npm run dev
```

---

## 👥 Contributors

- **Sonathi Tharun** - Lead Developer & DevOps

---

_© 2026 GNITC. All Rights Reserved._
# HR_OPERATIONS
