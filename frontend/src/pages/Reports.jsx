import React, { useEffect, useState, useRef } from 'react';
import api from '../api/axios.js';
import { todayPKT, downloadBlob } from '../utils/helpers.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  FileSpreadsheet,
  FileText,
  Printer,
  Calendar,
  Filter,
  Users,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Sparkles,
  RefreshCw,
  ArrowUpRight
} from 'lucide-react';

// ================= CUSTOM MODERN DATE PICKER =================
function ModernDatePicker({ value, onChange, placeholder = 'Select date' }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const parsedDate = value ? new Date(value + 'T00:00:00') : new Date();
  const [viewYear, setViewYear] = useState(parsedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsedDate.getMonth());

  useEffect(() => {
    if (value) {
      const d = new Date(value + 'T00:00:00');
      if (!isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const handleSelectDay = (day) => {
    const formatted = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onChange(formatted);
    setOpen(false);
  };

  const handleSetToday = () => {
    const today = todayPKT();
    onChange(today);
    setOpen(false);
  };

  const formattedDisplay = value
    ? new Date(value + 'T00:00:00').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : placeholder;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 transition shadow-xs cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
          <span className="truncate">{formattedDisplay}</span>
        </span>
      </button>

      {open && (
        <div className="absolute left-0 mt-2 z-50 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 animate-in fade-in zoom-in-95">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 hover:bg-slate-100 rounded-lg text-slate-600 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-800">
              {monthNames[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 hover:bg-slate-100 rounded-lg text-slate-600 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase mb-2">
            <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-xs">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="h-7 w-7" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isSelected = value === dateStr;
              return (
                <button
                  key={`day-${day}`}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-7 w-7 rounded-lg font-semibold flex items-center justify-center transition cursor-pointer ${
                    isSelected
                      ? 'bg-sky-600 text-white font-bold shadow-xs'
                      : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={handleSetToday}
              className="text-[11px] font-bold text-sky-600 hover:text-sky-700"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ================= MAIN REPORTS COMPONENT =================
export default function Reports() {
  const [type, setType] = useState('daily');
  const [date, setDate] = useState(todayPKT());
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [empId, setEmpId] = useState('');
  const [emps, setEmps] = useState([]);
  const [daily, setDaily] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [range, setRange] = useState({ start: todayPKT(), end: todayPKT() });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/employees').then((r) => setEmps(r.data || []));
  }, []);

  const load = async () => {
    try {
      setLoading(true);
      if (type === 'daily') {
        const { data } = await api.get(`/reports/daily?date=${date}`);
        setDaily(data.records || []);
      } else if (type === 'range') {
        const { data } = await api.get(
          `/attendance?startDate=${range.start}&endDate=${range.end}${empId ? `&employeeId=${empId}` : ''}`
        );
        setDaily(Array.isArray(data) ? data : data.records || []);
      } else if (type === 'employee') {
        const { data } = await api.get(`/attendance/employee/${empId}`);
        setDaily(Array.isArray(data) ? data : data.records || []);
      } else {
        const { data } = await api.get(
          `/reports/monthly?year=${year}&month=${month}${empId ? `&employeeId=${empId}` : ''}`
        );
        setMonthly(data.summary || []);
      }
    } catch (err) {
      console.error('Failed to load report data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (type !== 'employee' || empId) load();
  }, []);

  // Helper for dynamic professional filenames
  const getCleanFileName = (extension) => {
    const selectedEmp = emps.find((e) => e._id === empId);
    const empName = selectedEmp ? selectedEmp.fullName.replace(/\s+/g, '_') : '';
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = monthNames[parseInt(month, 10) - 1] || month;

    if (type === 'daily') {
      return `CXS_Daily_Attendance_${date}.${extension}`;
    }
    if (type === 'range') {
      return `CXS_Attendance_Report_${range.start}_to_${range.end}${empName ? `_${empName}` : ''}.${extension}`;
    }
    if (type === 'monthly') {
      return `CXS_Monthly_Attendance_${monthName}_${year}${empName ? `_${empName}` : ''}.${extension}`;
    }
    if (type === 'employee') {
      return `CXS_Staff_Attendance_${empName || 'Staff'}_${todayPKT()}.${extension}`;
    }
    return `CXS_Attendance_Report_${todayPKT()}.${extension}`;
  };

  // Styled Excel Export
  const handleExportExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Attendance Report');

    // Title Row
    ws.mergeCells('A1:I1');
    const titleCell = ws.getCell('A1');
    titleCell.value = 'CYBERX SOFT (PVT) LTD — ATTENDANCE REPORT';
    titleCell.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF081A30' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 30;

    // Subtitle Info Row
    ws.mergeCells('A2:I2');
    const subCell = ws.getCell('A2');
    subCell.value = `Report Type: ${type.toUpperCase()} | Generated: ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })} (PKT)`;
    subCell.font = { name: 'Arial', size: 10, italic: true, color: { argb: 'FF475569' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 20;

    ws.addRow([]); // Blank spacer

    if (type === 'monthly') {
      const headerRow = ws.addRow(['Emp ID', 'Staff Name', 'Work Days', 'Present', 'Absent', 'Late', 'Half Day', 'Leave', 'Net Hours', 'Turnout %']);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D2A4E' } };
      headerRow.alignment = { horizontal: 'center', vertical: 'middle' };

      monthly.forEach((s) => {
        ws.addRow([s.eid, s.name, s.wd, s.p, s.a, s.l, s.h, s.lv, s.hrs, `${s.pct}%`]);
      });
    } else {
      const headerRow = ws.addRow(['Emp ID', 'Staff Name', 'Date', 'Check In', 'Check Out', 'Working Hours', 'Status', 'Absence Reason', 'Remarks']);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D2A4E' } };
      headerRow.alignment = { horizontal: 'center', vertical: 'middle' };

      daily.forEach((r) => {
        ws.addRow([
          r.employeeId?.employeeId || '-',
          r.employeeId?.fullName || '-',
          r.dateOnly,
          r.checkIn || '-',
          r.checkOut || '-',
          r.workingHours || 0,
          r.status,
          r.absenceReason || '-',
          r.remarks || '-'
        ]);
      });
    }

    // Auto-fit column widths
    ws.columns.forEach((column) => {
      let maxLen = 14;
      column.eachCell({ includeEmpty: true }, (cell) => {
        const val = cell.value ? String(cell.value) : '';
        if (val.length > maxLen) maxLen = val.length;
      });
      column.width = Math.min(maxLen + 4, 35);
    });

    const buf = await wb.xlsx.writeBuffer();
    downloadBlob(buf, getCleanFileName('xlsx'));
  };

  // Styled PDF Export
  const handleExportPdf = () => {
    const doc = new jsPDF(type === 'monthly' ? 'landscape' : 'landscape');
    
    // Header Branding
    doc.setFontSize(16);
    doc.setTextColor(8, 26, 48);
    doc.text('CyberX Soft — Attendance Report', 14, 15);
    
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Report Type: ${type.toUpperCase()} • Generated on: ${new Date().toLocaleString()} (PKT)`, 14, 22);

    if (type === 'monthly') {
      autoTable(doc, {
        startY: 28,
        head: [['Emp ID', 'Staff Name', 'Work Days', 'Present', 'Absent', 'Late', 'Half Day', 'Leave', 'Net Hours', 'Turnout %']],
        body: monthly.map((s) => [s.eid, s.name, s.wd, s.p, s.a, s.l, s.h, s.lv, `${s.hrs}h`, `${s.pct}%`]),
        theme: 'striped',
        headStyles: { fillColor: [8, 26, 48], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 8, cellPadding: 2.5 }
      });
    } else {
      autoTable(doc, {
        startY: 28,
        head: [['Emp ID', 'Staff Name', 'Date', 'Check In', 'Check Out', 'Hours', 'Status', 'Reason']],
        body: daily.map((r) => [
          r.employeeId?.employeeId || '-',
          r.employeeId?.fullName || '-',
          r.dateOnly,
          r.checkIn || '-',
          r.checkOut || '-',
          `${r.workingHours || 0}h`,
          r.status,
          r.absenceReason || '-'
        ]),
        theme: 'striped',
        headStyles: { fillColor: [8, 26, 48], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 8, cellPadding: 2.5 }
      });
    }

    doc.save(getCleanFileName('pdf'));
  };

  // Calculation for summary metric stats
  const totalRecords = type === 'monthly' ? monthly.length : daily.length;
  const presentCount = type === 'monthly'
    ? monthly.reduce((acc, m) => acc + (m.p || 0), 0)
    : daily.filter((d) => d.status === 'Present' || d.status === 'Late').length;
  const lateCount = type === 'monthly'
    ? monthly.reduce((acc, m) => acc + (m.l || 0), 0)
    : daily.filter((d) => d.status === 'Late').length;
  const totalHours = type === 'monthly'
    ? monthly.reduce((acc, m) => acc + (m.hrs || 0), 0).toFixed(1)
    : daily.reduce((acc, d) => acc + (d.workingHours || 0), 0).toFixed(1);

  return (
    <div className="w-full max-w-full space-y-6">
      {/* Top Filter and Controls Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-sm no-print">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Report Filter Options</h2>
              <p className="text-[11px] text-slate-400">Select report criteria to query logs and generate downloads</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-2 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl border border-emerald-200/80 transition cursor-pointer"
              title="Download Excel Sheet"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span className="hidden sm:inline">Export Excel</span>
            </button>

            <button
              onClick={handleExportPdf}
              className="flex items-center gap-2 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold rounded-xl border border-rose-200/80 transition cursor-pointer"
              title="Download PDF Document"
            >
              <FileText className="w-4 h-4 text-rose-600" />
              <span className="hidden sm:inline">Export PDF</span>
            </button>

            <button
              onClick={() => window.print()}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
              title="Print Document"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          {/* Report Type */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Report Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="daily">Daily Attendance</option>
              <option value="range">Date Range</option>
              <option value="monthly">Monthly Summary</option>
              <option value="employee">Staff Specific</option>
            </select>
          </div>

          {/* Conditional Date Pickers */}
          {type === 'daily' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Attendance Date
              </label>
              <ModernDatePicker value={date} onChange={setDate} />
            </div>
          )}

          {type === 'range' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Start Date
                </label>
                <ModernDatePicker
                  value={range.start}
                  onChange={(d) => setRange({ ...range, start: d })}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  End Date
                </label>
                <ModernDatePicker
                  value={range.end}
                  onChange={(d) => setRange({ ...range, end: d })}
                />
              </div>
            </>
          )}

          {type === 'monthly' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Month
                </label>
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                >
                  <option value="1">January</option>
                  <option value="2">February</option>
                  <option value="3">March</option>
                  <option value="4">April</option>
                  <option value="5">May</option>
                  <option value="6">June</option>
                  <option value="7">July</option>
                  <option value="8">August</option>
                  <option value="9">September</option>
                  <option value="10">October</option>
                  <option value="11">November</option>
                  <option value="12">December</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Year
                </label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  placeholder="Year"
                />
              </div>
            </>
          )}

          {/* Employee Filter */}
          {type !== 'daily' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Staff Filter
              </label>
              <select
                value={empId}
                onChange={(e) => setEmpId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="">All Employees</option>
                {emps.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.fullName} ({e.employeeId})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Generate Button */}
          <div>
            <button
              onClick={load}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Querying...' : 'Generate Report'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 no-print">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Records</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">{totalRecords}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Present</span>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{presentCount}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Late Arrivals</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">{lateCount}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Productive Hours</span>
          <div className="text-2xl font-bold text-sky-600 mt-1">{totalHours} hrs</div>
        </div>
      </div>

      {/* Report Records Table */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-sm">
        {type === 'monthly' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Emp ID</th>
                  <th className="py-3 px-4">Staff Name</th>
                  <th className="py-3 px-4">Work Days</th>
                  <th className="py-3 px-4">Present</th>
                  <th className="py-3 px-4">Absent</th>
                  <th className="py-3 px-4">Late</th>
                  <th className="py-3 px-4">Half Day</th>
                  <th className="py-3 px-4">Leave</th>
                  <th className="py-3 px-4">Net Hours</th>
                  <th className="py-3 px-4 text-right">Turnout Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthly.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-slate-400 text-xs">
                      No monthly records found for the selected month/year.
                    </td>
                  </tr>
                ) : (
                  monthly.map((s, i) => (
                    <tr key={i} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-semibold text-slate-500">{s.eid}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{s.name}</td>
                      <td className="py-3 px-4 font-medium text-slate-600">{s.wd}</td>
                      <td className="py-3 px-4 font-bold text-emerald-600">{s.p}</td>
                      <td className="py-3 px-4 font-bold text-rose-600">{s.a}</td>
                      <td className="py-3 px-4 font-bold text-amber-600">{s.l}</td>
                      <td className="py-3 px-4 font-medium text-sky-600">{s.h}</td>
                      <td className="py-3 px-4 font-medium text-purple-600">{s.lv}</td>
                      <td className="py-3 px-4 font-bold text-slate-800">{s.hrs}h</td>
                      <td className="py-3 px-4 text-right font-bold text-sky-600">{s.pct}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Emp ID</th>
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Check In</th>
                  <th className="py-3 px-4">Check Out</th>
                  <th className="py-3 px-4">Shift Hours</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {daily.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400 text-xs">
                      No attendance records found for this query filter.
                    </td>
                  </tr>
                ) : (
                  daily.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-semibold text-slate-500">
                        {r.employeeId?.employeeId || '-'}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {r.employeeId?.fullName || 'Staff Member'}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-600">{r.dateOnly}</td>
                      <td className="py-3 px-4 font-medium text-slate-700">{r.checkIn || '--:--'}</td>
                      <td className="py-3 px-4 font-medium text-slate-700">{r.checkOut || '--:--'}</td>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {r.workingHours ? `${r.workingHours}h` : '0h'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">{r.absenceReason || '-'}</td>
                      <td className="py-3 px-4 text-xs text-slate-400">{r.remarks || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}