import React, { useState, useEffect, useMemo } from 'react';
import api from '../api/axios.js';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ShieldCheck,
  Plus,
  Search,
  Filter,
  Download,
  FileSpreadsheet,
  FileText,
  Clock,
  Calendar,
  ExternalLink,
  Edit2,
  Trash2,
  X,
  Award,
  AlertCircle,
  TrendingUp,
  UserCheck,
  Printer,
  User
} from 'lucide-react';

// Formatted content component that renders bullet points cleanly in the UI
function FormattedContent({ text }) {
  if (!text) return null;
  const lines = String(text).split('\n');

  return (
    <div className="space-y-1 text-xs leading-relaxed text-slate-700">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        // Bullet detection (- or * or •)
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0 mt-1.5"></span>
              <span>{trimmed.replace(/^[-*•]\s+/, '')}</span>
            </div>
          );
        }

        // Numbered list detection (1., 2.)
        if (/^\d+\.\s+/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s+(.*)/);
          return (
            <div key={idx} className="flex items-start gap-2 pl-1.5 font-medium">
              <span className="text-sky-600 font-bold shrink-0">{match[1]}</span>
              <span>{match[2]}</span>
            </div>
          );
        }

        return <p key={idx}>{line}</p>;
      })}
    </div>
  );
}

export default function AdminWorkTracking() {
  const [logs, setLogs] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editLog, setEditLog] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('all');
  const [selectedRating, setSelectedRating] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    employeeId: '',
    employeeModel: 'Employee',
    date: new Date().toISOString().split('T')[0],
    title: '',
    workAccomplished: '',
    category: 'Development',
    rating: 'Good',
    hoursSpent: 0,
    deliverableLink: '',
    confidentialNotes: ''
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [logsRes, staffRes] = await Promise.all([
        api.get('/admin-work-logs', {
          params: {
            employeeId: selectedStaff !== 'all' ? selectedStaff : undefined,
            rating: selectedRating !== 'all' ? selectedRating : undefined,
            category: selectedCategory !== 'all' ? selectedCategory : undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            search: search.trim() || undefined
          }
        }),
        api.get('/admin-work-logs/staff')
      ]);

      setLogs(logsRes.data?.data || []);
      setStaffList(staffRes.data?.data || []);
    } catch (err) {
      console.error('Failed to load oversight records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedStaff, selectedRating, selectedCategory, startDate, endDate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchData();
  };

  const handleOpenCreateModal = () => {
    setEditLog(null);
    setFormData({
      employeeId: staffList[0]?._id || '',
      employeeModel: staffList[0]?.model || 'Employee',
      date: new Date().toISOString().split('T')[0],
      title: '',
      workAccomplished: '',
      category: 'Development',
      rating: 'Good',
      hoursSpent: 0,
      deliverableLink: '',
      confidentialNotes: ''
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (log) => {
    setEditLog(log);
    setFormData({
      employeeId: log.employee?._id || log.employee || '',
      employeeModel: log.employeeModel || 'Employee',
      date: new Date(log.date).toISOString().split('T')[0],
      title: log.title || '',
      workAccomplished: log.workAccomplished || '',
      category: log.category || 'Development',
      rating: log.rating || 'Good',
      hoursSpent: log.hoursSpent || 0,
      deliverableLink: log.deliverableLink || '',
      confidentialNotes: log.confidentialNotes || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.employeeId || !formData.title || !formData.workAccomplished) {
      alert('Please fill out Employee, Title, and Work Accomplished fields.');
      return;
    }

    try {
      setSubmitting(true);
      if (editLog) {
        await api.put(`/admin-work-logs/${editLog._id}`, formData);
      } else {
        await api.post('/admin-work-logs', formData);
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this confidential work entry?')) return;
    try {
      await api.delete(`/admin-work-logs/${id}`);
      fetchData();
    } catch (err) {
      alert('Failed to delete entry.');
    }
  };

  // ==========================================
  // 1. CLEAN PDF GENERATION (All or Individual)
  // ==========================================
  const generatePDF = (targetLogs = logs, individualStaff = null) => {
    if (!targetLogs || targetLogs.length === 0) {
      alert('No records available to generate PDF.');
      return;
    }

    // Landscape orientation for clean, readable tabular data
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    const reportScope = individualStaff
      ? `INDIVIDUAL: ${individualStaff.name} (${individualStaff.code || 'N/A'})`
      : selectedStaff !== 'all'
      ? `INDIVIDUAL: ${targetLogs[0]?.employeeNameCache || 'Staff'}`
      : 'ALL EMPLOYEES';

    const timestamp = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    // 1. Header Title matching Screenshot 2
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text('CyberX Soft — Work Oversight & Evaluation Report', 14, 15);

    // 2. Subtitle info
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(`Report Type: ${reportScope}  •  Generated on: ${timestamp} (PKT)`, 14, 21);

    // 3. Prepare Table Data
    const tableHeaders = [
      ['Emp ID', 'Staff Name', 'Date', 'Task / Milestone', 'Category', 'Hours', 'Rating', 'Work Summary & Deliverables']
    ];

    const tableRows = targetLogs.map((log) => {
      const dateStr = new Date(log.date).toISOString().split('T')[0];
      const hoursStr = log.hoursSpent ? `${log.hoursSpent}h` : '0h';
      
      // Combine work accomplished with any deliverable link
      let summary = log.workAccomplished || '';
      if (log.deliverableLink) {
        summary += `\n[Link: ${log.deliverableLink}]`;
      }
      if (log.confidentialNotes) {
        summary += `\n[Private Note: ${log.confidentialNotes}]`;
      }

      return [
        log.employeeCodeCache || 'N/A',
        log.employeeNameCache || 'Staff',
        dateStr,
        log.title || 'Untitled',
        log.category || 'Development',
        hoursStr,
        log.rating || 'Good',
        summary
      ];
    });

    // 4. AutoTable Configuration matching Screenshot 2 exactly
    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: 26,
      theme: 'plain',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: 3,
        textColor: [30, 41, 59], // slate-800
        valign: 'top',
        overflow: 'linebreak'
      },
      headStyles: {
        fillColor: [12, 36, 67], // #0c2443 Dark Navy from Screenshot 2
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
        halign: 'left'
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252] // #f8fafc slate-50
      },
      columnStyles: {
        0: { cellWidth: 22 }, // Emp ID
        1: { cellWidth: 32 }, // Staff Name
        2: { cellWidth: 22 }, // Date
        3: { cellWidth: 42, fontStyle: 'bold' }, // Task Title
        4: { cellWidth: 24 }, // Category
        5: { cellWidth: 16, halign: 'center' }, // Hours
        6: { cellWidth: 26 }, // Rating
        7: { cellWidth: 'auto' } // Work Accomplished
      },
      didDrawPage: (data) => {
        // Footer page numbering
        const pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Page ${data.pageNumber} of ${pageCount} — Confidential Management Journal`,
          doc.internal.pageSize.width - 14,
          doc.internal.pageSize.height - 8,
          { align: 'right' }
        );
      }
    });

    const filename = individualStaff
      ? `CyberX_Work_Oversight_${individualStaff.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`
      : `CyberX_Work_Oversight_${new Date().toISOString().split('T')[0]}.pdf`;

    doc.save(filename);
  };

  // Helper to trigger individual export for a specific log
  const exportSingleStaffPDF = (log) => {
    const singleStaffLogs = logs.filter(
      (l) => (l.employee?._id || l.employee) === (log.employee?._id || log.employee)
    );
    generatePDF(singleStaffLogs, {
      name: log.employeeNameCache || 'Staff',
      code: log.employeeCodeCache || 'N/A'
    });
  };

  // ==========================================
  // 2. EXCEL (.XLSX) EXPORT
  // ==========================================
  const exportExcel = async () => {
    if (!logs.length) {
      alert('No data available to export.');
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Work Oversight Journal');

    worksheet.columns = [
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Staff Name', key: 'name', width: 22 },
      { header: 'Staff ID', key: 'code', width: 14 },
      { header: 'Department', key: 'dept', width: 18 },
      { header: 'Work Title', key: 'title', width: 28 },
      { header: 'Category', key: 'category', width: 16 },
      { header: 'Rating', key: 'rating', width: 18 },
      { header: 'Hours Spent', key: 'hours', width: 14 },
      { header: 'Work Accomplished', key: 'accomplished', width: 45 },
      { header: 'Deliverable Link', key: 'link', width: 30 },
      { header: 'Confidential Notes', key: 'notes', width: 35 }
    ];

    // Header Styling
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0C2443' }
    };

    logs.forEach((log) => {
      worksheet.addRow({
        date: new Date(log.date).toLocaleDateString(),
        name: log.employeeNameCache || 'Staff',
        code: log.employeeCodeCache || 'N/A',
        dept: log.departmentCache || '-',
        title: log.title,
        category: log.category,
        rating: log.rating,
        hours: log.hoursSpent || 0,
        accomplished: log.workAccomplished,
        link: log.deliverableLink || '',
        notes: log.confidentialNotes || ''
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CyberX_Work_Oversight_${new Date().toISOString().split('T')[0]}.xlsx`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Quick Metrics
  const stats = useMemo(() => {
    const totalEntries = logs.length;
    const totalHours = logs.reduce((acc, l) => acc + (Number(l.hoursSpent) || 0), 0);
    const exceptionalCount = logs.filter((l) => l.rating === 'Exceptional').length;
    const reviewCount = logs.filter((l) => l.rating === 'Under Review' || l.rating === 'Needs Improvement').length;
    return { totalEntries, totalHours, exceptionalCount, reviewCount };
  }, [logs]);

  const ratingColors = {
    Exceptional: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Good: 'bg-sky-50 text-sky-700 border-sky-200',
    Satisfactory: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'Needs Improvement': 'bg-amber-50 text-amber-700 border-amber-200',
    'Under Review': 'bg-rose-50 text-rose-700 border-rose-200'
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="bg-gradient-to-r from-[#081a30] via-[#0c2443] to-[#123866] rounded-2xl p-5 sm:p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-widest text-sky-300 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            Admin & Incharge Confidential
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">Work Oversight & Evaluation Journal</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Log official staff work records, evaluate output quality, calculate billable hours, and store confidential appraisal notes hidden from employee portals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={exportExcel}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold flex items-center gap-2 transition"
            title="Download Excel Sheet"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Export Excel</span>
          </button>
          
          <button
            onClick={() => generatePDF(logs, null)}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold flex items-center gap-2 transition"
            title="Download Clean PDF Report"
          >
            <FileText className="w-4 h-4 text-rose-400" />
            <span>{selectedStaff !== 'all' ? 'Export Staff PDF' : 'Export All PDF'}</span>
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold flex items-center gap-2 shadow-md shadow-sky-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Log Staff Work</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Records</p>
          <p className="text-2xl font-black text-slate-800 mt-1">{stats.totalEntries}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Hours Tracked</p>
          <p className="text-2xl font-black text-sky-600 mt-1">
            {stats.totalHours.toFixed(1)} <span className="text-xs font-medium text-slate-400">hrs</span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Exceptional Output</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{stats.exceptionalCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Under Review / Flags</p>
          <p className="text-2xl font-black text-rose-600 mt-1">{stats.reviewCount}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search title, details, notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
            />
          </form>

          {/* Staff Filter */}
          <select
            value={selectedStaff}
            onChange={(e) => setSelectedStaff(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="all">All Staff Members</option>
            {staffList.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.code || 'Staff'})
              </option>
            ))}
          </select>

          {/* Rating Filter */}
          <select
            value={selectedRating}
            onChange={(e) => setSelectedRating(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="all">All Performance Ratings</option>
            <option value="Exceptional">Exceptional</option>
            <option value="Good">Good</option>
            <option value="Satisfactory">Satisfactory</option>
            <option value="Needs Improvement">Needs Improvement</option>
            <option value="Under Review">Under Review</option>
          </select>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="all">All Categories</option>
            <option value="Development">Development</option>
            <option value="Bug Fix">Bug Fix</option>
            <option value="Design">Design</option>
            <option value="Meeting">Meeting</option>
            <option value="Research">Research</option>
            <option value="DevOps">DevOps</option>
            <option value="Documentation">Documentation</option>
            <option value="Review">Review</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Date Filter & Clear */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-xs">
          <span className="text-slate-400 font-semibold">Date Range:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium text-xs"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium text-xs"
          />
          {(startDate || endDate || search || selectedStaff !== 'all' || selectedRating !== 'all' || selectedCategory !== 'all') && (
            <button
              onClick={() => {
                setSearch('');
                setSelectedStaff('all');
                setSelectedRating('all');
                setSelectedCategory('all');
                setStartDate('');
                setEndDate('');
              }}
              className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-bold text-[11px] hover:bg-rose-100 transition"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Logs Table / Cards */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 flex flex-col items-center justify-center">
          <div className="w-8 h-8 border-3 border-sky-500 border-t-transparent rounded-full animate-spin mb-2"></div>
          <p className="text-xs font-semibold text-slate-400">Loading journal records...</p>
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
          <ShieldCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-700">No oversight records found</p>
          <p className="text-xs text-slate-400 mt-1">Click "Log Staff Work" above to record employee tasks and performance notes.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <div
              key={log._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:border-slate-300 transition space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#081a30] text-sky-400 font-black text-xs flex items-center justify-center shrink-0">
                    {(log.employeeNameCache || 'EM').substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{log.employeeNameCache || 'Staff Member'}</p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        {log.employeeCodeCache || 'ID-N/A'}
                      </span>
                      {log.departmentCache && (
                        <span className="text-[10px] text-slate-400 hidden sm:inline">• {log.departmentCache}</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {new Date(log.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className={`px-2.5 py-1 rounded-xl text-xs font-bold border ${ratingColors[log.rating] || 'bg-slate-100 text-slate-700'}`}>
                    {log.rating}
                  </span>
                  <span className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                    {log.category}
                  </span>

                  {/* Individual Staff PDF Button */}
                  <button
                    onClick={() => exportSingleStaffPDF(log)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Export Individual PDF for this Staff Member"
                  >
                    <FileText className="w-4 h-4 text-rose-500" />
                  </button>

                  <button
                    onClick={() => handleOpenEditModal(log)}
                    className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-slate-100 rounded-lg transition"
                    title="Edit Record"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(log._id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete Record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Title and Hours */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{log.title}</h4>
                </div>
                {log.hoursSpent > 0 && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 shrink-0">
                    <Clock className="w-3.5 h-3.5 text-sky-500" />
                    <span>{log.hoursSpent} hrs</span>
                  </div>
                )}
              </div>

              {/* Work Accomplished with Bullet Points */}
              <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-100">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Work Accomplished:</p>
                <FormattedContent text={log.workAccomplished} />
              </div>

              {/* Confidential Admin Notes */}
              {log.confidentialNotes && (
                <div className="bg-amber-50/60 rounded-xl p-3 border border-amber-200/70">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                    Confidential Admin Appraisal:
                  </p>
                  <FormattedContent text={log.confidentialNotes} />
                </div>
              )}

              {/* Deliverable Link */}
              {log.deliverableLink && (
                <div className="pt-1">
                  <a
                    href={log.deliverableLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 underline underline-offset-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Output Deliverable / Repository</span>
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto custom-scrollbar animate-in fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editLog ? 'Edit Work Oversight Record' : 'Record Staff Work & Evaluation'}
                </h3>
                <p className="text-xs text-slate-400">Strictly confidential to Management and Admin</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Employee & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Employee / Staff *</label>
                  <select
                    value={formData.employeeId}
                    onChange={(e) => {
                      const selected = staffList.find((s) => s._id === e.target.value);
                      setFormData({
                        ...formData,
                        employeeId: e.target.value,
                        employeeModel: selected?.model || 'Employee'
                      });
                    }}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="">Select Employee</option>
                    {staffList.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({s.code || 'Staff'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date of Work *</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Title & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Task / Milestone Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. Completed Auth Module Refactoring"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="Development">Development</option>
                    <option value="Bug Fix">Bug Fix</option>
                    <option value="Design">Design</option>
                    <option value="Meeting">Meeting</option>
                    <option value="Research">Research</option>
                    <option value="DevOps">DevOps</option>
                    <option value="Documentation">Documentation</option>
                    <option value="Review">Review</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Rating & Hours */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Performance Evaluation</label>
                  <select
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="Exceptional">Exceptional</option>
                    <option value="Good">Good</option>
                    <option value="Satisfactory">Satisfactory</option>
                    <option value="Needs Improvement">Needs Improvement</option>
                    <option value="Under Review">Under Review</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hours Spent</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    placeholder="e.g. 4.5"
                    value={formData.hoursSpent}
                    onChange={(e) => setFormData({ ...formData, hoursSpent: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Work Accomplished */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Work Accomplished (Multi-line & Bullet points supported) *
                </label>
                <textarea
                  rows={4}
                  placeholder="Enter details. Use '-' for bullets or '1.' for numbered lists:&#10;- Configured JWT token security&#10;- Optimized attendance database query by 40%&#10;- Conducted manual QA tests"
                  value={formData.workAccomplished}
                  onChange={(e) => setFormData({ ...formData, workAccomplished: e.target.value })}
                  required
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 leading-relaxed"
                />
              </div>

              {/* Deliverable Link */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deliverable / PR / Figma Link (Optional)</label>
                <input
                  type="url"
                  placeholder="https://github.com/... or https://figma.com/..."
                  value={formData.deliverableLink}
                  onChange={(e) => setFormData({ ...formData, deliverableLink: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {/* Confidential Notes */}
              <div>
                <label className="block text-xs font-bold text-amber-800 mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  Confidential Admin Notes (Private from Employee)
                </label>
                <textarea
                  rows={2}
                  placeholder="Internal observations, quality remarks, blocker analysis, or performance review commentary..."
                  value={formData.confidentialNotes}
                  onChange={(e) => setFormData({ ...formData, confidentialNotes: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-amber-50/50 border border-amber-200 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#081a30] hover:bg-[#0c2443] text-white text-xs font-bold shadow-md transition disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editLog ? 'Update Record' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}