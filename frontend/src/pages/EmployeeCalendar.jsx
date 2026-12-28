import React, { useState, useEffect } from 'react';
import api from '../api/axios.js';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Coffee,
  X,
  CalendarDays
} from 'lucide-react';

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

export default function EmployeeCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [calendarData, setCalendarData] = useState({ stats: {}, recordsMap: {} });
  const [selectedDayRecord, setSelectedDayRecord] = useState(null);
  const [selectedDateStr, setSelectedDateStr] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;

  const fetchCalendar = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/punch/calendar?month=${monthStr}`);
      if (res.data.success) {
        setCalendarData(res.data);
      }
    } catch (err) {
      console.error('Failed to load calendar', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendar();
    setSelectedDayRecord(null);
    setSelectedDateStr('');
  }, [monthStr]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const daysArray = [];
  for (let i = 0; i < firstDayIndex; i++) {
    daysArray.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    daysArray.push(d);
  }

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const onSelectDay = (day) => {
    if (!day) return;
    const dateStr = `${monthStr}-${String(day).padStart(2, '0')}`;
    setSelectedDateStr(dateStr);
    setSelectedDayRecord(calendarData.recordsMap[dateStr] || { dateOnly: dateStr, notFound: true });
  };

  const stats = calendarData.stats || {};

  return (
    <div className="w-full max-w-full space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-sky-600" />
            Attendance History Calendar
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Browse through your past attendance, check-in timestamps, and break logs.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleToday}
            className="px-3.5 py-2 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-xl border border-sky-200/60 transition cursor-pointer"
          >
            This Month
          </button>
          <div className="flex items-center bg-slate-100/80 rounded-xl p-1 border border-slate-200/60">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-white rounded-lg text-slate-700 transition shadow-xs cursor-pointer"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs sm:text-sm font-bold text-slate-800 min-w-[130px] text-center">
              {monthName}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-white rounded-lg text-slate-700 transition shadow-xs cursor-pointer"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Present</span>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.presentDays || 0} <span className="text-xs font-medium text-slate-400">days</span></div>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Late Arrivals</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">{stats.lateDays || 0} <span className="text-xs font-medium text-slate-400">days</span></div>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Leaves / Half</span>
          <div className="text-2xl font-bold text-sky-600 mt-1">{(stats.leaves || 0) + (stats.halfDays || 0)} <span className="text-xs font-medium text-slate-400">days</span></div>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Productive Hours</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalWorkingHours || 0} <span className="text-xs font-medium text-slate-400">hrs</span></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-slate-400 uppercase pb-3 border-b border-slate-100">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          <div className="grid grid-cols-7 gap-2 pt-4">
            {daysArray.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="h-20 sm:h-24 bg-slate-50/50 rounded-xl"></div>;
              }

              const dateStr = `${monthStr}-${String(day).padStart(2, '0')}`;
              const record = calendarData.recordsMap[dateStr];
              const isSelected = selectedDateStr === dateStr;

              let statusBg = 'bg-white hover:border-sky-400 border-slate-200/80';
              let badgeColor = '';

              if (record) {
                if (record.status === 'Present') badgeColor = 'bg-emerald-500';
                else if (record.status === 'Late') badgeColor = 'bg-amber-500';
                else if (record.status === 'Half Day') badgeColor = 'bg-sky-500';
                else if (record.status === 'Leave') badgeColor = 'bg-purple-500';
                else badgeColor = 'bg-rose-500';
              }

              return (
                <button
                  key={`day-${day}`}
                  onClick={() => onSelectDay(day)}
                  className={`h-20 sm:h-24 p-2 rounded-xl border text-left transition relative flex flex-col justify-between cursor-pointer ${
                    isSelected ? 'ring-2 ring-sky-600 border-sky-600 bg-sky-50/40' : statusBg
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm font-bold text-slate-800">{day}</span>
                    {badgeColor && <span className={`w-2 h-2 rounded-full ${badgeColor}`}></span>}
                  </div>

                  {record ? (
                    <div className="text-[10px] space-y-0.5">
                      <div className="font-semibold text-slate-700 truncate">
                        {record.checkIn ? record.checkIn.substring(0, 5) : record.status}
                      </div>
                      {record.workingHours ? (
                        <div className="text-sky-600 font-bold truncate">
                          {record.workingHours}h
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-300">--</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">Day Activity Details</h3>
            {selectedDayRecord && (
              <button
                onClick={() => {
                  setSelectedDayRecord(null);
                  setSelectedDateStr('');
                }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {!selectedDayRecord ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              <CalendarIcon className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              Click any date on the calendar to view its check-in, check-out, and break breakdown.
            </div>
          ) : selectedDayRecord.notFound ? (
            <div className="p-4 rounded-xl bg-slate-50 text-center text-slate-500 text-xs border border-slate-100">
              <p className="font-semibold text-slate-700 text-sm">{selectedDateStr}</p>
              <p className="mt-1">No attendance records logged for this day (Off or Absent).</p>
            </div>
          ) : (
            <div className="space-y-3.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between border border-slate-100">
                <span className="font-bold text-slate-700">{selectedDayRecord.dateOnly}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-bold ${
                    selectedDayRecord.status === 'Present'
                      ? 'bg-emerald-100 text-emerald-800'
                      : selectedDayRecord.status === 'Late'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {selectedDayRecord.status}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center p-2.5 rounded-xl border border-slate-100">
                  <span className="text-slate-500">Arrival (Punch In)</span>
                  <span className="font-bold text-slate-800">
                    {formatTimeWithSeconds(selectedDayRecord.checkIn) || 'Not logged'}
                  </span>
                </div>

                <div className="flex justify-between items-center p-2.5 rounded-xl border border-slate-100">
                  <span className="text-slate-500">Departure (Punch Out)</span>
                  <span className="font-bold text-slate-800">
                    {formatTimeWithSeconds(selectedDayRecord.checkOut) || 'Not logged'}
                  </span>
                </div>

                <div className="flex justify-between items-center p-2.5 rounded-xl border border-slate-100">
                  <span className="text-slate-500">Total Breaks Duration</span>
                  <span className="font-bold text-amber-700">
                    {formatBreakDuration(selectedDayRecord.totalBreakSeconds, selectedDayRecord.breaks)}
                  </span>
                </div>

                <div className="flex justify-between items-center p-2.5 rounded-xl bg-sky-50/60 border border-sky-100">
                  <span className="font-semibold text-sky-900">Net Productive Hours</span>
                  <span className="font-bold text-sky-700 text-sm">
                    {selectedDayRecord.workingHours || 0} hrs
                  </span>
                </div>
              </div>

              {selectedDayRecord.breaks?.length > 0 && (
                <div className="mt-4 pt-2 border-t border-slate-100">
                  <p className="font-bold text-slate-700 mb-2 flex items-center gap-1.5 text-xs">
                    <Coffee className="w-3.5 h-3.5 text-amber-600" />
                    Break Sessions ({selectedDayRecord.breaks.length})
                  </p>
                  <div className="space-y-1.5">
                    {selectedDayRecord.breaks.map((b, i) => (
                      <div key={i} className="p-2 rounded-xl bg-amber-50/60 border border-amber-100 flex justify-between text-[11px]">
                        <span>{formatTimeWithSeconds(b.startTime)} - {formatTimeWithSeconds(b.endTime)}</span>
                        <span className="font-bold text-amber-800">
                          {formatBreakDuration(b.durationSeconds, [b])}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}