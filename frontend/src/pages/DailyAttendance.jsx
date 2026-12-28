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
  AlertCircle
} from 'lucide-react';
import api from '../api/axios.js';

/**
 * Client-side calculation helper for instant feedback in the table
 */
function computeLiveHours(checkIn, checkOut, status) {
  if (['Absent', 'Leave', 'On Leave', 'Holiday'].includes(status)) return 0;
  if (!checkIn || !checkOut) return 0;

  const parseToMins = (t) => {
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

  const inM = parseToMins(checkIn);
  const outM = parseToMins(checkOut);

  if (inM === null || outM === null) return 0;
  let diff = outM - inM;
  if (diff < 0) diff += 24 * 60;
  return Math.round((diff / 60) * 100) / 100;
}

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

  // Dedicated Time Modal State
  const [timeModal, setTimeModal] = useState({
    isOpen: false,
    empId: null,
    empName: '',
    field: 'checkIn',
    hours: '09',
    minutes: '00',
    period: 'AM'
  });

  useEffect(() => {
    fetchAttendanceData(selectedDate);
  }, [selectedDate]);

  const fetchAttendanceData = async (dateStr) => {
    setLoading(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const [empRes, attRes] = await Promise.all([
        api.get('/employees').catch(() => ({ data: [] })),
        api.get(`/attendance?date=${dateStr}`).catch(() => ({ data: [] }))
      ]);

      let empList = [];
      if (Array.isArray(empRes.data)) empList = empRes.data;
      else if (Array.isArray(empRes.data?.data)) empList = empRes.data.data;
      else if (Array.isArray(empRes.data?.employees)) empList = empRes.data.employees;

      let attList = [];
      if (Array.isArray(attRes.data)) attList = attRes.data;
      else if (Array.isArray(attRes.data?.data)) attList = attRes.data.data;
      else if (Array.isArray(attRes.data?.attendance)) attList = attRes.data.attendance;
      else if (Array.isArray(attRes.data?.records)) attList = attRes.data.records;

      setEmployees(empList);

      const merged = empList
        .filter((emp) => emp.isActive !== false && emp.status !== 'Inactive')
        .map((emp) => {
          const empId = emp._id || emp.id;
          const existing = attList.find((a) => {
            const attEmpId = typeof a.employeeId === 'object' && a.employeeId !== null
              ? (a.employeeId._id || a.employeeId.id)
              : a.employeeId;
            return String(attEmpId) === String(empId);
          });

          const currentIn = existing?.checkIn || '';
          const currentOut = existing?.checkOut || '';
          const currentStatus = existing?.status || 'Present';
          const calcHours =
            existing?.workingHours ??
            existing?.hours ??
            computeLiveHours(currentIn, currentOut, currentStatus);

          return {
            employeeId: empId,
            employeeCode: emp.employeeCode || emp.employeeId || 'EMP',
            fullName: emp.fullName || emp.name || 'Staff Member',
            department: emp.department || 'General',
            designation: emp.designation || 'Staff',
            checkIn: currentIn,
            checkOut: currentOut,
            status: currentStatus,
            workingHours: calcHours,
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

  const handleMarkAllPresent = () => {
    setRecords((prev) =>
      prev.map((r) => {
        const inTime = r.checkIn || '09:00 AM';
        const outTime = r.checkOut || '06:00 PM';
        return {
          ...r,
          status: 'Present',
          checkIn: inTime,
          checkOut: outTime,
          workingHours: computeLiveHours(inTime, outTime, 'Present')
        };
      })
    );
  };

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

  const applyTime = (timeString) => {
    if (!timeModal.empId) return;

    setRecords((prev) =>
      prev.map((r) => {
        if (r.employeeId === timeModal.empId) {
          const newIn = timeModal.field === 'checkIn' ? timeString : r.checkIn;
          const newOut = timeModal.field === 'checkOut' ? timeString : r.checkOut;
          return {
            ...r,
            [timeModal.field]: timeString,
            workingHours: computeLiveHours(newIn, newOut, r.status)
          };
        }
        return r;
      })
    );

    setTimeModal((p) => ({ ...p, isOpen: false }));
  };

  const handleStatusChange = (empId, newStatus) => {
    setRecords((prev) =>
      prev.map((row) => {
        if (row.employeeId === empId) {
          const isOff = ['Absent', 'Leave', 'On Leave', 'Holiday'].includes(newStatus);
          const inTime = isOff ? '' : row.checkIn;
          const outTime = isOff ? '' : row.checkOut;
          return {
            ...row,
            status: newStatus,
            checkIn: inTime,
            checkOut: outTime,
            workingHours: isOff ? 0 : computeLiveHours(inTime, outTime, newStatus)
          };
        }
        return row;
      })
    );
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const payload = {
        date: selectedDate,
        records: records.map((r) => {
          let normalizedStatus = r.status === 'On Leave' ? 'Leave' : r.status;
          const isOff = ['Absent', 'Leave', 'On Leave', 'Holiday'].includes(normalizedStatus);
          const computedH = isOff ? 0 : computeLiveHours(r.checkIn, r.checkOut, normalizedStatus);

          return {
            employeeId: r.employeeId,
            checkIn: isOff ? '' : r.checkIn,
            checkOut: isOff ? '' : r.checkOut,
            status: normalizedStatus,
            workingHours: computedH,
            absenceReason: r.absenceReason,
            remarks: r.remarks
          };
        })
      };

      try {
        await api.post('/attendance/bulk', payload);
      } catch (bulkErr) {
        // Fallback: save one by one if bulk route encountered an issue
        for (const item of payload.records) {
          await api.post('/attendance', { ...item, date: selectedDate });
        }
      }

      setStatusMessage({
        type: 'success',
        text: `Attendance for ${selectedDate} saved & hours calculated successfully!`
      });

      // Reload fresh data from database
      await fetchAttendanceData(selectedDate);
      setTimeout(() => setStatusMessage({ type: '', text: '' }), 3500);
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

  const formattedDate = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="w-full space-y-6 pb-16 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* ACTION BAR: Date Switcher & Action Buttons */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={handlePrevDay}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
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
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            title="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={handleToday}
            className="px-3.5 py-2 text-xs font-bold border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            Today
          </button>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
          <button
            onClick={handleMarkAllPresent}
            className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
          >
            <Users className="w-4 h-4 text-slate-500" />
            <span>Mark All Present</span>
          </button>

          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="px-5 py-2.5 bg-[#081a30] hover:bg-[#0c2443] text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all shadow-xs active:scale-95 disabled:opacity-50 cursor-pointer"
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
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto min-h-[320px]">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-xs font-semibold uppercase text-slate-400 tracking-wider">
              <tr>
                <th className="py-4 px-6 min-w-[200px]">Employee</th>
                <th className="py-4 px-6 min-w-[140px]">Check In</th>
                <th className="py-4 px-6 min-w-[140px]">Check Out</th>
                <th className="py-4 px-6 min-w-[130px] text-center">Working Hours</th>
                <th className="py-4 px-6 min-w-[150px]">Status</th>
                <th className="py-4 px-6 min-w-[160px]">Absence Reason</th>
                <th className="py-4 px-6 min-w-[180px]">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                    Loading daily attendance roster...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center text-slate-400">
                    No active employees registered in staff directory.
                  </td>
                </tr>
              ) : (
                records.map((r, idx) => {
                  const isOff = ['Absent', 'Leave', 'On Leave', 'Holiday'].includes(r.status);
                  const displayHrs = Number(r.workingHours || 0).toFixed(2);

                  return (
                    <tr key={r.employeeId || idx} className="hover:bg-slate-50/50 transition-colors">
                      {/* Employee Name & Code */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#081a30] text-white font-bold text-xs flex items-center justify-center shrink-0">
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
                          disabled={isOff}
                          onClick={() =>
                            openTimePicker(r.employeeId, r.fullName, 'checkIn', r.checkIn)
                          }
                          className={`w-full max-w-[130px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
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
                          disabled={isOff}
                          onClick={() =>
                            openTimePicker(r.employeeId, r.fullName, 'checkOut', r.checkOut)
                          }
                          className={`w-full max-w-[130px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            r.checkOut
                              ? 'bg-indigo-50/60 border-indigo-200 text-indigo-900'
                              : 'bg-slate-50 border-slate-200/80 text-slate-400 hover:border-slate-300'
                          }`}
                        >
                          <span className="font-mono">{r.checkOut || '--:--'}</span>
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      </td>

                      {/* Working Hours Badge */}
                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                            r.workingHours >= 8
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : r.workingHours > 0
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-400 border border-slate-200'
                          }`}
                        >
                          {displayHrs} hrs
                        </span>
                      </td>

                      {/* Status Dropdown */}
                      <td className="py-4 px-6">
                        <select
                          value={r.status === 'Leave' ? 'On Leave' : r.status}
                          onChange={(e) => handleStatusChange(r.employeeId, e.target.value)}
                          className={`w-full px-3 py-2 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#081a30]/20 ${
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
                          <option value="Official Duty">Official Duty</option>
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
                                row.employeeId === r.employeeId ? { ...row, absenceReason: val } : row
                              )
                            );
                          }}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#081a30]/20"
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
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#081a30]/20"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* UNCLIPPED TIME PICKER MODAL */}
      {timeModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Set {timeModal.field === 'checkIn' ? 'Check In' : 'Check Out'} Time
                </h3>
                <p className="text-xs text-slate-400">{timeModal.empName}</p>
              </div>
              <button
                onClick={() => setTimeModal((p) => ({ ...p, isOpen: false }))}
                className="w-8 h-8 rounded-lg hover:bg-slate-200/60 flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-center justify-center gap-3">
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">Hour</span>
                  <select
                    value={timeModal.hours}
                    onChange={(e) => setTimeModal({ ...timeModal, hours: e.target.value })}
                    className="w-16 py-2.5 text-center text-lg font-bold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#081a30]/20 text-slate-900"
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

                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">Minute</span>
                  <select
                    value={timeModal.minutes}
                    onChange={(e) => setTimeModal({ ...timeModal, minutes: e.target.value })}
                    className="w-16 py-2.5 text-center text-lg font-bold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#081a30]/20 text-slate-900"
                  >
                    {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">Period</span>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => setTimeModal({ ...timeModal, period: 'AM' })}
                      className={`px-3 py-1 text-xs font-bold rounded-lg border cursor-pointer ${
                        timeModal.period === 'AM'
                          ? 'bg-[#081a30] text-white border-[#081a30]'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      AM
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeModal({ ...timeModal, period: 'PM' })}
                      className={`px-3 py-1 text-xs font-bold rounded-lg border cursor-pointer ${
                        timeModal.period === 'PM'
                          ? 'bg-[#081a30] text-white border-[#081a30]'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      PM
                    </button>
                  </div>
                </div>
              </div>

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
                    className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    Current Time (Now)
                  </button>

                  <button
                    type="button"
                    onClick={() => applyTime('09:00 AM')}
                    className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    09:00 AM (Shift Start)
                  </button>

                  <button
                    type="button"
                    onClick={() => applyTime('06:00 PM')}
                    className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    06:00 PM (Shift End)
                  </button>

                  <button
                    type="button"
                    onClick={() => applyTime('')}
                    className="px-3 py-2 text-xs font-semibold bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 text-rose-700 cursor-pointer"
                  >
                    Clear Time (--:--)
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTimeModal((p) => ({ ...p, isOpen: false }))}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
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
                  className="px-5 py-2 bg-[#081a30] text-white rounded-xl text-xs font-semibold hover:bg-[#0c2443] shadow-xs cursor-pointer"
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