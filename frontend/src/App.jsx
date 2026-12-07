import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';

import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Employees from './pages/Employees.jsx';
import DailyAttendance from './pages/DailyAttendance.jsx';
import Reports from './pages/Reports.jsx';
import Monitoring from './pages/MonitoringDashboard.jsx';
import Users from './pages/UserManagement.jsx';
import Settings from './pages/Settings.jsx';
import EmployeePortal from './pages/EmployeePortal.jsx';
import EmployeeCalendar from './pages/EmployeeCalendar.jsx';
import Tasks from './pages/Tasks.jsx';
import AdminWorkTracking from './pages/AdminWorkTracking.jsx'; // <-- Added Admin Oversight Journal

function Root() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-[#0c2443] border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-slate-500 text-xs font-semibold">Loading portal...</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  const role = String(user.role || '').toLowerCase();
  if (role === 'admin') return <Navigate to="/" replace />;
  if (role === 'employee') return <Navigate to="/portal" replace />;
  return <Navigate to="/monitoring" replace />;
}

function Wrap({ children }) {
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Admin Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute roles={['admin']}>
                <Wrap>
                  <Dashboard />
                </Wrap>
              </ProtectedRoute>
            }
          />
          <Route
            path="/employees"
            element={
              <ProtectedRoute roles={['admin']}>
                <Wrap>
                  <Employees />
                </Wrap>
              </ProtectedRoute>
            }
          />
          <Route
            path="/attendance"
            element={
              <ProtectedRoute roles={['admin']}>
                <Wrap>
                  <DailyAttendance />
                </Wrap>
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute roles={['admin']}>
                <Wrap>
                  <Users />
                </Wrap>
              </ProtectedRoute>
            }
          />

          {/* Unified Work & Task Management Route (Admin + Employee) */}
          <Route
            path="/tasks"
            element={
              <ProtectedRoute roles={['admin', 'incharge', 'manager', 'employee']}>
                <Wrap>
                  <Tasks />
                </Wrap>
              </ProtectedRoute>
            }
          />

          {/* Confidential Admin-Only Work Oversight & Evaluation Journal */}
          <Route
            path="/admin/work-tracking"
            element={
              <ProtectedRoute roles={['admin', 'incharge', 'manager']}>
                <Wrap>
                  <AdminWorkTracking />
                </Wrap>
              </ProtectedRoute>
            }
          />

          {/* Reports */}
          <Route
            path="/reports"
            element={
              <ProtectedRoute roles={['admin', 'incharge', 'manager']}>
                <Wrap>
                  <Reports />
                </Wrap>
              </ProtectedRoute>
            }
          />

          {/* Office Monitoring */}
          <Route
            path="/monitoring"
            element={
              <ProtectedRoute roles={['incharge', 'admin', 'manager']}>
                <Wrap>
                  <Monitoring />
                </Wrap>
              </ProtectedRoute>
            }
          />

          {/* Employee Mobile Punch Portal */}
          <Route
            path="/portal"
            element={
              <ProtectedRoute roles={['employee', 'admin', 'incharge']}>
                <Wrap>
                  <EmployeePortal />
                </Wrap>
              </ProtectedRoute>
            }
          />

          {/* Employee Calendar View */}
          <Route
            path="/my-calendar"
            element={
              <ProtectedRoute roles={['employee', 'admin', 'incharge']}>
                <Wrap>
                  <EmployeeCalendar />
                </Wrap>
              </ProtectedRoute>
            }
          />

          {/* Settings */}
          <Route
            path="/settings"
            element={
              <ProtectedRoute roles={['admin', 'incharge', 'employee']}>
                <Wrap>
                  <Settings />
                </Wrap>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Root />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}