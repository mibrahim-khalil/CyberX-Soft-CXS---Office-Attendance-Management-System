import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500 text-sm">
        <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-2"></div>
        Loading account...
      </div>
    );
  }

  // Not logged in -> Go to Login
  if (!user) return <Navigate to="/login" replace />;

  // User does not have permission for this route -> Send to their proper home
  if (roles && !roles.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/" replace />;
    if (user.role === 'employee') return <Navigate to="/portal" replace />;
    return <Navigate to="/monitoring" replace />;
  }

  return children;
}