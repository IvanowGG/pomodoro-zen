export interface Session {
  /** Epoch ms when the focus block finished. */
  at: number;
  minutes: number;
  tasks: string[];
}

export interface DayTotal {
  date: string; // YYYY-MM-DD (local time)
  label: string; // two-letter weekday
  minutes: number;
}

export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfDay(ms: number): Date {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Focus minutes per day for the last `days` days, oldest first, ending today. */
export function dailyTotals(sessions: Session[], days: number, now: number): DayTotal[] {
  const byDay = new Map<string, number>();
  for (const s of sessions) {
    const k = dayKey(s.at);
    byDay.set(k, (byDay.get(k) ?? 0) + s.minutes);
  }
  const out: DayTotal[] = [];
  const today = startOfDay(now);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dayKey(d.getTime());
    out.push({
      date: key,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
      minutes: Math.round(byDay.get(key) ?? 0),
    });
  }
  return out;
}

/** Consecutive days with focus time, counting back from today (or from yesterday if today is still empty). */
export function streak(sessions: Session[], now: number): number {
  const days = new Set(sessions.map((s) => dayKey(s.at)));
  const d = startOfDay(now);
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d.getTime()))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function totals(sessions: Session[], now: number) {
  const today = dayKey(now);
  const todays = sessions.filter((s) => dayKey(s.at) === today);
  return {
    todayMinutes: Math.round(todays.reduce((a, s) => a + s.minutes, 0)),
    todaySessions: todays.length,
    allMinutes: Math.round(sessions.reduce((a, s) => a + s.minutes, 0)),
    allSessions: sessions.length,
    tasksDone: sessions.reduce((a, s) => a + s.tasks.length, 0),
  };
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Sessions as CSV (one row per focus block) for spreadsheets. */
export function sessionsToCsv(sessions: Session[]): string {
  const rows = [['date', 'finished_at', 'minutes', 'tasks']];
  for (const s of [...sessions].sort((a, b) => a.at - b.at)) {
    rows.push([dayKey(s.at), new Date(s.at).toISOString(), String(s.minutes), s.tasks.join('; ')]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}
