// Months are stored as the first day of the month: "YYYY-MM-01".

export function monthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function currentMonth() {
  return monthKey(new Date());
}

export function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

export function monthLabel(key, style = 'long') {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: style, year: 'numeric' });
}

// The current month and the previous `count - 1` months, newest first.
export function recentMonths(count = 6) {
  const cur = currentMonth();
  return Array.from({ length: count }, (_, i) => shiftMonth(cur, -i));
}

export function isValidMonthKey(key) {
  return typeof key === 'string' && /^\d{4}-(0[1-9]|1[0-2])-01$/.test(key);
}
