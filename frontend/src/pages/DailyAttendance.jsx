import React, { useEffect, useState, useRef } from 'react';
import api from '../api/axios.js';
import { todayPKT, STATUSES, REASONS } from '../utils/helpers.js';
import {
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  Users,
  Check,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

// ================= CUSTOM SIRA MODERN DATE PICKER =================
function ModernDatePicker({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Parse initial date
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

  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const totalDays = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);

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
          {/* Header */}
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

          {/* Days of week */}
          <div className="grid grid-cols-7 gap-1 text-center py-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <span key={d} className="text-[11px] font-bold text-slate-400">
                {d}
              </span>
            ))}
          </div>

          {/* Days Grid */}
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

          {/* Footer */}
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

// ================= CUSTOM TIME PICKER WITH EXACT MINUTE INPUT =================
function ModernTimePicker({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef(null);

  // Clean format: converts '11:54:56' or '11:54' into 12h display
  const formatDisplay = (val) => {
    if (!val) return '--:--';
    const parts = val.split(':');
    let h = parseInt(parts[0], 10);
    let m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return '--:--';
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  };

  const getInitialParts = () => {
    if (!value) return { hour: '09', minute: '00', period: 'AM' };
    const parts = value.split(':');
    let h = parseInt(parts[0], 10);
    let m = parseInt(parts[1], 10);
    if (isNaN(h)) h = 9;
    if (isNaN(m)) m = 0;
    return {
      hour: String(h % 12 || 12).padStart(2, '0'),
      minute: String(m).padStart(2, '0'),
      period: h >= 12 ? 'PM' : 'AM',
    };
  };

  const [parts, setParts] = useState(getInitialParts());

  useEffect(() => {
    setParts(getInitialParts());
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const emitChange = (h12, min, prd) => {
    let hour = parseInt(h12, 10);
    if (prd === 'PM' && hour < 12) hour += 12;
    if (prd === 'AM' && hour === 12) hour = 0;
    const finalVal = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    onChange(finalVal);
  };

  // Direct minute typing handler (e.g. 22)
  const handleMinuteInputChange = (e) => {
    let raw = e.target.value.replace(/\D/g, '').slice(0, 2);
    let num = parseInt(raw, 10);
    if (!isNaN(num)) {
      if (num > 59) num = 59;
      const formatted = String(num).padStart(2, '0');
      setParts((prev) => {
        const u = { ...prev, minute: formatted };
        emitChange(u.hour, u.minute, u.period);
        return u;
      });
    } else {
      setParts((prev) => ({ ...prev, minute: raw }));
    }
  };

  const handleHourInputChange = (e) => {
    let raw = e.target.value.replace(/\D/g, '').slice(0, 2);
    let num = parseInt(raw, 10);
    if (!isNaN(num)) {
      if (num > 12) num = 12;
      if (num === 0) num = 1;
      const formatted = String(num).padStart(2, '0');
      setParts((prev) => {
        const u = { ...prev, hour: formatted };
        emitChange(u.hour, u.minute, u.period);
        return u;
      });
    } else {
      setParts((prev) => ({ ...prev, hour: raw }));
    }
  };

  const handlePeriodToggle = (p) => {
    setParts((prev) => {
      const u = { ...prev, period: p };
      emitChange(u.hour, u.minute, u.period);
      return u;
    });
  };

  const handleSetNow = () => {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    onChange(`${h}:${m}`);
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-xs font-semibold transition shadow-xs w-[125px] cursor-pointer ${
          value
            ? 'bg-slate-50/80 border-slate-300 text-slate-800'
            : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
        }`}
      >
        <span>{formatDisplay(value)}</span>
        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 w-64 bg-white rounded-3xl shadow-xl border border-slate-200/80 p-4 z-50 animate-in fade-in duration-150">
          <div className="text-xs font-bold text-slate-900 mb-3">Set Time</div>

          {/* Interactive Digital Input (Allows ANY minute e.g. 10:22) */}
          <div className="flex items-center justify-center gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-200/80 mb-4">
            <div className="text-center">
              <input
                type="text"
                value={parts.hour}
                onChange={handleHourInputChange}
                className="w-12 h-10 text-center text-lg font-bold text-slate-900 bg-white border border-slate-200 rounded-xl focus:border-sky-500 focus:outline-none"
                placeholder="10"
              />
              <span className="text-[10px] text-slate-400 font-semibold block mt-1">HR</span>
            </div>

            <span className="text-xl font-bold text-slate-400 -mt-4">:</span>

            <div className="text-center">
              <input
                type="text"
                value={parts.minute}
                onChange={handleMinuteInputChange}
                className="w-12 h-10 text-center text-lg font-bold text-slate-900 bg-white border border-slate-200 rounded-xl focus:border-sky-500 focus:outline-none"
                placeholder="22"
              />
              <span className="text-[10px] text-slate-400 font-semibold block mt-1">MIN</span>
            </div>

            {/* AM / PM Toggle */}
            <div className="flex flex-col gap-1 ml-1 -mt-4">
              {['AM', 'PM'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePeriodToggle(p)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                    parts.period === p
                      ? 'bg-[#081a30] text-white'
                      : 'bg-white text-slate-500 border border-slate-200 hover:text-slate-800'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Minute Chips */}
          <div className="mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 block">
              Quick Minute Presets
            </span>
            <div className="grid grid-cols-4 gap-1.5 text-xs">
              {['00', '15', '30', '45'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setParts((prev) => {
                      const u = { ...prev, minute: m };
                      emitChange(u.hour, u.minute, u.period);
                      return u;
                    });
                  }}
                  className={`py-1 rounded-lg font-semibold transition ${
                    parts.minute === m
                      ? 'bg-sky-50 text-sky-700 font-bold border border-sky-200'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  :{m}
                </button>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleClear}
              className="text-slate-400 hover:text-rose-600 font-medium"
            >
              Clear
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSetNow}
                className="px-2.5 py-1 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
              >
                Now
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-1 bg-[#081a30] text-white rounded-xl font-bold shadow-xs hover:bg-[#0c2443]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DailyAttendance() {
  const [date, setDate] = useState(todayPKT ? todayPKT() : new Date().toISOString().split('T')[0]);
  const [emps, setEmps] = useState([]);
  const [map, setMap] = useState({});
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const e = await api.get('/employees?status=active');
      setEmps(e.data);
      const a = await api.get(`/attendance/daily?date=${date}`);
      const m = {};
      a.data.records.forEach((r) => {
        m[r.employeeId._id] = { ...r, empObjId: r.employeeId._id };
      });
      setMap(m);
      setMsg('');
    } catch (err) {
      console.error('Failed to load attendance records', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [date]);

  const setRecord = (id, field, value) => {
    setMap((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || { employeeId: id, status: 'Present' }),
        [field]: value,
        employeeId: id,
      },
    }));
  };

  const calculateHours = (ci, co) => {
    if (!ci || !co) return '0.00 hrs';
    const [a, b] = ci.split(':').map(Number);
    const [c, d] = co.split(':').map(Number);
    if (isNaN(a) || isNaN(c)) return '0.00 hrs';
    let t = c * 60 + d - (a * 60 + b);
    if (t < 0) t += 1440;
    return (t / 60).toFixed(1) + ' hrs';
  };

  const saveAll = async () => {
    try {
      const records = emps.map((e) => {
        const r = map[e._id] || { status: 'Present' };
        return {
          employeeId: e._id,
          checkIn: r.checkIn || '',
          checkOut: r.checkOut || '',
          status: r.status || 'Present',
          absenceReason: r.absenceReason || '',
          remarks: r.remarks || '',
        };
      });
      await api.post('/attendance/bulk', { date, records });
      setMsg(`Saved ${records.length} records successfully for ${date}!`);
      setTimeout(() => setMsg(''), 4000);
      load();
    } catch (err) {
      console.error('Failed to save attendance', err);
    }
  };

  const markAllPresent = () => {
    const m = {};
    emps.forEach((e) => {
      m[e._id] = {
        employeeId: e._id,
        status: 'Present',
        checkIn: map[e._id]?.checkIn || '09:00',
        checkOut: map[e._id]?.checkOut || '17:00',
      };
    });
    setMap(m);
  };

  return (
    <div className="w-full space-y-6">
      {/* SIRA Style Action Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Date Selector with Modern Calendar */}
        <div className="flex items-center gap-3">
          <ModernDatePicker value={date} onChange={setDate} />
          <span className="text-xs text-slate-400 font-medium hidden md:inline">
            Showing records for selected shift date
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={markAllPresent}
            className="px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-2 transition shadow-xs cursor-pointer"
          >
            <Users className="w-4 h-4 text-slate-400" />
            <span>Mark All Present</span>
          </button>

          <button
            type="button"
            onClick={saveAll}
            className="px-6 py-2.5 rounded-full bg-[#081a30] hover:bg-[#0c2443] text-white text-xs font-bold shadow-xs flex items-center gap-2 transition cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Save All Changes</span>
          </button>
        </div>
      </div>

      {/* Success Notification Alert */}
      {msg && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{msg}</span>
        </div>
      )}

      {/* Records Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70">
                <th className="py-4 px-6 text-[11px] font-bold uppercase tracking-wider text-slate-400">Employee</th>
                <th className="py-4 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">Check In</th>
                <th className="py-4 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">Check Out</th>
                <th className="py-4 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">Status</th>
                <th className="py-4 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">Absence Reason</th>
                <th className="py-4 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">Remarks</th>
                <th className="py-4 px-6 text-[11px] font-bold uppercase tracking-wider text-slate-400 text-right">Shift Hrs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {emps.map((e) => {
                const r = map[e._id] || {};
                const initial = (e.fullName || 'E').charAt(0).toUpperCase();

                return (
                  <tr key={e._id} className="hover:bg-slate-50/50 transition">
                    {/* Employee Profile Pill */}
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#081a30] text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {initial}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 leading-tight">{e.fullName}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{e.employeeId}</div>
                        </div>
                      </div>
                    </td>

                    {/* Time In Picker */}
                    <td className="py-3.5 px-4">
                      <ModernTimePicker
                        value={r.checkIn || ''}
                        onChange={(val) => setRecord(e._id, 'checkIn', val)}
                      />
                    </td>

                    {/* Time Out Picker */}
                    <td className="py-3.5 px-4">
                      <ModernTimePicker
                        value={r.checkOut || ''}
                        onChange={(val) => setRecord(e._id, 'checkOut', val)}
                      />
                    </td>

                    {/* Status Dropdown */}
                    <td className="py-3.5 px-4">
                      <select
                        value={r.status || 'Present'}
                        onChange={(ev) => setRecord(e._id, 'status', ev.target.value)}
                        className="w-[125px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-sky-500 cursor-pointer"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>

                    {/* Absence Reason Dropdown */}
                    <td className="py-3.5 px-4">
                      <select
                        value={r.absenceReason || ''}
                        onChange={(ev) => setRecord(e._id, 'absenceReason', ev.target.value)}
                        className="w-[130px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-sky-500 cursor-pointer"
                      >
                        {REASONS.map((x) => (
                          <option key={x} value={x}>{x || 'None / -'}</option>
                        ))}
                      </select>
                    </td>

                    {/* Remarks Input */}
                    <td className="py-3.5 px-4">
                      <input
                        type="text"
                        value={r.remarks || ''}
                        onChange={(ev) => setRecord(e._id, 'remarks', ev.target.value)}
                        placeholder="Add remarks..."
                        className="w-[130px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-sky-500 placeholder:text-slate-300"
                      />
                    </td>

                    {/* Calculated Shift Hours */}
                    <td className="py-3.5 px-6 text-right font-bold text-slate-700">
                      {calculateHours(r.checkIn, r.checkOut)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}