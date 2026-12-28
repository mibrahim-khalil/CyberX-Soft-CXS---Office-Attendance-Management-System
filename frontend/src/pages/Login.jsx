import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  ArrowRight
} from 'lucide-react';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setError('Please enter your username/email and password.');
      return;
    }

    try {
      setLoading(true);
      const user = await login(cleanId, password);

      const role = String(user?.role || '').toLowerCase();
      if (role === 'admin') {
        navigate('/', { replace: true });
      } else if (role === 'employee') {
        navigate('/portal', { replace: true });
      } else {
        navigate('/monitoring', { replace: true });
      }
    } catch (err) {
      console.error('Login submit error:', err);
      setError(
        err.response?.data?.message ||
        err.message ||
        'Authentication failed. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex bg-[#f8fafc]"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
    >
      {/* ================= LEFT BRAND HERO PANEL ================= */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-[#06182e] via-[#0c2443] to-[#123866] p-12 xl:p-16 flex-col justify-between items-center overflow-hidden text-white select-none">
        
        {/* Soft Ambient Radial Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[580px] h-[580px] rounded-full bg-sky-500/15 blur-[140px] pointer-events-none"></div>

        {/* Top spacer */}
        <div className="relative z-10 h-4"></div>

        {/* CENTERED HERO CONTENT */}
        <div className="relative z-10 max-w-lg w-full flex flex-col items-center text-center my-auto">
          
          {/* Logo Card */}
          <div className="mb-8 p-3.5 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/15 shadow-2xl shadow-black/30 hover:scale-105 transition-transform duration-300">
            <img
              src="/logo.png"
              alt="MediaBuzz Global"
              className="h-16 xl:h-20 w-auto object-contain rounded-2xl drop-shadow-md"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-5xl xl:text-[3.5rem] font-black uppercase text-white tracking-tight leading-[1.08] drop-shadow-sm">
            ATTENDANCE<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-sky-200 to-white">
              CONSOLE
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-5 text-sky-100/80 text-sm xl:text-base font-normal leading-relaxed max-w-md mx-auto">
            Manage attendance, monitor real-time workforce presence, track breaks down to the second, and view staff reports — all in one centralized console.
          </p>

          {/* Frosted Badges */}
          <div className="mt-8 flex items-center justify-center gap-3.5 text-xs text-sky-200/90 font-semibold flex-wrap">
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-[#159c46] shadow-sm shadow-emerald-400/50"></span>
              <span>PKT (Asia/Karachi)</span>
            </div>
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-sky-400 shadow-sm shadow-sky-400/50"></span>
              <span>WiFi Restricted</span>
            </div>
          </div>
        </div>

        {/* Tagline Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-sky-200/60 border-t border-white/10 pt-6 w-full max-w-lg mx-auto">
          <span className="font-semibold tracking-wider">MEDIABUZZ GLOBAL</span>
          <span className="tracking-widest text-[#159c46] font-bold">DIGITAL EXCELLENCE</span>
        </div>
      </div>

      {/* ================= RIGHT SIGN-IN FORM PANEL ================= */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 md:p-14 relative bg-[#f8fafc]">
        <div className="w-full max-w-[440px]">

          {/* Mobile Header (Only on mobile) */}
          <div className="lg:hidden mb-8 text-center flex flex-col items-center">
            <img src="/logo.png" alt="MediaBuzz Global" className="h-12 w-auto object-contain mb-2" />
            <p className="text-xs text-slate-500 font-medium">MediaBuzz Global Attendance Portal</p>
          </div>

          {/* Premium Sign-in Card */}
          <div className="bg-white rounded-[2rem] p-8 sm:p-10 border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.08)]">
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#081a30] tracking-tight">
                Sign in
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 font-medium mt-1.5 leading-relaxed">
                Use your MediaBuzz Global account credentials to continue.
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            {/* Form Fields */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2 tracking-wide">
                  Username or Email
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-4 text-slate-400 pointer-events-none">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. name@mediabuzz.com or username"
                    autoComplete="username"
                    required
                    className="w-full pl-11 pr-4 py-3.5 bg-[#f1f5fa] hover:bg-[#eaf1f8] focus:bg-white border border-[#d8e3ef] focus:border-[#0c2443] rounded-2xl text-xs sm:text-sm font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-4 focus:ring-sky-500/10 transition-all duration-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2 tracking-wide">
                  Password
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-4 text-slate-400 pointer-events-none">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full pl-11 pr-11 py-3.5 bg-[#f1f5fa] hover:bg-[#eaf1f8] focus:bg-white border border-[#d8e3ef] focus:border-[#0c2443] rounded-2xl text-xs sm:text-sm font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-4 focus:ring-sky-500/10 transition-all duration-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-slate-400 hover:text-slate-600 transition p-1"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 px-6 rounded-2xl bg-[#0c2443] hover:bg-[#07192e] active:scale-[0.99] text-white font-extrabold text-sm shadow-lg shadow-[#0c2443]/20 hover:shadow-xl transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                {!loading && <ArrowRight className="w-4 h-4 text-sky-400" />}
              </button>
            </form>

            <div className="mt-8 pt-5 border-t border-slate-100 text-center">
              <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Protected area • Access restricted to authorized personnel.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}