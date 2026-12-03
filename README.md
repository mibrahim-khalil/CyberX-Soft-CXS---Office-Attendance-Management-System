# CyberX Soft (CXS) — Office Attendance Management System

A modern, responsive, and full-featured office attendance portal designed for real-time check-in/out, accurate break duration tracking down to the second, shift analytics, and office network (WiFi) security verification.

---

## 🌟 Key Features

### 👤 Role-Based Access Control
- **Admin**: Full access to dashboard metrics, staff directory, bulk attendance editor, live monitoring, reports, user management, and network security settings.
- **Office In-charge**: Access to real-time office floor monitoring and detailed monthly reports.
- **Employee**: Dedicated mobile-responsive punch terminal for check-in/out, coffee/lunch break logging, and an interactive personal attendance history calendar.

### ⚡ Attendance & Shift Management
- **Live Punch Terminal**: Punch in/out and track multiple break sessions with real-time PKT (Asia/Karachi) timestamps.
- **Office WiFi / IP Verification**: Restrict employee punching to verified office network IP addresses.
- **Accurate Duration Tracking**: Gross vs. Net working hours automatically calculated minus break durations.
- **Custom Modern Pickers**: Integrated custom popover date and time pickers with exact minute selection.
- **Analytics & Reports**: Monthly summary stats, turnout rates, shift exceptions (absent/late), and exportable attendance reports.
- **Responsive UI**: Custom SIRA design system built on Tailwind CSS with Plus Jakarta Sans typography.

---

## 🛠️ Tech Stack

- **Frontend**: React (Vite), Tailwind CSS, Lucide React Icons, Axios, React Router DOM
- **Backend**: Node.js, Express.js, MongoDB (Mongoose), JSON Web Tokens (JWT), CORS
- **Timezone**: Configured for Pakistan Standard Time (PKT / `Asia/Karachi`)

---

## 📁 Project Structure

```text
├── backend/
│   ├── config/          # Database connection
│   ├── controllers/     # Route logic (auth, attendance, punch, etc.)
│   ├── middleware/      # JWT authentication and role authorization
│   ├── models/          # MongoDB schemas
│   ├── routes/          # Express API route endpoints
│   ├── app.js           # Express app setup and middleware
│   ├── server.js        # Entry point for backend server
│   └── package.json
│
├── frontend/
│   ├── public/          # Static assets (logo.png, etc.)
│   ├── src/
│   │   ├── api/         # Central Axios client instance
│   │   ├── components/  # Layout, StatCard, Custom Pickers, ProtectedRoute
│   │   ├── context/     # AuthContext (login state and token handling)
│   │   ├── pages/       # Dashboard, Portal, Calendar, Reports, Settings, etc.
│   │   ├── App.jsx      # Route definitions
│   │   └── main.jsx
│   └── package.json
│
├── .gitignore           # Git ignore rules for node_modules and .env
└── README.md
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18.x or higher)
- MongoDB (Local or MongoDB Atlas cluster)

### 2. Backend Setup

Navigate to the backend folder:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the `backend/` folder:

```ini
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/office_attendance
JWT_SECRET=your_super_secret_jwt_key
CLIENT_URL=http://localhost:5173
```

Start the backend server:

```bash
npm run dev
```

Backend runs on `http://localhost:5000`

### 3. Frontend Setup

Open a new terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the `frontend/` folder:

```ini
VITE_API_URL=http://localhost:5000/api
```

Start the Vite development server:

```bash
npm run dev
```

Frontend runs on `http://localhost:5173`

---

## 🔒 Security & Environment Variables

| Variable | Description | Location |
| :--- | :--- | :--- |
| `PORT` | Port number for the Express server (default: 5000) | `backend/.env` |
| `MONGO_URI` | MongoDB connection string | `backend/.env` |
| `JWT_SECRET` | Secret key used for signing authentication tokens | `backend/.env` |
| `CLIENT_URL` | Allowed origin for CORS in production | `backend/.env` |
| `VITE_API_URL` | Backend API base URL for Axios | `frontend/.env` |

---

## 📦 Production Build

To create an optimized production build of the frontend:

```bash
cd frontend
npm run build
```

The compiled output will be generated in the `frontend/dist/` directory.

---

## 📄 License

This project is proprietary and built for **CyberX Soft (Pvt) Ltd** — Ideas to Excellence.