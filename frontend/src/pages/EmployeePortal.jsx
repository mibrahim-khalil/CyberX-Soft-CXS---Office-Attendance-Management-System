import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock,
  Calendar,
  Coffee,
  CheckCircle2,
  AlertCircle,
  LogIn,
  LogOut,
  Play,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  CalendarDays,
  Briefcase,
  ArrowRight,
  Palmtree
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';

export const formatDisplayId = (emp) => {
  if (!emp) return 'MBG-001';
  let raw = typeof emp === 'object' ? (emp.employeeCode || emp.employeeId || emp.code || emp._id) : emp;
  if (!raw) return 'MBG-001';
  const str = String(raw).trim();
  if (/^[0-9a-fA-F]{24}$/.test(str)) {
    return `MBG-${str.slice(-4).toUpperCase()}`;
  }
  return str;
};

function calcRecordHours(inTime, outTime, breakMins = 0) {
  if (!inTime || !outTime) return 0;
  const parseM = (t) => {
    if (!t) return null;
    const m = String(t).trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (!m) return null;
    let hrs = parseInt(m[1], 10);
    const mins = parseInt(m[2], 10);
    const mod = m[3] ? m[3].toUpperCase() : null;
    if (mod === 'PM' && hrs < 12) hrs += 12;
    if (mod === 'AM' && hrs === 12) hrs = 0;
    return hrs * 60 + mins;
  };

  const inM = parseM(inTime);
  const outM = parseM(outTime);
  if (inM === null || outM === null) return 0;
  let diff = outM - inM;
  if (diff < 0) diff += 24 * 60;
  diff = Math.max(0, diff - (Number(breakMins) || 0));
  return Math.round((diff / 60) * 100) / 100;
}

export default function EmployeePortal() {
  const [employee, setEmployee] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [stats, setStats] = useState({
    presentDays: 0,
    workingHours: 0,
    totalHours: 0,
    onTimeRate: 100,
    totalBreakMinutes: 0
  });
  const [history, setHistory] = useState([]);
  const [clientIp, setClientIp] = useState('');
  const [isAllowedIp, setIsAllowedIp] = useState(true);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [toast, setToast] = useState({ type: '', message: '' });

  // Live Clock updater
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast({ type: '', message: '' });
    }, 4000);
  };

  const loadPortalData = async () => {
    try {
      const [statusRes, historyRes, meRes] = await Promise.all([
        api.get('/punch/status').catch((err) => ({ data: { error: err.message } })),
        api.get('/punch/history').catch((err) => ({ data: { error: err.message } })),
        api.get('/auth/me').catch(() => null)
      ]);

      if (statusRes.data?.success) {
        setEmployee(statusRes.data.employee || meRes?.data?.data || null);
        setAttendance(statusRes.data.attendance || null);
        setClientIp(statusRes.data.clientIp || '');
        setIsAllowedIp(statusRes.data.isAllowedIp !== false);
      } else if (meRes?.data?.data) {
        setEmployee(meRes.data.data);
      }

      if (historyRes.data?.success) {
        if (historyRes.data.stats) setStats(historyRes.data.stats);
        if (historyRes.data.records) setHistory(historyRes.data.records);
      }
    } catch (err) {
      console.error('Error loading portal data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortalData();
  }, []);

  const displayTotalHours = useMemo(() => {
    const statHours = stats.workingHours ?? stats.totalHours ?? stats.totalWorkingHours ?? stats.hours;
    if (statHours !== undefined && statHours !== null && statHours !== '' && !isNaN(Number(statHours))) {
      return Number(statHours).toFixed(1);
    }

    if (Array.isArray(history) && history.length > 0) {
      const total = history.reduce((acc, curr) => {
        let h = curr.workingHours ?? curr.hours;
        if (h === undefined || h === null || isNaN(Number(h))) {
          h = calcRecordHours(curr.checkIn, curr.checkOut, curr.totalBreakMinutes);
        }
        return acc + (Number(h) || 0);
      }, 0);
      return total > 0 ? total.toFixed(1) : '0.0';
    }

    return '0.0';
  }, [stats, history]);

  const handlePunchIn = async () => {
    setActionLoading(true);
    try {
      const res = await api.post('/punch/in');
      if (res.data?.success) {
        setAttendance(res.data.attendance);
        showToast('success', res.data.message || 'Punched in successfully!');
        loadPortalData();
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to punch in');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePunchOut = async () => {
    setActionLoading(true);
    try {
      const res = await api.post('/punch/out');
      if (res.data?.success) {
        setAttendance(res.data.attendance);
        showToast('success', res.data.message || 'Punched out successfully!');
        loadPortalData();
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to punch out');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartBreak = async () => {
    setActionLoading(true);
    try {
      const res = await api.post('/punch/break/start');
      if (res.data?.success) {
        setAttendance(res.data.attendance);
        showToast('success', 'Break started');
        loadPortalData();
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to start break');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndBreak = async () => {
    setActionLoading(true);
    try {
      const res = await api.post('/punch/break/end');
      if (res.data?.success) {
        setAttendance(res.data.attendance);
        showToast('success', 'Break ended - Welcome back!');
        loadPortalData();
      }
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to resume work');
    } finally {
      setActionLoading(false);
    }
  };

  const hasCheckedIn = Boolean(attendance?.checkIn);
  const hasCheckedOut = Boolean(attendance?.checkOut);
  const isOnBreak = Boolean(attendance?.isOnBreak);

  // Check today day of week
  const dayIndex = currentTime.getDay(); // 0 = Sun, 6 = Sat
  const isWeekendToday = dayIndex === 0 || dayIndex === 6;

  let statusLabel = 'Not Checked In Today';
  let statusBadgeClass = 'bg-slate-100 text-slate-600 border-slate-200';
  let statusDotClass = 'bg-slate-400';

  if (attendance?.status === 'Absent') {
    statusLabel = 'Marked Absent (8h Limit Passed)';
    statusBadgeClass = 'bg-rose-50 text-rose-700 border-rose-200';
    statusDotClass = 'bg-rose-500';
  } else if (attendance?.status === 'Holiday' || (isWeekendToday && !hasCheckedIn)) {
    statusLabel = '🌴 Weekend / Official Holiday';
    statusBadgeClass = 'bg-purple-50 text-purple-700 border-purple-200';
    statusDotClass = 'bg-purple-500';
  } else if (hasCheckedOut) {
    statusLabel = 'Shift Completed';
    statusBadgeClass = 'bg-indigo-50 text-indigo-700 border-indigo-200';
    statusDotClass = 'bg-indigo-500';
  } else if (isOnBreak) {
    statusLabel = 'Currently on Break';
    statusBadgeClass = 'bg-amber-50 text-amber-700 border-amber-200';
    statusDotClass = 'bg-amber-500 animate-pulse';
  } else if (hasCheckedIn) {
    statusLabel = 'Working / Active Shift';
    statusBadgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    statusDotClass = 'bg-emerald-500 animate-pulse';
  }

  const formattedLiveTime = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  const formattedDate = currentTime.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  const displayCode = formatDisplayId(employee);

  const todayWorkingHours = useMemo(() => {
    if (attendance?.workingHours != null && attendance.workingHours > 0) {
      return `${Number(attendance.workingHours).toFixed(2)} hrs`;
    }
    if (attendance?.checkIn && attendance?.checkOut) {
      const calc = calcRecordHours(attendance.checkIn, attendance.checkOut, attendance.totalBreakMinutes);
      return `${calc.toFixed(2)} hrs`;
    }
    return '0.00 hrs';
  }, [attendance]);

  return (
    <div className="w-full space-y-6 pb-12 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* TOAST NOTIFICATION */}
      {toast.message && (
        <div className="fixed top-5 right-5 z-50 animate-in slide-in-from-top-3 fade-in duration-200">
          <div
            className={`px-4 py-3 rounded-2xl shadow-lg border flex items-center gap-3 text-sm font-semibold ${
              toast.type === 'success'
                ? 'bg-emerald-500 text-white border-emerald-600'
                : 'bg-rose-500 text-white border-rose-600'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* HEADER BANNER */}
      <div className="bg-[#081a30] text-white rounded-3xl p-6 shadow-xs border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0c2443] border border-white/10 flex items-center justify-center font-bold text-lg text-blue-300 shadow-inner">
            {(employee?.fullName || employee?.name || 'EM').substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold">{employee?.fullName || employee?.name || 'Staff Member'}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Active Staff
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              {employee?.email || 'staff@mediabuzz'} • {employee?.designation || 'Staff Member'} • ID:{' '}
              <span className="font-mono font-bold text-blue-200">{displayCode}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              isAllowedIp
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {isAllowedIp ? (
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            )}
            <span>{isAllowedIp ? 'Office Network Verified' : `External IP: ${clientIp}`}</span>
          </div>

          <button
            onClick={loadPortalData}
            title="Refresh Status"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Days Present</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.presentDays ?? 0} days</h3>
            <p className="text-xs text-slate-400 mt-0.5">This month's attendance</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Working Hours</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{displayTotalHours} hrs</h3>
            <p className="text-xs text-slate-400 mt-0.5">Net productive hours</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Briefcase className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">On-Time Score</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.onTimeRate ?? 100}%</h3>
            <p className="text-xs text-slate-400 mt-0.5">{stats.lateDays || 0} late arrivals</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Break Time</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              {stats.totalBreakMinutes > 0 ? `${stats.totalBreakMinutes} mins` : '—'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Logged break duration</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Coffee className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* PUNCH TERMINAL & SHIFT TIMELINE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Live Attendance Terminal
                </span>
              </div>
              <span className="text-xs font-medium text-slate-500 bg-slate-50 px-3 py-1 rounded-lg border border-slate-100">
                {formattedDate}
              </span>
            </div>

            <div className="text-center py-8">
              <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight font-mono">
                {formattedLiveTime}
              </h1>
              <p className="text-xs font-semibold text-slate-400 mt-2 uppercase tracking-widest">
                Pakistan Standard Time (PKT)
              </p>

              <div className="mt-4 flex justify-center">
                <span
                  className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold border ${statusBadgeClass}`}
                >
                  <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
                  {statusLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            {attendance?.status === 'Absent' ? (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-center">
                <p className="text-xs font-bold text-rose-800">
                  ⚠️ You were marked Absent because no check-in occurred within 8 hours of shift start.
                </p>
              </div>
            ) : !hasCheckedIn ? (
              <button
                onClick={handlePunchIn}
                disabled={actionLoading}
                className="w-full py-4 bg-[#081a30] hover:bg-[#0c2443] active:scale-[0.99] text-white rounded-2xl font-bold text-base flex items-center justify-center gap-3 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {actionLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" />}
                <span>Punch In (Check In)</span>
              </button>
            ) : !hasCheckedOut ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {isOnBreak ? (
                  <button
                    onClick={handleEndBreak}
                    disabled={actionLoading}
                    className="py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>Resume Work (End Break)</span>
                  </button>
                ) : (
                  <button
                    onClick={handleStartBreak}
                    disabled={actionLoading}
                    className="py-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
                  >
                    <Coffee className="w-4 h-4" />
                    <span>Take a Break</span>
                  </button>
                )}

                <button
                  onClick={handlePunchOut}
                  disabled={actionLoading}
                  className="py-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Punch Out (Check Out)</span>
                </button>
              </div>
            ) : (
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl text-center">
                <p className="text-xs font-bold text-indigo-900">
                  🎉 You have completed your shift today! Checked out at {attendance.checkOut}.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* TODAY'S SHIFT TIMELINE */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-4">
              <span>Today's Shift Timeline</span>
            </h3>

            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">
                    IN
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 uppercase">Check In Time</p>
                    <p className="font-bold text-slate-900 text-sm font-mono">
                      {attendance?.checkIn || 'Not punched yet'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 font-bold text-xs flex items-center justify-center">
                    BRK
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 uppercase">Breaks Taken</p>
                    <p className="font-bold text-slate-900 text-sm">
                      {attendance?.breaks?.length || 0} session(s)
                    </p>
                  </div>
                </div>
                {attendance?.totalBreakMinutes ? (
                  <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg">
                    {attendance.totalBreakMinutes}m total
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center">
                    OUT
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 uppercase">Check Out Time</p>
                    <p className="font-bold text-slate-900 text-sm font-mono">
                      {attendance?.checkOut || 'Pending'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase">Productive Hours</span>
            <span className="text-lg font-bold text-slate-900">{todayWorkingHours}</span>
          </div>
        </div>
      </div>

      {/* RECENT ATTENDANCE HISTORY */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Recent Attendance History</h3>
            <p className="text-xs text-slate-400">Your past 30 days check-in records</p>
          </div>
          <Link
            to="/calendar"
            className="text-xs font-semibold text-sky-600 hover:text-sky-800 flex items-center gap-1"
          >
            <CalendarDays className="w-4 h-4" />
            <span>Full Calendar View</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-xs font-semibold uppercase text-slate-400 tracking-wider">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Check In</th>
                <th className="py-3 px-4">Check Out</th>
                <th className="py-3 px-4">Breaks</th>
                <th className="py-3 px-4">Hours</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-xs text-slate-400">
                    No attendance records found yet. Punch in today to start your timeline!
                  </td>
                </tr>
              ) : (
                history.map((rec) => {
                  let recordHrs = rec.workingHours ?? rec.hours;
                  if (recordHrs === undefined || recordHrs === null || isNaN(Number(recordHrs))) {
                    recordHrs = calcRecordHours(rec.checkIn, rec.checkOut, rec.totalBreakMinutes);
                  }

                  return (
                    <tr key={rec._id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {rec.dateOnly || (rec.date instanceof Date ? rec.date.toISOString().split('T')[0] : String(rec.date).substring(0, 10))}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">{rec.checkIn || '--:--'}</td>
                      <td className="py-3 px-4 font-mono text-xs">{rec.checkOut || '--:--'}</td>
                      <td className="py-3 px-4 text-xs">
                        {rec.totalBreakMinutes ? `${rec.totalBreakMinutes} mins` : '—'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800 text-xs">
                        {Number(recordHrs) > 0 ? `${Number(recordHrs).toFixed(2)}h` : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            rec.status === 'Present'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : rec.status === 'Late'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : rec.status === 'Holiday'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}