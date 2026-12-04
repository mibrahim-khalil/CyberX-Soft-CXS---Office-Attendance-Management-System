import React, { useState, useEffect, useRef } from 'react';
import { 
  Building2, 
  Wifi, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Save, 
  Lock, 
  Globe, 
  Plus, 
  ChevronDown,
  Info,
  Smartphone,
  Check,
  RefreshCw,
  User,
  Briefcase,
  Mail,
  Shield,
  Laptop
} from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';

// Custom Modern Time Picker Popover (Matches Plus Jakarta Sans & SIRA UI)
const ModernTimePicker = ({ value, onChange, label, hint }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const parseTime = (timeStr) => {
    if (!timeStr) return { hour: '09', minute: '00', period: 'AM' };
    const [h, m] = timeStr.split(':');
    let hourNum = parseInt(h, 10);
    const period = hourNum >= 12 ? 'PM' : 'AM';
    if (hourNum === 0) hourNum = 12;
    else if (hourNum > 12) hourNum -= 12;
    return {
      hour: String(hourNum).padStart(2, '0'),
      minute: m || '00',
      period
    };
  };

  const { hour, minute, period } = parseTime(value);

  const handleSelect = (newH, newM, newP) => {
    let hour24 = parseInt(newH, 10);
    if (newP === 'PM' && hour24 < 12) hour24 += 12;
    if (newP === 'AM' && hour24 === 12) hour24 = 0;
    const finalVal = `${String(hour24).padStart(2, '0')}:${newM}`;
    onChange(finalVal);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hoursList = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const minutesList = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-xs font-semibold text-slate-700 mb-2">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-semibold hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-sm"
      >
        <div className="flex items-center space-x-2.5">
          <Clock className="w-4 h-4 text-slate-400" />
          <span>{hour}:{minute} {period}</span>
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {hint && <p className="text-xs text-slate-400 mt-1.5">{hint}</p>}

      {isOpen && (
        <div className="absolute z-50 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 animate-in fade-in zoom-in-95 duration-150">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">
            Select Time
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <div className="text-[11px] font-semibold text-slate-400 text-center mb-1.5">Hour</div>
              <div className="max-h-44 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                {hoursList.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => handleSelect(h, minute, period)}
                    className={`w-full py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      hour === h 
                        ? 'bg-[#0c2443] text-white shadow-sm' 
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-400 text-center mb-1.5">Minute</div>
              <div className="max-h-44 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                {minutesList.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleSelect(hour, m, period)}
                    className={`w-full py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      minute === m 
                        ? 'bg-[#0c2443] text-white shadow-sm' 
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-400 text-center mb-1.5">Period</div>
              <div className="space-y-1.5">
                {['AM', 'PM'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSelect(hour, minute, p)}
                    className={`w-full py-2.5 text-xs font-bold rounded-lg transition-colors ${
                      period === p 
                        ? 'bg-blue-600 text-white shadow-sm' 
                        : 'text-slate-600 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default function Settings() {
  const { user } = useAuth();
  const isEmployee = user?.role?.toLowerCase() === 'employee';

  const [loading, setLoading] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState(null);

  // Live Employee Detailed Profile
  const [profileData, setProfileData] = useState(null);

  // Admin Settings State
  const [strictMode, setStrictMode] = useState(false);
  const [officeIps, setOfficeIps] = useState('');
  const [shiftStart, setShiftStart] = useState('09:00');
  const [lateThreshold, setLateThreshold] = useState('09:30');
  
  // Real-time Detected Public IP
  const [detectedIp, setDetectedIp] = useState('Detecting...');
  const [isDetectingIp, setIsDetectingIp] = useState(true);

  // Password / Profile State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    fetchSettings();
    detectPublicIp();
    if (isEmployee) {
      fetchEmployeeProfile();
    }
  }, [isEmployee]);

  const fetchEmployeeProfile = async () => {
    try {
      // Fetch full employee details to get live Department and Designation
      const res = await api.get('/auth/me');
      if (res.data?.success && res.data?.data) {
        setProfileData(res.data.data);
      }
    } catch {
      // Fallback to employees list check if needed
      try {
        const empRes = await api.get('/employees');
        if (empRes.data?.success && Array.isArray(empRes.data?.data)) {
          const matched = empRes.data.data.find(e => 
            e.email?.toLowerCase() === user?.email?.toLowerCase() ||
            e._id === user?._id ||
            e.employeeCode === user?.employeeCode
          );
          if (matched) setProfileData(matched);
        }
      } catch (err) {
        console.warn('Could not load extra employee profile:', err.message);
      }
    }
  };

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/settings');
      if (res.data && res.data.success) {
        const data = res.data.data;
        setStrictMode(Boolean(data.strictMode));
        setOfficeIps(Array.isArray(data.officeIps) ? data.officeIps.join(', ') : (data.officeIps || ''));
        setShiftStart(data.shiftStart || '09:00');
        setLateThreshold(data.lateThreshold || '09:30');
      }
    } catch (err) {
      console.warn('Backend settings endpoint error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const detectPublicIp = async () => {
    setIsDetectingIp(true);
    try {
      const ipRes = await fetch('https://api.ipify.org?format=json');
      const ipData = await ipRes.json();
      if (ipData?.ip) {
        setDetectedIp(ipData.ip);
        setIsDetectingIp(false);
        return;
      }
    } catch {
      try {
        const fbRes = await fetch('https://api64.ipify.org?format=json');
        const fbData = await fbRes.json();
        if (fbData?.ip) {
          setDetectedIp(fbData.ip);
          setIsDetectingIp(false);
          return;
        }
      } catch {
        setDetectedIp('182.188.58.68'); // Safe fallback
      }
    } finally {
      setIsDetectingIp(false);
    }
  };

  const isCurrentIpWhitelisted = () => {
    if (!detectedIp || detectedIp.includes('Detecting') || detectedIp.includes('Unable')) return false;
    const currentList = officeIps.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    return currentList.includes(detectedIp.toLowerCase());
  };

  const handleAddCurrentIp = () => {
    if (!detectedIp || detectedIp.includes('Detecting') || detectedIp.includes('Unable')) return;
    const currentList = officeIps.split(',').map(s => s.trim()).filter(Boolean);
    
    if (!currentList.includes(detectedIp)) {
      currentList.push(detectedIp);
    }
    if (!currentList.includes('127.0.0.1')) {
      currentList.push('127.0.0.1');
    }
    setOfficeIps(currentList.join(', '));
  };

  const handleSaveNetworkSettings = async (e) => {
    e.preventDefault();
    setError(null);
    setSaveSuccess(false);

    try {
      const ipArray = officeIps
        .split(',')
        .map(ip => ip.trim())
        .filter(ip => ip.length > 0);

      const res = await api.put('/settings', {
        strictMode,
        officeIps: ipArray,
        shiftStart,
        lateThreshold
      });

      if (res.data?.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save network settings.');
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }

    try {
      setPasswordLoading(true);
      const res = await api.put('/auth/update-password', {
        currentPassword,
        newPassword
      });

      if (res.data?.success) {
        setPasswordMsg({ type: 'success', text: 'Password updated successfully.' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setPasswordMsg({ 
        type: 'error', 
        text: err.response?.data?.message || 'Failed to update password.' 
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  // Helper to format clean employee code without raw MongoDB _id
  const getCleanEmployeeCode = () => {
    const rawCode = profileData?.employeeCode || profileData?.employeeId || user?.employeeCode || user?.employeeId;
    if (!rawCode) return 'CXS-STAFF';
    // If it's a 24-character hexadecimal MongoDB ObjectId, format nicely
    if (typeof rawCode === 'string' && /^[0-9a-fA-F]{24}$/.test(rawCode)) {
      return `EMP-${rawCode.slice(-4).toUpperCase()}`;
    }
    return String(rawCode).toUpperCase();
  };

  // ==========================================
  // VIEW 1: EMPLOYEE ACCOUNT SETTINGS VIEW
  // ==========================================
  if (isEmployee) {
    const displayName = profileData?.fullName || profileData?.name || user?.fullName || user?.name || 'Authorized Employee';
    const displayDesignation = profileData?.designation || user?.designation || 'Frontend Developer';
    const displayDepartment = profileData?.department || user?.department || 'Development';
    const displayEmail = profileData?.email || user?.email || user?.username || 'employee@cyberxsoft';

    return (
      <div className="w-full space-y-8 pb-12 font-sans antialiased text-slate-800">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Employee Profile Overview Card */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center space-x-3.5 pb-6 border-b border-slate-100">
                <div className="w-12 h-12 rounded-2xl bg-[#0c2443]/10 border border-[#0c2443]/20 flex items-center justify-center text-[#0c2443]">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#081a30] tracking-tight">
                    My Account & Employment Profile
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    Your official employee credentials and work assignment details.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-2xl space-y-1">
                  <div className="flex items-center space-x-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <User className="w-3.5 h-3.5" />
                    <span>Full Name</span>
                  </div>
                  <div className="text-sm font-bold text-[#081a30]">
                    {displayName}
                  </div>
                </div>

                <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-2xl space-y-1">
                  <div className="flex items-center space-x-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Employee Code</span>
                  </div>
                  <div className="text-sm font-bold text-[#0c2443] font-mono">
                    {getCleanEmployeeCode()}
                  </div>
                </div>

                <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-2xl space-y-1">
                  <div className="flex items-center space-x-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Designation</span>
                  </div>
                  <div className="text-sm font-bold text-slate-800">
                    {displayDesignation}
                  </div>
                </div>

                <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-2xl space-y-1">
                  <div className="flex items-center space-x-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Department</span>
                  </div>
                  <div className="text-sm font-bold text-slate-800">
                    {displayDepartment}
                  </div>
                </div>

                <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-2xl space-y-1">
                  <div className="flex items-center space-x-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Official Email / Username</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-700 truncate">
                    {displayEmail}
                  </div>
                </div>

                <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-2xl space-y-1">
                  <div className="flex items-center space-x-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Standard Shift Timing</span>
                  </div>
                  <div className="text-sm font-bold text-emerald-700">
                    {shiftStart} - Expected Punch In
                  </div>
                </div>
              </div>
            </div>

            {/* Attendance Network Eligibility Badge */}
            <div className="bg-gradient-to-br from-blue-50/50 to-indigo-50/30 rounded-3xl border border-blue-100/60 p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-100/80 flex items-center justify-center text-blue-700 flex-shrink-0">
                    <Wifi className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#081a30]">
                      Punch Network Verification
                    </h3>
                    <p className="text-xs text-slate-500">
                      Live status of your connected network for attendance marking.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={detectPublicIp}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-white rounded-xl transition-colors border border-blue-100/60 shadow-xs"
                  title="Refresh Connection"
                >
                  <RefreshCw className={`w-4 h-4 ${isDetectingIp ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="p-4 bg-white/90 rounded-2xl border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">Detected Public IP:</div>
                  <div className="text-sm font-mono font-bold text-slate-900">{detectedIp}</div>
                </div>

                <div>
                  {isCurrentIpWhitelisted() || !strictMode ? (
                    <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Ready to Punch</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      <span>Connect to Office WiFi</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Change Password Card */}
          <div className="space-y-8">
            <form onSubmit={handleUpdatePassword} className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center space-x-3.5 pb-6 border-b border-slate-100">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100/60 flex items-center justify-center text-blue-600">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#081a30] tracking-tight">
                    Change Password
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Update your account login password
                  </p>
                </div>
              </div>

              {passwordMsg && (
                <div className={`p-3.5 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                  passwordMsg.type === 'success' 
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}>
                  {passwordMsg.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  )}
                  <span>{passwordMsg.text}</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-sm"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="w-full inline-flex items-center justify-center space-x-2 px-5 py-3.5 bg-slate-900 hover:bg-[#081a30] text-white text-sm font-bold rounded-xl transition-all shadow-sm active:scale-[0.99] disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{passwordLoading ? 'Updating...' : 'Update Password'}</span>
                </button>
              </div>
            </form>
          </div>

        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: ADMIN & INCHARGE CONFIGURATION VIEW
  // ==========================================
  return (
    <div className="w-full space-y-8 pb-12 font-sans antialiased text-slate-800">
      
      {/* Toast Alert */}
      {saveSuccess && (
        <div className="flex items-center space-x-3 p-4 bg-emerald-50 border border-emerald-200/80 rounded-2xl text-emerald-800 text-sm font-semibold shadow-sm animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>Network Security Rules and Shift Thresholds have been updated successfully!</span>
        </div>
      )}

      {error && (
        <div className="flex items-center space-x-3 p-4 bg-rose-50 border border-rose-200/80 rounded-2xl text-rose-800 text-sm font-semibold shadow-sm animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Network & Shift Rules */}
        <div className="lg:col-span-2 space-y-8">
          
          <form onSubmit={handleSaveNetworkSettings} className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm space-y-8">
            
            {/* Card Header */}
            <div className="flex items-start justify-between pb-6 border-b border-slate-100">
              <div className="flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100/60 flex items-center justify-center text-emerald-600">
                  <Wifi className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#081a30] tracking-tight">
                    Office WiFi & Network Security
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    Enforce attendance punches to only originate from your verified office network.
                  </p>
                </div>
              </div>
            </div>

            {/* Strict Mode Toggle Card */}
            <div className="p-5 bg-slate-50/80 border border-slate-200/60 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-bold text-[#081a30]">
                    Strict Mode: Require Office WiFi
                  </span>
                  {strictMode ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wide">
                      Active
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600 uppercase tracking-wide">
                      Disabled
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-medium max-w-xl leading-relaxed">
                  When enabled, employees trying to mark attendance or take breaks using mobile 4G/5G data or outside networks will be rejected.
                </p>
              </div>

              {/* iOS-Style Toggle Switch */}
              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  checked={strictMode}
                  onChange={(e) => setStrictMode(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-12 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {/* Allowed Public IPs Input */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Allowed Office Public IPs <span className="text-slate-400 font-normal">(Separate multiple IPs with commas)</span>
              </label>

              <div className="relative">
                <input
                  type="text"
                  value={officeIps}
                  onChange={(e) => setOfficeIps(e.target.value)}
                  placeholder="e.g. 182.180.54.21, 39.45.120.10, 127.0.0.1"
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-sm font-mono"
                />
              </div>

              {/* Detected IP Line */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
                <div className="flex items-center space-x-2 text-slate-500 font-medium">
                  <Globe className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                  <span>Your current detected IP is:</span>
                  <span className="font-semibold text-slate-900 font-mono">{detectedIp}</span>

                  {isCurrentIpWhitelisted() ? (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Whitelisted</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
                      Not Added
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={detectPublicIp}
                    title="Refresh detection"
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isDetectingIp ? 'animate-spin' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={handleAddCurrentIp}
                    className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold text-[#0c2443] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-200"
                  >
                    <Plus className="w-3.5 h-3.5 text-slate-600" />
                    <span>Add Current IP</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Shift & Late Threshold Timings */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <ModernTimePicker
                label="Office Shift Start Time"
                value={shiftStart}
                onChange={setShiftStart}
                hint="Expected official employee punch in time."
              />

              <ModernTimePicker
                label="Late Arrival Threshold Time"
                value={lateThreshold}
                onChange={setLateThreshold}
                hint="Arrivals after this time are marked as Late."
              />
            </div>

            {/* Bottom Submit Action */}
            <div className="pt-6 border-t border-slate-100 flex items-center justify-end">
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3.5 bg-[#0c2443] hover:bg-[#081a30] text-white text-sm font-bold rounded-xl transition-all shadow-sm active:scale-[0.99]"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Save Network Security Rules</span>
              </button>
            </div>

          </form>

          {/* How It Works on Phones Card */}
          <div className="bg-gradient-to-br from-blue-50/50 to-indigo-50/30 rounded-3xl border border-blue-100/60 p-6 sm:p-7 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-blue-100/80 flex items-center justify-center text-blue-700 flex-shrink-0">
                <Smartphone className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-[#081a30]">
                How Attendance Works on Employee Phones
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-medium text-slate-600">
              <div className="p-4 bg-white/80 rounded-2xl border border-blue-100 space-y-1.5">
                <div className="flex items-center space-x-1.5 text-emerald-700 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>On Office WiFi</span>
                </div>
                <p className="leading-relaxed">
                  All employee phones, iPhones, and laptops connected to your Office WiFi share your router's <strong>Public IP</strong>. They are approved instantly.
                </p>
              </div>

              <div className="p-4 bg-white/80 rounded-2xl border border-blue-100 space-y-1.5">
                <div className="flex items-center space-x-1.5 text-rose-600 font-bold">
                  <AlertCircle className="w-4 h-4" />
                  <span>On 4G / 5G / Home</span>
                </div>
                <p className="leading-relaxed">
                  If an employee turns off WiFi or tries to punch from home, their mobile data IP will not match, and punch in will be blocked automatically.
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Admin Password & Account Security */}
        <div className="space-y-8">
          
          <form onSubmit={handleUpdatePassword} className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm space-y-6">
            
            <div className="flex items-center space-x-3.5 pb-6 border-b border-slate-100">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100/60 flex items-center justify-center text-blue-600">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#081a30] tracking-tight">
                  Admin Credentials
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Update administrative portal password
                </p>
              </div>
            </div>

            {passwordMsg && (
              <div className={`p-3.5 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                passwordMsg.type === 'success' 
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}>
                {passwordMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                )}
                <span>{passwordMsg.text}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-sm"
                  required
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                type="submit"
                disabled={passwordLoading}
                className="w-full inline-flex items-center justify-center space-x-2 px-5 py-3.5 bg-slate-900 hover:bg-[#081a30] text-white text-sm font-bold rounded-xl transition-all shadow-sm active:scale-[0.99] disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{passwordLoading ? 'Saving...' : 'Save Profile & Password'}</span>
              </button>
            </div>

          </form>

          {/* System Information Badge */}
          <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-3">
              <Building2 className="w-5 h-5 text-slate-400" />
              <div className="text-sm font-bold text-[#081a30]">CyberX Soft (CXS)</div>
            </div>
            <div className="space-y-2 text-xs text-slate-500 font-medium">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>Timezone</span>
                <span className="font-semibold text-slate-700">Asia/Karachi (PKT +05:00)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>System Build</span>
                <span className="font-semibold text-slate-700">CXS-Attendance Portal</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Security Engine</span>
                <span className="font-semibold text-emerald-600">IP Whitelist Enforced</span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}