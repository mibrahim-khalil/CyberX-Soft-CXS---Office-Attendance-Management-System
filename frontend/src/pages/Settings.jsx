import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/axios.js';
import {
  User,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Wifi,
  Clock,
  ShieldCheck,
  Plus,
} from 'lucide-react';

export default function Settings() {
  const { user, updateUser } = useAuth();

  // Profile & Password states
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Office Network Restriction states (Admin Only)
  const [netSettings, setNetSettings] = useState({
    enforceOfficeIp: false,
    officeIps: [],
    officeStartTime: '09:00',
    lateThresholdTime: '09:30',
  });
  const [myIp, setMyIp] = useState('');
  const [ipInput, setIpInput] = useState('');
  const [netLoading, setNetLoading] = useState(false);

  // Load Network Settings if Admin
  useEffect(() => {
    if (user?.role === 'admin') {
      api
        .get('/punch/settings/network')
        .then((res) => {
          setNetSettings(res.data);
          setMyIp(res.data.currentCallerIp || '');
          setIpInput((res.data.officeIps || []).join(', '));
        })
        .catch((err) => console.error('Failed to load network settings:', err));
    }
  }, [user]);

  // Handle Profile & Password Save
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (newPassword) {
      if (!currentPassword) {
        setErrorMsg('Please enter your current password to set a new password.');
        return;
      }
      if (newPassword.length < 6) {
        setErrorMsg('New password must be at least 6 characters long.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMsg('New password and confirmation do not match.');
        return;
      }
    }

    try {
      setLoading(true);
      const payload = {
        name,
        username,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      };

      const { data } = await api.put('/auth/profile', payload);

      updateUser(data.user);
      setSuccessMsg(data.message || 'Settings updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  // Handle Network Restrictions Save (Admin Only)
  const handleSaveNetworkSettings = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    try {
      setNetLoading(true);
      const ips = ipInput
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);

      const { data } = await api.put('/punch/settings/network', {
        enforceOfficeIp: netSettings.enforceOfficeIp,
        officeIps: ips,
        officeStartTime: netSettings.officeStartTime,
        lateThresholdTime: netSettings.lateThresholdTime,
      });

      setNetSettings(data.settings);
      setSuccessMsg('Office WiFi & network security settings saved successfully!');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save network settings');
    } finally {
      setNetLoading(false);
    }
  };

  return (
    <div className="w-full space-y-8">
      {/* Notifications */}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl shadow-xs">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2.5 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl shadow-xs">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <span className="font-semibold">{errorMsg}</span>
        </div>
      )}

      {/* SIRA Style 2-Column Full-Width Grid */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Account Information */}
          <div className="bg-white rounded-3xl p-6 lg:p-7 border border-slate-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                  <User size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Account Information</h3>
                  <p className="text-xs text-slate-400">Update your display name and login username</p>
                </div>
              </div>

              <div className="space-y-4 pt-5">
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">Full Name</label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-sky-500 transition"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                    Username <span className="text-slate-400 font-normal">(Used for signing in)</span>
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-sky-500 transition"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">Email Address</label>
                  <input
                    type="email"
                    disabled
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-400 cursor-not-allowed"
                    value={user?.email || ''}
                  />
                  <div className="mt-2 text-[11px] text-slate-400">
                    Assigned Role: <strong className="text-slate-700 uppercase font-bold">{user?.role}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Change Password */}
          <div className="bg-white rounded-3xl p-6 lg:p-7 border border-slate-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                  <KeyRound size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Security & Password</h3>
                  <p className="text-xs text-slate-400">Leave blank if you do not wish to change credentials</p>
                </div>
              </div>

              <div className="space-y-4 pt-5">
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                    Current Password <span className="text-rose-500 font-normal">*required to set new password</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrent ? 'text' : 'password'}
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-sky-500 transition"
                      placeholder="Enter current password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent(!showCurrent)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">New Password</label>
                  <div className="relative">
                    <input
                      type={showNew ? 'text' : 'password'}
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-sky-500 transition"
                      placeholder="Min 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1.5 block">Confirm New Password</label>
                  <input
                    type="password"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-sky-500 transition"
                    placeholder="Re-type new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Submit Pill Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-full bg-[#081a30] hover:bg-[#0c2443] text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            {loading ? 'Saving Changes...' : 'Save Profile & Password'}
          </button>
        </div>
      </form>

      {/* Section 3: Office WiFi & IP Security Rules (Admin Only) */}
      {user?.role === 'admin' && (
        <form onSubmit={handleSaveNetworkSettings} className="bg-white rounded-3xl p-6 lg:p-8 border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <Wifi size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Office WiFi / Network Security</h3>
              <p className="text-xs text-slate-400">
                Enforce that employees can only mark attendance and take breaks using the office internet connection
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <label className="flex items-start gap-3.5 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl cursor-pointer hover:bg-slate-50/80 transition">
              <input
                type="checkbox"
                checked={netSettings.enforceOfficeIp}
                onChange={(e) =>
                  setNetSettings({ ...netSettings, enforceOfficeIp: e.target.checked })
                }
                className="w-4 h-4 mt-0.5 text-blue-600 rounded"
              />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Strict Mode: Require Office WiFi to Punch In/Out & Take Breaks
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  When enabled, employees trying to mark attendance using mobile 4G/5G data or outside networks will be rejected.
                </p>
              </div>
            </label>

            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Allowed Office Public IPs <span className="text-slate-400 font-normal">(Separate multiple IPs with commas)</span>
              </label>
              <input
                type="text"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-sky-500 transition"
                placeholder="e.g. 182.180.54.21, 39.45.120.10, 127.0.0.1"
                value={ipInput}
                onChange={(e) => setIpInput(e.target.value)}
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
                <span>
                  Your current detected IP is: <strong className="text-slate-800 font-mono">{myIp || 'Detecting...'}</strong>
                </span>
                {myIp && (
                  <button
                    type="button"
                    onClick={() => {
                      const clean = ipInput.trim();
                      if (!clean.includes(myIp)) {
                        setIpInput(clean ? `${clean}, ${myIp}` : myIp);
                      }
                    }}
                    className="text-sky-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} /> Add Current IP
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-2">
                  <Clock size={14} className="text-slate-400" />
                  Office Shift Start Time
                </label>
                <input
                  type="time"
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 focus:outline-none"
                  value={netSettings.officeStartTime}
                  onChange={(e) =>
                    setNetSettings({ ...netSettings, officeStartTime: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-2">
                  <Clock size={14} className="text-amber-500" />
                  Late Arrival Threshold Time
                </label>
                <input
                  type="time"
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 focus:outline-none"
                  value={netSettings.lateThresholdTime}
                  onChange={(e) =>
                    setNetSettings({ ...netSettings, lateThresholdTime: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="submit"
                disabled={netLoading}
                className="px-6 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-2 transition shadow-xs cursor-pointer"
              >
                <ShieldCheck size={16} className="text-emerald-600" />
                <span>{netLoading ? 'Updating Rules...' : 'Save Network Security Rules'}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}