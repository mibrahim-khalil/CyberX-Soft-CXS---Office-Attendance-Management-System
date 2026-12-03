import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import { todayPKT } from '../utils/helpers.js';
import {
  Users,
  CheckCircle2,
  UserX,
  Clock,
  CalendarOff,
  Coffee,
  Calendar as CalendarIcon,
  ArrowUpRight,
  CalendarCheck,
  Activity,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

// Shared SIRA Modern Calendar Dropdown
function ModernDatePicker({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const parsedDate = value ? new Date(value + 'T00:00:00') : new Date();
  const [currentMonth, setCurrentMonth] = useState(parsedDate.getMonth());
  const [currentYear, setCurrentYear] = useState(parsedDate.getFullYear());

  useEffect(() => {
    if (value) {
      const d = new Date(value + 'T00:00:00');
      if (!isNaN(d.getTime())) {
        setCurrentMonth(d.getMonth());
        setCurrentYear(d.getFullYear());
      }
    }
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();

  const handleSelectDay = (day) => {
    const formattedMonth = String(currentMonth + 1).padStart(2, '0');
    const formattedDay = String(day).padStart(2, '0');
    onChange(`${currentYear}-${formattedMonth}-${formattedDay}`);
    setIsOpen(false);
  };

  const handleSetToday = () => {
    const todayStr = todayPKT ? todayPKT() : new Date().toISOString().split('T')[0];
    onChange(todayStr);
    setIsOpen(false);
  };

  const formatDisplay = (val) => {
    if (!val) return 'Select Date';
    const [y, m, d] = val.split('-');
    return `${m}/${d}/${y}`;
  };

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl hover:border-slate-300 text-xs font-semibold text-slate-800 transition shadow-xs cursor-pointer"
      >
        <CalendarIcon className="w-4 h-4 text-slate-400" />
        <span>{formatDisplay(value)}</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 bg-white rounded-3xl shadow-xl border border-slate-200/80 p-4 z-50 animate-in fade-in duration-150 select-none">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-900">
              {monthNames[currentMonth]} {currentYear}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center py-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <span key={d} className="text-[11px] font-bold text-slate-400">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: firstDay }).map((_, i) => (
              <span key={`empty-${i}`} className="p-2" />
            ))}
            {Array.from({ length: totalDays }).map((_, i) => {
              const day = i + 1;
              const formattedMonth = String(currentMonth + 1).padStart(2, '0');
              const formattedDay = String(day).padStart(2, '0');
              const cellDate = `${currentYear}-${formattedMonth}-${formattedDay}`;
              const isSelected = value === cellDate;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`p-2 rounded-xl text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-[#081a30] text-white shadow-xs font-bold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleSetToday}
              className="font-bold text-sky-600 hover:text-sky-700"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-slate-600 font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [date, setDate] = useState(todayPKT ? todayPKT() : new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    active: 0,
    present: 0,
    absent: 0,
    late: 0,
    leave: 0,
    halfDay: 0,
    marked: 0,
    total: 0,
    percentage: 100,
  });
  const [todayRecords, setTodayRecords] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [absentList, setAbsentList] = useState([]);
  const [lateList, setLateList] = useState([]);

  // Clean time formatter: strips seconds & unifies to clean Plus Jakarta Sans 12h
  const formatTimeClean = (val) => {
    if (!val) return '--:--';
    const parts = val.split(':');
    let h = parseInt(parts[0], 10);
    let m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return val;
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  };

  const calculateHours = (ci, co) => {
    if (!ci || !co) return '-';
    const [a, b] = ci.split(':').map(Number);
    const [c, d] = co.split(':').map(Number);
    if (isNaN(a) || isNaN(c)) return '-';
    let t = c * 60 + d - (a * 60 + b);
    if (t < 0) t += 1440;
    return (t / 60).toFixed(1) + ' hrs';
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [empRes, attRes] = await Promise.all([
        api.get('/employees?status=active').catch(() => ({ data: [] })),
        api.get(`/attendance/daily?date=${date}`).catch(() => ({ data: { records: [] } })),
      ]);

      const employees = empRes.data || [];
      const records = attRes.data?.records || [];

      let logs = [];
      try {
        const dashRes = await api.get(`/dashboard?date=${date}`);
        if (dashRes.data?.recentActivity) logs = dashRes.data.recentActivity;
      } catch (err) {}

      let presentCount = 0;
      let absentCount = 0;
      let lateCount = 0;
      let leaveCount = 0;
      let halfDayCount = 0;
      const absents = [];
      const lates = [];

      records.forEach((r) => {
        const st = (r.status || '').toLowerCase();
        const empName = r.employeeId?.fullName || r.employeeId?.name || 'Employee';

        if (st === 'present') presentCount++;
        else if (st === 'absent') {
          absentCount++;
          absents.push(empName);
        } else if (st === 'late') {
          lateCount++;
          lates.push(empName);
        } else if (st === 'leave') {
          leaveCount++;
        } else if (st.includes('half')) {
          halfDayCount++;
        }
      });

      const totalActive = employees.length || records.length || 0;
      const markedCount = records.length;
      const pct = totalActive > 0 ? Math.round((presentCount / totalActive) * 100) : 0;

      setStats({
        active: totalActive,
        present: presentCount,
        absent: absentCount,
        late: lateCount,
        leave: leaveCount,
        halfDay: halfDayCount,
        marked: markedCount,
        total: totalActive,
        percentage: pct,
      });

      setTodayRecords(records);
      setRecentLogs(logs);
      setAbsentList(absents);
      setLateList(lates);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [date]);

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'present':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'absent':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'late':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'leave':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'half day':
      case 'halfday':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="w-full space-y-8">
      {/* ================= TOP ACTION BAR ================= */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ModernDatePicker value={date} onChange={setDate} />
          <span className="text-xs text-slate-400 font-medium hidden md:inline">
            Viewing records for shift date: <strong className="text-slate-700">{date}</strong>
          </span>
        </div>

        <Link
          to="/attendance"
          className="px-6 py-2.5 rounded-full bg-[#081a30] hover:bg-[#0c2443] text-white text-xs font-bold shadow-xs flex items-center gap-2 transition justify-center"
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Mark Attendance</span>
        </Link>
      </div>

      {/* ================= 1. STAT METRIC CARDS ROW ================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Active Staff */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 leading-none">{stats.active}</div>
            <div className="text-xs font-bold text-slate-800 mt-2">Active Staff</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Total registered</p>
          </div>
        </div>

        {/* Present Today */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-emerald-600 leading-none">{stats.present}</div>
            <div className="text-xs font-bold text-slate-800 mt-2">Present</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Checked in</p>
          </div>
        </div>

        {/* Absent */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <UserX className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-rose-600 leading-none">{stats.absent}</div>
            <div className="text-xs font-bold text-slate-800 mt-2">Absent</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Not reported</p>
          </div>
        </div>

        {/* Late */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-amber-600 leading-none">{stats.late}</div>
            <div className="text-xs font-bold text-slate-800 mt-2">Late Arrivals</div>
            <p className="text-[11px] text-slate-400 mt-0.5">After threshold</p>
          </div>
        </div>

        {/* Leave */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/10 text-sky-600 flex items-center justify-center">
              <CalendarOff className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-sky-600 leading-none">{stats.leave}</div>
            <div className="text-xs font-bold text-slate-800 mt-2">On Leave</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Approved off</p>
          </div>
        </div>

        {/* Half Day */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
              <Coffee className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-purple-600 leading-none">{stats.halfDay}</div>
            <div className="text-xs font-bold text-slate-800 mt-2">Half Day</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Partial shift</p>
          </div>
        </div>
      </div>

      {/* ================= 2. MIDDLE INSIGHTS SECTION ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Rate */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Attendance Rate</h3>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                {stats.percentage}%
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Marked {stats.marked}/{stats.total} • Unmarked {Math.max(0, stats.total - stats.marked)}
            </p>

            <div className="w-full h-2.5 bg-slate-100 rounded-full mt-4 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${stats.percentage}%` }}
              ></div>
            </div>
          </div>

          <div className="py-6 flex items-center justify-center">
            <div className="relative flex items-center justify-center">
              <svg viewBox="0 0 36 36" className="w-28 h-28 transform -rotate-90">
                <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#f1f5f9" strokeWidth="4" />
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="4"
                  strokeDasharray={`${stats.percentage} ${100 - stats.percentage}`}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-xl font-bold text-slate-900">{stats.percentage}%</span>
                <span className="text-[10px] text-slate-400 block font-medium">Turnout</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-around text-center text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Present</span>
              <span className="font-bold text-emerald-600">{stats.present}</span>
            </div>
            <div className="w-px h-6 bg-slate-100"></div>
            <div>
              <span className="text-slate-400 block text-[11px]">Absent</span>
              <span className="font-bold text-rose-600">{stats.absent}</span>
            </div>
            <div className="w-px h-6 bg-slate-100"></div>
            <div>
              <span className="text-slate-400 block text-[11px]">Late</span>
              <span className="font-bold text-amber-600">{stats.late}</span>
            </div>
          </div>
        </div>

        {/* Shift Exceptions */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Shift Exceptions</h3>
            <p className="text-xs text-slate-400 mt-1">Staff requiring verification or attendance adjustments</p>
          </div>

          <div className="space-y-4 my-4">
            <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-rose-800">Absent Today ({absentList.length})</span>
                <UserX className="w-4 h-4 text-rose-500" />
              </div>
              {absentList.length === 0 ? (
                <p className="text-[11px] text-rose-600/70 font-medium">None • All expected staff reported</p>
              ) : (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {absentList.map((name, i) => (
                    <span key={i} className="text-[11px] font-semibold bg-white text-rose-700 px-2 py-0.5 rounded-lg border border-rose-200">
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-amber-800">Late Arrivals ({lateList.length})</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              {lateList.length === 0 ? (
                <p className="text-[11px] text-amber-600/70 font-medium">None • No late check-ins recorded</p>
              ) : (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {lateList.map((name, i) => (
                    <span key={i} className="text-[11px] font-semibold bg-white text-amber-700 px-2 py-0.5 rounded-lg border border-amber-200">
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <Link
            to="/attendance"
            className="w-full py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs text-center border border-slate-200/80 transition"
          >
            Review Attendance Sheet
          </Link>
        </div>

        {/* Recent Activity Log */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Activity</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Audit log from terminals & shifts</p>
            </div>
            <Activity className="w-4 h-4 text-slate-400" />
          </div>

          <div className="py-2 flex-1 divide-y divide-slate-100 max-h-56 overflow-y-auto">
            {recentLogs.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No recent activity logged for this date.
              </div>
            ) : (
              recentLogs.slice(0, 5).map((log, idx) => (
                <div key={idx} className="py-2.5 flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0"></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">
                      {log.action || log.description || 'System Log'}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {log.user || 'admin'} •{' '}
                      {new Date(log.timestamp || log.createdAt || Date.now()).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <Link
            to="/reports"
            className="w-full py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs text-center border border-slate-200/80 transition mt-2"
          >
            View Complete Audit Log
          </Link>
        </div>
      </div>

      {/* ================= 3. TODAY'S RECORDS TABLE (PLUS JAKARTA SANS FONT) ================= */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Today's Records</h2>
            <p className="text-xs text-slate-400 mt-0.5">Live timestamp attendance records for {date}</p>
          </div>
          <span className="text-xs font-bold bg-slate-100 text-slate-700 px-3 py-1.5 rounded-xl">
            {todayRecords.length} Total Logs
          </span>
        </div>

        {todayRecords.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400">
            No attendance records found for {date}. Click <strong>Mark Attendance</strong> above to create entries.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[850px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70">
                  <th className="py-4 px-6 text-[11px] font-bold uppercase tracking-wider text-slate-400">Emp ID</th>
                  <th className="py-4 px-6 text-[11px] font-bold uppercase tracking-wider text-slate-400">Name</th>
                  <th className="py-4 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">In</th>
                  <th className="py-4 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">Out</th>
                  <th className="py-4 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">Hrs</th>
                  <th className="py-4 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">Status</th>
                  <th className="py-4 px-6 text-[11px] font-bold uppercase tracking-wider text-slate-400">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {todayRecords.map((r, idx) => {
                  const emp = r.employeeId || {};
                  const name = emp.fullName || emp.name || 'Staff Member';
                  const code = emp.employeeId || emp.employeeCode || `EMP-${idx + 1}`;
                  const initial = name.charAt(0).toUpperCase();

                  return (
                    <tr key={r._id || idx} className="hover:bg-slate-50/50 transition">
                      <td className="py-4 px-6 font-semibold text-slate-600">{code}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#081a30] text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {initial}
                          </div>
                          <span className="font-bold text-slate-900">{name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-semibold text-slate-700">{formatTimeClean(r.checkIn)}</td>
                      <td className="py-4 px-4 font-semibold text-slate-700">{formatTimeClean(r.checkOut)}</td>
                      <td className="py-4 px-4 font-bold text-slate-800">
                        {calculateHours(r.checkIn, r.checkOut)}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-bold border inline-block ${getStatusBadge(
                            r.status
                          )}`}
                        >
                          {r.status || 'Present'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-400">{r.absenceReason || r.remarks || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}