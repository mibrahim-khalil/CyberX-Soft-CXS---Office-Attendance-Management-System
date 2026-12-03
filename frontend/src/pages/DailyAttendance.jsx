import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  Save,
  Users,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  AlertCircle,
  Filter
} from 'lucide-react';
import api from '../api/axios.js';

export default function DailyAttendance() {
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Dedicated Unclipped Time Modal State
  const [timeModal, setTimeModal] = useState({
    isOpen: false,
    empId: null,
    empName: '',
    field: 'checkIn', // 'checkIn' or 'checkOut'
    hours: '09',
    minutes: '00',
    period: 'AM'
  });

  useEffect(() => {
    fetchAttendanceData(selectedDate);
  }, [selectedDate]);

  // Fetch employees and attendance records for selected date
  const fetchAttendanceData = async (dateStr) => {
    setLoading(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const [empRes, attRes] = await Promise.all([
        api.get('/employees').catch(() => ({ data: { employees: [] } })),
        api.get(`/attendance?date=${dateStr}`).catch(() => ({ data: { attendance: [] } }))
      ]);

      const empList = empRes.data?.employees || empRes.data || [];
      const attList = attRes.data?.attendance || attRes.data || [];

      setEmployees(empList);

      // Merge records so every employee shows up in the roster
      const merged = empList.map((emp) => {
        const existing = attList.find(
          (a) =>
            (typeof a.employeeId === 'object' ? a.employeeId?._id : a.employeeId) ===
            (emp._id || emp.id)
        );

        return {
          employeeId: emp._id || emp.id,
          employeeCode: emp.employeeCode || 'EMP',
          fullName: emp.fullName || emp.name,
          department: emp.department || 'General',
          designation: emp.designation || 'Staff',
          checkIn: existing?.checkIn || '',
          checkOut: existing?.checkOut || '',
          status: existing?.status || 'Present',
          absenceReason: existing?.absenceReason || 'None',
          remarks: existing?.remarks || ''
        };
      });

      setRecords(merged);
    } catch (err) {
      console.error('Error fetching attendance data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Date controls
  const handlePrevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  // Quick batch actions
  const handleMarkAllPresent = () => {
    setRecords((prev) =>
      prev.map((r) => ({
        ...r,
        status: 'Present',
        checkIn: r.checkIn || '09:00 AM'
      }))
    );
  };

  // Open Time Modal for Check In or Check Out
  const openTimePicker = (empId, empName, field, currentValue) => {
    let hours = '09';
    let minutes = '00';
    let period = 'AM';

    if (currentValue && currentValue.includes(':')) {
      const parts = currentValue.trim().split(' ');
      const timeParts = parts[0].split(':');
      hours = timeParts[0].padStart(2, '0');
      minutes = timeParts[1] ? timeParts[1].padStart(2, '0') : '00';
      period = parts[1] ? parts[1].toUpperCase() : 'AM';
    }

    setTimeModal({
      isOpen: true,
      empId,
      empName,
      field,
      hours,
      minutes,
      period
    });
  };

  // Apply time selection from Modal
  const applyTime = (timeString) => {
    if (!timeModal.empId) return;

    setRecords((prev) =>
      prev.map((r) => {
        if (r.employeeId === timeModal.empId) {
          return {
            ...r,
            [timeModal.field]: timeString
          };
        }
        return r;
      })
    );

    setTimeModal((p) => ({ ...p, isOpen: false }));
  };

  // Save All Changes
  const handleSaveAll = async () => {
    setSaving(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const payload = {
        date: selectedDate,
        records: records.map((r) => ({
          employeeId: r.employeeId,
          checkIn: r.checkIn,
          checkOut: r.checkOut,
          status: r.status,
          absenceReason: r.absenceReason,
          remarks: r.remarks
        }))
      };

      await api.post('/attendance/bulk', payload).catch(async () => {
        // Fallback: save one by one if bulk is not defined
        for (const item of payload.records) {
          await api.post('/attendance', { ...item, date: selectedDate });
        }
      });

      setStatusMessage({
        type: 'success',
        text: `Attendance for ${selectedDate} saved successfully!`
      });

      setTimeout(() => setStatusMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      console.error('Error saving attendance:', err);
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save attendance changes'
      });
    } finally {
      setSaving(false);
    }
  };

  // Format date display (e.g. "Thursday, Mar 12, 2026")
  const formattedDate = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="w-full space-y-6 pb-16 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* ACTION BAR: Date Switcher & Action Buttons */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Date Selector */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={handlePrevDay}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors"
            title="Previous Day"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2.5 px-4 py-2 bg-slate-50 border border-slate-200/80 rounded-xl">
            <CalendarIcon className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
            />
            <span className="text-xs text-slate-400 hidden sm:inline">({formattedDate})</span>
          </div>

          <button
            onClick={handleNextDay}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors"
            title="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={handleToday}
            className="px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-700"
          >
            Today
          </button>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
          <button
            onClick={handleMarkAllPresent}
            className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all active:scale-95"
          >
            <Users className="w-4 h-4 text-slate-500" />
            <span>Mark All Present</span>
          </button>

          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="px-5 py-2 bg-[#0b132b] hover:bg-[#1c2541] text-white rounded-xl text-sm font-semibold flex items-center gap-2 transition-all shadow-sm active:scale-95 disabled:opacity-50"
          >
            {saving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4 text-white" />
            )}
            <span>Save All Changes</span>
          </button>
        </div>
      </div>

      {/* STATUS BANNER */}
      {statusMessage.text && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* ATTENDANCE ROSTER TABLE */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto min-h-[320px]">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-xs font-semibold uppercase text-slate-400 tracking-wider">
              <tr>
                <th className="py-4 px-6 min-w-[200px]">Employee</th>
                <th className="py-4 px-6 min-w-[150px]">Check In</th>
                <th className="py-4 px-6 min-w-[150px]">Check Out</th>
                <th className="py-4 px-6 min-w-[160px]">Status</th>
                <th className="py-4 px-6 min-w-[170px]">Absence Reason</th>
                <th className="py-4 px-6 min-w-[200px]">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-16 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                    Loading daily attendance roster...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-16 text-center text-slate-400">
                    No active employees registered in staff directory.
                  </td>
                </tr>
              ) : (
                records.map((r, idx) => (
                  <tr key={r.employeeId || idx} className="hover:bg-slate-50/50 transition-colors">
                    {/* Employee Profile */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#0b132b] text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {(r.fullName || 'E').substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 leading-snug">{r.fullName}</p>
                          <p className="text-xs text-slate-400">{r.employeeCode}</p>
                        </div>
                      </div>
                    </td>

                    {/* Check In Button */}
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() =>
                          openTimePicker(r.employeeId, r.fullName, 'checkIn', r.checkIn)
                        }
                        className={`w-full max-w-[140px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                          r.checkIn
                            ? 'bg-blue-50/60 border-blue-200 text-blue-900'
                            : 'bg-slate-50 border-slate-200/80 text-slate-400 hover:border-slate-300'
                        }`}
                      >
                        <span className="font-mono">{r.checkIn || '--:--'}</span>
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </td>

                    {/* Check Out Button */}
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() =>
                          openTimePicker(r.employeeId, r.fullName, 'checkOut', r.checkOut)
                        }
                        className={`w-full max-w-[140px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                          r.checkOut
                            ? 'bg-indigo-50/60 border-indigo-200 text-indigo-900'
                            : 'bg-slate-50 border-slate-200/80 text-slate-400 hover:border-slate-300'
                        }`}
                      >
                        <span className="font-mono">{r.checkOut || '--:--'}</span>
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </td>

                    {/* Attendance Status */}
                    <td className="py-4 px-6">
                      <select
                        value={r.status}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRecords((prev) =>
                            prev.map((row) =>
                              row.employeeId === r.employeeId ? { ...row, status: val } : row
                            )
                          );
                        }}
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#0b132b]/20 ${
                          r.status === 'Present'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : r.status === 'Late'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : r.status === 'Half Day'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : r.status === 'Absent'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-purple-50 text-purple-700 border-purple-200'
                        }`}
                      >
                        <option value="Present">Present</option>
                        <option value="Late">Late</option>
                        <option value="Half Day">Half Day</option>
                        <option value="Absent">Absent</option>
                        <option value="On Leave">On Leave</option>
                        <option value="Holiday">Holiday</option>
                      </select>
                    </td>

                    {/* Absence Reason */}
                    <td className="py-4 px-6">
                      <select
                        value={r.absenceReason}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRecords((prev) =>
                            prev.map((row) =>
                              row.employeeId === r.employeeId
                                ? { ...row, absenceReason: val }
                                : row
                            )
                          );
                        }}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0b132b]/20"
                      >
                        <option value="None">None / -</option>
                        <option value="Sick Leave">Sick Leave</option>
                        <option value="Casual Leave">Casual Leave</option>
                        <option value="Emergency">Emergency</option>
                        <option value="Official Duty">Official Duty</option>
                        <option value="Unannounced">Unannounced</option>
                      </select>
                    </td>

                    {/* Remarks Input */}
                    <td className="py-4 px-6">
                      <input
                        type="text"
                        placeholder="Add remarks..."
                        value={r.remarks}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRecords((prev) =>
                            prev.map((row) =>
                              row.employeeId === r.employeeId ? { ...row, remarks: val } : row
                            )
                          );
                        }}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0b132b]/20"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* UNCLIPPED TIME PICKER MODAL */}
      {timeModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Set {timeModal.field === 'checkIn' ? 'Check In' : 'Check Out'} Time
                </h3>
                <p className="text-xs text-slate-400">{timeModal.empName}</p>
              </div>
              <button
                onClick={() => setTimeModal((p) => ({ ...p, isOpen: false }))}
                className="w-8 h-8 rounded-lg hover:bg-slate-200/60 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Hour, Minute, Period Selectors */}
              <div className="flex items-center justify-center gap-3">
                {/* Hours */}
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">Hour</span>
                  <select
                    value={timeModal.hours}
                    onChange={(e) => setTimeModal({ ...timeModal, hours: e.target.value })}
                    className="w-16 py-2.5 text-center text-lg font-bold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0b132b]/20 text-slate-900"
                  >
                    {[
                      '01', '02', '03', '04', '05', '06',
                      '07', '08', '09', '10', '11', '12'
                    ].map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>

                <span className="text-xl font-bold text-slate-400 mt-4">:</span>

                {/* Minutes */}
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">Minute</span>
                  <select
                    value={timeModal.minutes}
                    onChange={(e) => setTimeModal({ ...timeModal, minutes: e.target.value })}
                    className="w-16 py-2.5 text-center text-lg font-bold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0b132b]/20 text-slate-900"
                  >
                    {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                {/* AM/PM */}
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">Period</span>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => setTimeModal({ ...timeModal, period: 'AM' })}
                      className={`px-3 py-1 text-xs font-bold rounded-lg border ${
                        timeModal.period === 'AM'
                          ? 'bg-[#0b132b] text-white border-[#0b132b]'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      AM
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeModal({ ...timeModal, period: 'PM' })}
                      className={`px-3 py-1 text-xs font-bold rounded-lg border ${
                        timeModal.period === 'PM'
                          ? 'bg-[#0b132b] text-white border-[#0b132b]'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      PM
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Quick Presets
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      let h = now.getHours();
                      const m = String(now.getMinutes()).padStart(2, '0');
                      const p = h >= 12 ? 'PM' : 'AM';
                      h = h % 12 || 12;
                      applyTime(`${String(h).padStart(2, '0')}:${m} ${p}`);
                    }}
                    className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700"
                  >
                    Current Time (Now)
                  </button>

                  <button
                    type="button"
                    onClick={() => applyTime('09:00 AM')}
                    className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700"
                  >
                    09:00 AM (Shift Start)
                  </button>

                  <button
                    type="button"
                    onClick={() => applyTime('06:00 PM')}
                    className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700"
                  >
                    06:00 PM (Shift End)
                  </button>

                  <button
                    type="button"
                    onClick={() => applyTime('')}
                    className="px-3 py-2 text-xs font-semibold bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 text-rose-700"
                  >
                    Clear Time (--:--)
                  </button>
                </div>
              </div>

              {/* Confirm Button */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTimeModal((p) => ({ ...p, isOpen: false }))}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    applyTime(
                      `${timeModal.hours}:${timeModal.minutes} ${timeModal.period}`
                    );
                  }}
                  className="px-5 py-2 bg-[#0b132b] text-white rounded-xl text-xs font-semibold hover:bg-[#1c2541] shadow-sm"
                >
                  Apply Time
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}