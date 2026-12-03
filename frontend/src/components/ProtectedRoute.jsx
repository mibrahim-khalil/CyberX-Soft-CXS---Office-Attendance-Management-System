import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="w-10 h-10 border-4 border-[#0c2443] border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-slate-500 text-xs font-semibold">Verifying session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && Array.isArray(roles) && roles.length > 0) {
    const userRole = String(user.role || '').toLowerCase().trim();
    const allowedRoles = roles.map((r) => String(r).toLowerCase().trim());

    if (!allowedRoles.includes(userRole)) {
      if (userRole === 'employee') {
        return <Navigate to="/portal" replace />;
      }
      return <Navigate to="/" replace />;
    }
  }

  return children;
}