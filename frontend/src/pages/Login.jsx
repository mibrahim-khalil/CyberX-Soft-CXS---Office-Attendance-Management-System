import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle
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

    if (!identifier.trim() || !password) {
      setError('Please enter your username/email and password.');
      return;
    }

    try {
      setLoading(true);
      const user = await login(identifier.trim(), password);

      if (user.role === 'admin') {
        navigate('/', { replace: true });
      } else if (user.role === 'employee') {
        navigate('/portal', { replace: true });
      } else {
        navigate('/monitoring', { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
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
      {/* ================= LEFT BRAND HERO PANEL (Desktop) ================= */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-[#081e3a] via-[#0d2a4e] to-[#12396b] p-12 xl:p-16 flex-col justify-between overflow-hidden text-white select-none">
        
        {/* Soft Ambient Radial Glow */}
        <div className="absolute top-1/2 right-0 translate-x-1/3 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-sky-400/15 blur-[120px] pointer-events-none"></div>

        {/* Top spacer */}
        <div className="relative z-10 h-6"></div>

        {/* HERO CONTENT */}
        <div className="relative z-10 max-w-xl my-auto">
          {/* Logo Badge */}
          <div className="mb-8 inline-flex items-center gap-3 bg-white px-4 py-2.5 rounded-2xl shadow-xl shadow-blue-950/40">
            <img
              src="/logo.png"
              alt="CyberX Soft"
              className="h-8 w-auto object-contain"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <div className="border-l border-slate-200 pl-3">
              <p className="text-[12px] font-black tracking-wider text-[#164284] uppercase leading-none">
                CyberX Soft
              </p>
              <p className="text-[9px] font-bold text-slate-400 tracking-widest uppercase mt-0.5">
                Ideas to Excellence
              </p>
            </div>
          </div>

          {/* Display Heading — Formatted in Plus Jakarta Sans */}
          <h1 className="text-4xl sm:text-5xl xl:text-[3.6rem] font-extrabold uppercase text-white tracking-tight leading-[1.08] drop-shadow-sm">
            ATTENDANCE<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-sky-200 to-white">
              CONSOLE
            </span>
          </h1>

          {/* Subtext description */}
          <p className="mt-5 text-sky-100/80 text-sm xl:text-base font-normal leading-relaxed max-w-md">
            Manage attendance, monitor real-time activity, track breaks down to the second, and view staff reports — all in one place.
          </p>

          {/* Status Badges */}
          <div className="mt-8 flex items-center gap-6 text-xs text-sky-200/80 font-medium">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#159c46] shadow-sm shadow-emerald-400/50"></span>
              <span>PKT (Asia/Karachi)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-300"></span>
              <span>WiFi Restricted</span>
            </div>
          </div>
        </div>

        {/* Bottom Tagline Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-sky-200/60 border-t border-white/10 pt-6">
          <span className="font-semibold tracking-wide">CYBERX SOFT (PVT) LTD</span>
          <span className="tracking-widest text-[#159c46] font-bold">IDEAS TO EXCELLENCE</span>
        </div>
      </div>

      {/* ================= RIGHT SIGN-IN FORM PANEL ================= */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 md:p-14 relative bg-[#f8fafc]">
        <div className="w-full max-w-[430px]">

          {/* Mobile Header (Only visible on small screens) */}
          <div className="lg:hidden mb-8 text-center flex flex-col items-center">
            <img src="/logo.png" alt="CyberX Soft" className="h-12 w-auto object-contain mb-2" />
            <p className="text-xs text-slate-500 font-medium">Office Attendance Management</p>
          </div>

          {/* Sign-in Card */}
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200/80 shadow-xl shadow-slate-200/50">
            {/* Header */}
            <div className="mb-7">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0d2a4a] tracking-tight">
                Sign in
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-snug">
                Use your CyberX Soft account credentials to continue.
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            {/* Form Fields */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Username or Email Input */}
              <div>
                <label className="block text-xs font-semibold text-[#0d2a4a] mb-2 tracking-wide">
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
                    placeholder="username"
                    autoComplete="username"
                    required
                    className="w-full pl-11 pr-4 py-3.5 bg-[#edf3fa] hover:bg-[#e6eff8] focus:bg-white border border-[#d6e3f2] focus:border-[#0d2a4a] rounded-2xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 transition-all"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <label className="block text-xs font-semibold text-[#0d2a4a] mb-2 tracking-wide">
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
                    placeholder="******"
                    autoComplete="current-password"
                    required
                    className="w-full pl-11 pr-11 py-3.5 bg-[#edf3fa] hover:bg-[#e6eff8] focus:bg-white border border-[#d6e3f2] focus:border-[#0d2a4a] rounded-2xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-slate-400 hover:text-slate-600 transition"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 px-6 rounded-2xl bg-[#0d2a4a] hover:bg-[#07192e] active:scale-[0.99] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Sign in'}
              </button>
            </form>

            {/* Bottom Security Note */}
            <div className="mt-7 pt-5 border-t border-slate-100 text-center">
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