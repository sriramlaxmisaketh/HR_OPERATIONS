# HR Application

A comprehensive Human Resources Management System built with React and Node.js.

## Features

- 👥 **Employee Management** - Create, update, and manage employee records
- 📊 **Appraisal System** - Teaching and research appraisal workflows
- 🏢 **Hierarchy Management** - Organizational structure with reporting hierarchy
- 🔐 **Role-Based Access** - HR, HOD, and Employee access levels
- 📧 **Email Notifications** - Automated email alerts

## Tech Stack

| Layer    | Technology        |
| -------- | ----------------- |
| Frontend | React.js          |
| Backend  | Node.js + Express |
| Database | MongoDB           |
| Styling  | CSS               |

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB
- npm or yarn

### Installation

1. Clone the repository

```bash
git clone https://github.com/SonathiTharun/HR-Application.git
cd HR-Application
```

2. Install server dependencies

```bash
cd server
npm install
```

3. Install client dependencies

```bash
cd ../client
npm install
```

4. Set up environment variables (create `.env` in server folder)

5. Run the application

```bash
# Terminal 1 - Start server
cd server
npm start

# Terminal 2 - Start client
cd client
npm run dev
```

## Project Structure

```
HR-Application/
├── client/          # React frontend
│   ├── src/
│   │   ├── components/
│   │   └── pages/
├── server/          # Node.js backend
│   ├── controllers/
│   ├── models/
│   └── routes/
└── docs/            # Documentation
```

## License

This project is proprietary software for GNITC.
