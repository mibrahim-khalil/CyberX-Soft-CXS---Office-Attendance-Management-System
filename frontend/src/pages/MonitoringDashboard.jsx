import React, { useState, useEffect, useMemo, useRef } from 'react';
import api from '../api/axios.js';
import { 
  Users, 
  UserCheck, 
  UserX, 
  Clock, 
  Calendar as CalendarIcon, 
  ChevronDown, 
  FileSpreadsheet, 
  FileText, 
  Search, 
  History, 
  Award, 
  ChevronLeft, 
  ChevronRight, 
  ShieldCheck,
  RefreshCw
} from 'lucide-react';

// SIRA Branded Status Pill Component
const StatusPill = ({ status }) => {
  const norm = String(status || '').toLowerCase();
  switch (norm) {
    case 'present':
      return (
        <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Present</span>
        </span>
      );
    case 'late':
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/60">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>Late</span>
        </span>
      );
    case 'absent':
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/60">
          <UserX className="w-3 h-3 text-rose-600" />
          <span>Absent</span>
        </span>
      );
    case 'half day':
    case 'half_day':
    case 'halfday':
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200/60">
          Half Day
        </span>
      );
    case 'leave':
    case 'on leave':
    case 'on_leave':
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
          On Leave
        </span>
      );
    case 'official duty':
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
          Official Duty
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
          {status || 'Not Marked'}
        </span>
      );
  }
};

// Central MBG Employee Code Formatter
const safeEmployeeCode = (emp, fallbackIdx) => {
  if (!emp && fallbackIdx === undefined) return 'MBG-001';
  let raw = typeof emp === 'object' && emp !== null
    ? (emp.employeeCode || emp.employeeId || emp.code || emp._id || emp.id)
    : emp;

  if (raw === undefined || raw === null || String(raw).trim() === '') {
    if (fallbackIdx !== undefined) return `MBG-${String(fallbackIdx + 1).padStart(3, '0')}`;
    return 'MBG-001';
  }

  const str = String(raw).trim();

  if (/^(MBG|CXS|EMP)-/i.test(str)) {
    return str.replace(/^(CXS|EMP)-/i, 'MBG-').toUpperCase();
  }

  if (/^\d+$/.test(str)) {
    return `MBG-${str.padStart(3, '0')}`;
  }

  if (/^[0-9a-fA-F]{24}$/.test(str)) {
    return `MBG-${str.slice(-4).toUpperCase()}`;
  }

  return `MBG-${str.toUpperCase()}`;
};

// Custom SIRA Popover Date Picker
const ModernDatePicker = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);

  const parsedDate = useMemo(() => {
    if (!value) return new Date();
    const d = new Date(value + 'T00:00:00');
    return isNaN(d.getTime()) ? new Date() : d;
  }, [value]);

  const [viewDate, setViewDate] = useState(parsedDate);

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay();

  const handleSelectDay = (day) => {
    const y = viewDate.getFullYear();
    const m = String(viewDate.getMonth() + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    onChange(`${y}-${m}-${d}`);
    setIsOpen(false);
  };

  const formattedDisplay = parsedDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2.5 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 shadow-sm transition-all"
      >
        <CalendarIcon className="w-4 h-4 text-slate-500" />
        <span>{formattedDisplay}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 p-4">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-xs font-bold text-slate-800">
              {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </span>
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isSelected =
                parsedDate.getDate() === day &&
                parsedDate.getMonth() === viewDate.getMonth() &&
                parsedDate.getFullYear() === viewDate.getFullYear();

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-[#0c2443] text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default function MonitoringDashboard() {
  const getTodayPKT = () => {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  };

  const [date, setDate] = useState(getTodayPKT());
  const [summaryData, setSummaryData] = useState({
    totalActive: 0,
    present: 0,
    absent: 0,
    late: 0,
    attendancePct: 0
  });
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [employeeHistory, setEmployeeHistory] = useState([]);
  const [month] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1
  });
  const [monthlySummary, setMonthlySummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [exportLoading, setExportLoading] = useState(false);

  // Load initial employees list
  useEffect(() => {
    api.get('/employees')
      .then((res) => {
        const empList = res.data?.employees || res.data?.data || (Array.isArray(res.data) ? res.data : []);
        setEmployees(Array.isArray(empList) ? empList : []);
        if (empList.length > 0 && !selectedEmpId) {
          setSelectedEmpId(empList[0]._id || empList[0].id);
        }
      })
      .catch((err) => console.error('Failed to load employees:', err));
  }, []);

  // Fetch summary and daily attendance
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [sumRes, dailyRes, mRes] = await Promise.all([
          api.get(`/dashboard/summary?date=${date}`).catch(() => api.get(`/dashboard?date=${date}`)).catch(() => ({ data: null })),
          api.get(`/attendance?date=${date}`).catch(() => api.get(`/attendance/daily?date=${date}`)).catch(() => ({ data: { records: [] } })),
          api.get(`/reports/monthly?year=${month.year}&month=${month.month}`).catch(() => ({ data: { summary: [] } }))
        ]);

        if (sumRes?.data) {
          const s = sumRes.data.data || sumRes.data;
          setSummaryData({
            totalActive: s.totalActive ?? s.totalEmployees ?? 0,
            present: s.present ?? 0,
            absent: s.absent ?? 0,
            late: s.late ?? 0,
            attendancePct: s.attendancePct ?? s.attendanceRate ?? 0
          });
        }

        const dailyRecs = dailyRes.data?.attendance || dailyRes.data?.records || dailyRes.data?.data || (Array.isArray(dailyRes.data) ? dailyRes.data : []);
        setRecords(Array.isArray(dailyRecs) ? dailyRecs : []);

        const mData = mRes.data?.summary || mRes.data?.data || (Array.isArray(mRes.data) ? mRes.data : []);
        setMonthlySummary(Array.isArray(mData) ? mData : []);
      } catch (err) {
        console.error('Monitoring fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [date, month]);

  // Fetch individual history when an employee is selected
  useEffect(() => {
    if (!selectedEmpId) return;
    api.get(`/attendance/employee/${selectedEmpId}`)
      .catch(() => api.get(`/attendance?employeeId=${selectedEmpId}`))
      .then((res) => {
        const hList = res.data?.records || res.data?.data || res.data?.attendance || (Array.isArray(res.data) ? res.data : []);
        setEmployeeHistory(Array.isArray(hList) ? hList : []);
      })
      .catch((err) => console.error('History fetch error:', err));
  }, [selectedEmpId]);

  // Download Handler
  const handleDownload = async (kind) => {
    try {
      setExportLoading(true);
      const filename = `MBG_Daily_Monitoring_${date}.${kind === 'excel' ? 'xlsx' : 'pdf'}`;
      const res = await api.get(`/reports/export/${kind}?type=daily&date=${date}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      alert('Export failed. Please verify report service.');
    } finally {
      setExportLoading(false);
    }
  };

  // Filter daily records
  const filteredRecords = useMemo(() => {
    if (!Array.isArray(records)) return [];
    return records.filter((r, idx) => {
      const name = (r.employeeId?.fullName || r.employeeId?.name || r.fullName || '').toLowerCase();
      const empCode = safeEmployeeCode(r.employeeId, idx).toLowerCase();
      const term = searchTerm.toLowerCase();
      return name.includes(term) || empCode.includes(term);
    });
  }, [records, searchTerm]);

  // Avatar Monogram Helper
  const getAvatarInfo = (name = '') => {
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName) return { initials: 'MB', colorClass: 'bg-slate-100 text-slate-700' };
    const parts = cleanName.split(' ');
    const initials = parts.length > 1 
      ? (parts[0][0] + parts[1][0]).toUpperCase() 
      : cleanName.slice(0, 2).toUpperCase();

    const palettes = [
      'bg-blue-50 text-blue-700 border-blue-200/60',
      'bg-emerald-50 text-emerald-700 border-emerald-200/60',
      'bg-violet-50 text-violet-700 border-violet-200/60',
      'bg-amber-50 text-amber-700 border-amber-200/60',
      'bg-rose-50 text-rose-700 border-rose-200/60'
    ];
    const index = cleanName.charCodeAt(0) % palettes.length;
    return { initials, colorClass: palettes[index] };
  };

  return (
    <div className="w-full space-y-6 pb-12 font-sans antialiased text-slate-800">
      
      {/* Top Controls Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#081a30] tracking-tight">
              Monitoring Dashboard
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              Live floor attendance status & employee punch logs
            </p>
          </div>
        </div>

        {/* Date Selector & Export Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <ModernDatePicker value={date} onChange={setDate} />

          <button
            onClick={() => handleDownload('excel')}
            disabled={exportLoading}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Excel</span>
          </button>

          <button
            onClick={() => handleDownload('pdf')}
            disabled={exportLoading}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors shadow-sm"
          >
            <FileText className="w-4 h-4 text-rose-600" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* 4-Card KPI Stat Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Total Active Staff */}
        <div className="bg-white rounded-3xl border border-slate-100 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Active Roster
            </span>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#081a30]">
              {loading ? '—' : (summaryData?.totalActive ?? 0)}
            </span>
            <span className="text-xs font-semibold text-slate-400">members</span>
          </div>
        </div>

        {/* Present Today */}
        <div className="bg-white rounded-3xl border border-slate-100 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Present Today
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700">
              {loading ? '—' : (summaryData?.present ?? 0)}
            </span>
            <span className="text-xs font-bold text-emerald-600">
              ({summaryData?.attendancePct ?? 0}%)
            </span>
          </div>
        </div>

        {/* Absent */}
        <div className="bg-white rounded-3xl border border-slate-100 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Absent
            </span>
            <div className="w-10 h-10 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600">
              <UserX className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-rose-600">
              {loading ? '—' : (summaryData?.absent ?? 0)}
            </span>
            <span className="text-xs font-semibold text-slate-400">absentees</span>
          </div>
        </div>

        {/* Late Arrivals */}
        <div className="bg-white rounded-3xl border border-slate-100 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Late Arrivals
            </span>
            <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-700">
              {loading ? '—' : (summaryData?.late ?? 0)}
            </span>
            <span className="text-xs font-semibold text-slate-400">delayed</span>
          </div>
        </div>
      </div>

      {/* Main Daily Attendance Table Card */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#081a30] tracking-tight">
              Floor Attendance for {date}
            </h3>
            <p className="text-xs text-slate-400 font-medium">
              Overall turnout: <strong className="text-slate-800">{summaryData?.attendancePct ?? 0}%</strong>
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search staff in attendance..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all"
            />
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="py-4 px-5">Staff Member</th>
                <th className="py-4 px-5">Check In</th>
                <th className="py-4 px-5">Check Out</th>
                <th className="py-4 px-5">Working Hrs</th>
                <th className="py-4 px-5">Status</th>
                <th className="py-4 px-5">Reason</th>
                <th className="py-4 px-5">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                    <p className="text-xs">Loading attendance records...</p>
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-600">No records found for this date</p>
                    <p className="text-xs text-slate-400 mt-1">Select another day or adjust your search filter.</p>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r, idx) => {
                  const empObj = r.employeeId || {};
                  const empName = empObj.fullName || empObj.name || r.fullName || 'Staff Member';
                  const empCode = safeEmployeeCode(empObj, idx);
                  const { initials, colorClass } = getAvatarInfo(empName);

                  return (
                    <tr key={r._id || idx} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center space-x-3">
                          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-xs shrink-0 ${colorClass}`}>
                            {initials}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 tracking-tight">{empName}</div>
                            <div className="text-[11px] text-[#0c2443] font-mono font-semibold">{empCode}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-xs font-semibold text-slate-800">
                        {r.checkIn || r.punchIn?.time || '—'}
                      </td>

                      <td className="py-4 px-5 text-xs font-semibold text-slate-800">
                        {r.checkOut || r.punchOut?.time || '—'}
                      </td>

                      <td className="py-4 px-5 text-xs text-slate-600">
                        {r.workingHours ? `${r.workingHours}h` : '—'}
                      </td>

                      <td className="py-4 px-5">
                        <StatusPill status={r.status} />
                      </td>

                      <td className="py-4 px-5 text-xs text-slate-500">
                        {r.absenceReason || '—'}
                      </td>

                      <td className="py-4 px-5 text-xs text-slate-400 max-w-[200px] truncate">
                        {r.remarks || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Grid: Employee History Inspector & Monthly Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Employee History Inspector */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-[#081a30]">Employee History Inspector</h4>
                <p className="text-xs text-slate-400 font-medium">View individual past attendance timeline</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">Select Employee</label>
            <div className="relative">
              <select
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-10 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-sm cursor-pointer"
              >
                <option value="">Choose an employee...</option>
                {employees.map((emp, idx) => {
                  const empId = emp._id || emp.id;
                  const empCode = safeEmployeeCode(emp, idx);
                  return (
                    <option key={empId} value={empId}>
                      {emp.fullName || emp.name} ({empCode})
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Timeline List */}
          <div className="max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {employeeHistory.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No history logs recorded for this employee.
              </div>
            ) : (
              employeeHistory.map((h, i) => (
                <div
                  key={h._id || h.dateOnly || i}
                  className="p-3.5 bg-slate-50/70 border border-slate-100 rounded-xl flex items-center justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-800 font-mono">
                      {h.dateOnly || (h.date instanceof Date ? h.date.toISOString().split('T')[0] : String(h.date || '').substring(0, 10))}
                    </span>
                    <div className="text-[11px] text-slate-400">
                      In: {h.checkIn || h.punchIn?.time || '—'} • Out: {h.checkOut || h.punchOut?.time || '—'}
                    </div>
                  </div>
                  <StatusPill status={h.status} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Monthly Performance Breakdown */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-[#081a30]">
                  Monthly Summary ({month.year}-{String(month.month).padStart(2, '0')})
                </h4>
                <p className="text-xs text-slate-400 font-medium">P / A / L distribution and monthly turnout %</p>
              </div>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto rounded-2xl border border-slate-100 custom-scrollbar">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0">
                <tr>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-3 text-center text-emerald-700">P</th>
                  <th className="py-3 px-3 text-center text-rose-600">A</th>
                  <th className="py-3 px-3 text-center text-amber-700">L</th>
                  <th className="py-3 px-4 text-right">Turnout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {monthlySummary.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                      No monthly records compiled for this period.
                    </td>
                  </tr>
                ) : (
                  monthlySummary.map((x, i) => (
                    <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-800">{x.name || x.fullName || 'Staff'}</td>
                      <td className="py-3 px-3 text-center font-bold text-emerald-700">{x.p ?? x.present ?? 0}</td>
                      <td className="py-3 px-3 text-center font-bold text-rose-600">{x.a ?? x.absent ?? 0}</td>
                      <td className="py-3 px-3 text-center font-bold text-amber-700">{x.l ?? x.late ?? 0}</td>
                      <td className="py-3 px-4 text-right font-extrabold text-[#081a30]">
                        {x.pct ?? x.attendanceRate ?? 0}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>
  );
}