import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext';
import {
  Clock,
  Coffee,
  CheckCircle2,
  LogOut,
  LogIn,
  Wifi,
  WifiOff,
  Calendar,
  Briefcase,
  AlertCircle,
  Award,
  History,
  Sparkles,
  RefreshCw,
  Sun,
  ArrowUpRight,
  ChevronRight
} from 'lucide-react';

// Helper: Formats 24h time into 12-Hour format with seconds ("10:58:00 AM")
const formatTimeWithSeconds = (timeStr) => {
  if (!timeStr) return null;
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1].padStart(2, '0');
  const seconds = (parts[2] || '00').substring(0, 2).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, '0')}:${minutes}:${seconds} ${ampm}`;
};

// Helper: Formats break duration accurately with seconds (e.g. "45s" or "2m 15s")
const formatBreakDuration = (totalSecs, breaks = []) => {
  let secs = totalSecs;
  if (!secs && breaks?.length > 0) {
    secs = breaks.reduce((acc, b) => acc + (b.durationSeconds || (b.durationMinutes ? b.durationMinutes * 60 : 0)), 0);
  }
  if (!secs || secs <= 0) return '-';
  const m = Math.floor(secs / 60);
  const s = Math.round(secs % 60);
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m}m`;
  return `${m}m ${s}s`;
};

export default function EmployeePortal() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusData, setStatusData] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // Real-time PKT Digital Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeStr = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Karachi',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }).format(now);

      const dateStr = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Karachi',
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }).format(now);

      setCurrentTime(timeStr);
      setCurrentDate(dateStr);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch status and monthly summary using central API instance
  const fetchData = async () => {
    try {
      setLoading(true);
      const [resStatus, resHistory] = await Promise.all([
        api.get('/punch/status'),
        api.get('/punch/history')
      ]);

      if (resStatus.data.success) setStatusData(resStatus.data);
      if (resHistory.data.success) setHistoryData(resHistory.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load attendance info', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
  };

  const handlePunch = async (endpoint, payload = {}) => {
    try {
      setActionLoading(true);
      const res = await api.post(`/punch/${endpoint}`, payload);
      if (res.data.success) {
        showToast(res.data.message, 'success');
        fetchData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Punch operation failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && !statusData) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6">
        <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-slate-500 font-medium text-sm">Syncing attendance terminal...</p>
      </div>
    );
  }

  const attendance = statusData?.attendance;
  const isAllowedIp = statusData?.isAllowedIp ?? true;
  const hasCheckedIn = !!attendance?.checkIn;
  const hasCheckedOut = !!attendance?.checkOut;
  const isOnBreak = !!attendance?.isOnBreak;
  const stats = historyData?.stats || { presentDays: 0, totalWorkingHours: 0, onTimeRate: 100, lateDays: 0, totalBreakSeconds: 0 };
  const records = historyData?.records || [];

  return (
    <div className="w-full max-w-full space-y-6">
      {/* Toast Notification */}
      {toast.show && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all transform animate-bounce ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-emerald-600 text-white'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-5 h-5 shrink-0" /> : <CheckCircle2 className="w-5 h-5 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Banner & Profile Hero Card */}
      <div className="bg-gradient-to-r from-[#081a30] via-[#0c2443] to-[#102e54] text-white rounded-2xl p-6 sm:p-7 shadow-sm relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-sky-500/10 blur-3xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center text-xl font-bold text-white shadow-lg shadow-sky-500/20 shrink-0">
              {(user?.name || 'EM').substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{user?.name}</h1>
                <span className="bg-sky-500/20 text-sky-300 text-xs px-2.5 py-0.5 rounded-full font-medium border border-sky-400/25 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-sky-300" /> Active Staff
                </span>
              </div>
              <p className="text-slate-300 text-xs sm:text-sm mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="text-slate-200">@{user?.username}</span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-300">{statusData?.employee?.designation || 'Staff Member'}</span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-400 font-medium">ID: {statusData?.employee?.employeeId || 'ID'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <div
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold backdrop-blur-md border ${
                isAllowedIp
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
              }`}
            >
              {isAllowedIp ? <Wifi className="w-3.5 h-3.5 shrink-0" /> : <WifiOff className="w-3.5 h-3.5 shrink-0" />}
              <span>{isAllowedIp ? 'Office Network Verified' : 'Restricted Network'}</span>
            </div>

            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-slate-700/60 transition cursor-pointer"
              title="Refresh attendance status"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Monthly Summary Statistics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-slate-300 transition group">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Calendar className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 transition" />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-slate-900 tracking-tight">
              {stats.presentDays} <span className="text-xs font-medium text-slate-400">days</span>
            </div>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">Days Present</p>
            <p className="text-[11px] text-slate-400 mt-1">This month's attendance</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-slate-300 transition group">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <Briefcase className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-sky-500 transition" />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-slate-900 tracking-tight">
              {stats.totalWorkingHours} <span className="text-xs font-medium text-slate-400">hrs</span>
            </div>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">Working Hours</p>
            <p className="text-[11px] text-slate-400 mt-1">Net productive hours</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-slate-300 transition group">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Award className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-500 transition" />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-slate-900 tracking-tight">
              {stats.onTimeRate}%
            </div>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">On-Time Score</p>
            <p className="text-[11px] text-slate-400 mt-1">
              {stats.lateDays} late arrival{stats.lateDays !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-slate-300 transition group">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Coffee className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-amber-500 transition" />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-slate-900 tracking-tight">
              {formatBreakDuration(stats.totalBreakSeconds)}
            </div>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">Total Break Time</p>
            <p className="text-[11px] text-slate-400 mt-1">Logged break duration</p>
          </div>
        </div>
      </div>

      {/* Main Terminal + Shift Timeline Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-600" />
                  Live Attendance Terminal
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Timezone: Asia/Karachi (PKT)</p>
              </div>
              <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-semibold rounded-full border border-slate-200/60">
                {currentDate}
              </span>
            </div>

            <div className="text-center py-6 bg-slate-50/80 rounded-2xl border border-slate-100/80">
              <div className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight">
                {currentTime}
              </div>
              <div className="text-[11px] font-semibold text-slate-400 mt-1.5 uppercase tracking-wider">
                Pakistan Standard Time
              </div>
            </div>

            {!isAllowedIp && (
              <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3">
                <WifiOff className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Not connected to Office WiFi</span>
                  <p className="text-rose-700 mt-0.5">
                    Your IP (<code className="font-mono bg-rose-100/70 px-1 py-0.5 rounded">{statusData?.clientIp}</code>) is not on the office whitelist. Please connect to the office network router to punch.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-5 flex items-center justify-center">
              {!hasCheckedIn ? (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-full text-xs font-semibold border border-slate-200">
                  <div className="w-2 h-2 rounded-full bg-slate-400"></div>
                  Not Checked In Today
                </div>
              ) : hasCheckedOut ? (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-800 rounded-full text-xs font-semibold border border-emerald-200/70">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Shift Completed ({attendance.workingHours} hrs worked)
                </div>
              ) : isOnBreak ? (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-800 rounded-full text-xs font-semibold border border-amber-200/70 animate-pulse">
                  <Coffee className="w-4 h-4 text-amber-600" />
                  Currently on Break (Started at {formatTimeWithSeconds(attendance.currentBreakStart)})
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-sky-50 text-sky-800 rounded-full text-xs font-semibold border border-sky-200/70">
                  <div className="w-2 h-2 rounded-full bg-sky-600 animate-ping"></div>
                  Work in Progress (Checked in at {formatTimeWithSeconds(attendance.checkIn)})
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-2">
            {!hasCheckedIn ? (
              <button
                onClick={() => handlePunch('in')}
                disabled={actionLoading || !isAllowedIp}
                className="w-full py-3.5 px-6 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{actionLoading ? 'Recording Punch...' : 'Punch In (Check In)'}</span>
              </button>
            ) : !hasCheckedOut ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {isOnBreak ? (
                  <button
                    onClick={() => handlePunch('break/end')}
                    disabled={actionLoading}
                    className="py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{actionLoading ? 'Resuming...' : 'End Break (Resume Work)'}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handlePunch('break/start')}
                    disabled={actionLoading}
                    className="py-3.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs sm:text-sm shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Coffee className="w-4 h-4" />
                    <span>{actionLoading ? 'Starting Break...' : 'Start Break (Coffee/Lunch)'}</span>
                  </button>
                )}

                <button
                  onClick={() => handlePunch('out')}
                  disabled={actionLoading || !isAllowedIp}
                  className="py-3.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{actionLoading ? 'Checking Out...' : 'Punch Out (Check Out)'}</span>
                </button>
              </div>
            ) : (
              <div className="p-4 bg-emerald-50 border border-emerald-200/80 rounded-xl text-center">
                <p className="text-emerald-800 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  You have completed your shift for today!
                </p>
                <p className="text-xs text-emerald-600 mt-1">See you tomorrow morning.</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-4 mb-5">
              <Sun className="w-4 h-4 text-amber-500" />
              Today's Shift Timeline
            </h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-xs">
                    IN
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 font-medium">Check In Time</div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900">
                      {formatTimeWithSeconds(attendance?.checkIn) || 'Not punched yet'}
                    </div>
                  </div>
                </div>
                {attendance?.status && (
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                      attendance.status === 'Late'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {attendance.status}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xs">
                    BRK
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 font-medium">Breaks Taken</div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900">
                      {attendance?.breaks?.length || 0} session(s)
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-700">
                  {formatBreakDuration(attendance?.totalBreakSeconds, attendance?.breaks)} total
                </span>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-xs">
                    OUT
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 font-medium">Check Out Time</div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900">
                      {formatTimeWithSeconds(attendance?.checkOut) || 'Pending'}
                    </div>
                  </div>
                </div>
                {attendance?.checkOut && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-slate-200 text-slate-800">
                    Finished
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Productive Hours</span>
            <span className="text-xl font-bold text-sky-600">
              {attendance?.workingHours || 0} hrs
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Section: Recent Attendance Log Table */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-600" />
              Recent Attendance History
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Your past 30 days check-in records</p>
          </div>
          <Link
            to="/my-calendar"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold rounded-xl border border-sky-200/60 transition"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Full Calendar View</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {records.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No attendance records found yet. Punch in today to start your timeline!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Check In</th>
                  <th className="py-3 px-4">Check Out</th>
                  <th className="py-3 px-4">Breaks</th>
                  <th className="py-3 px-4 text-right">Net Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {rec.dateOnly}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          rec.status === 'Present'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                            : rec.status === 'Late'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                            : rec.status === 'Half Day'
                            ? 'bg-sky-50 text-sky-700 border border-sky-200/60'
                            : rec.status === 'Leave'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200/60'
                            : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">
                      {formatTimeWithSeconds(rec.checkIn) || '--:--:--'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">
                      {formatTimeWithSeconds(rec.checkOut) || '--:--:--'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                      {formatBreakDuration(rec.totalBreakSeconds, rec.breaks)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                      {rec.workingHours ? `${rec.workingHours}h` : '0h'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}