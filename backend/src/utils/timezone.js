export const PKT = 'Asia/Karachi';

export function todayPKT() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PKT,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function timePKT() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: PKT,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
}

export const toUTCDate = (d) => new Date(d + 'T00:00:00.000Z');

export function monthRange(year, month) {
  const m = String(month).padStart(2, '0');
  const last = new Date(year, month, 0).getDate();
  const start = `${year}-${m}-01`,
    end = `${year}-${m}-${String(last).padStart(2, '0')}`;
  return { start, end, startDate: toUTCDate(start), endDate: toUTCDate(end) };
}

// Calculate minutes between two "HH:MM" times
export function diffMinutes(start, end) {
  if (!start || !end) return 0;
  const [h1, m1] = start.split(':').map(Number);
  const [h2, m2] = end.split(':').map(Number);
  let diff = h2 * 60 + m2 - (h1 * 60 + m1);
  if (diff < 0) diff += 24 * 60;
  return diff;
}