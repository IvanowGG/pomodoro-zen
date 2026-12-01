import { describe, expect, it } from 'vitest';
import { dailyTotals, dayKey, formatMinutes, sessionsToCsv, streak, totals, type Session } from './stats';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const now = at(2026, 3, 10, 18);

const sessions: Session[] = [
  { at: at(2026, 3, 10, 9), minutes: 25, tasks: ['write'] },
  { at: at(2026, 3, 10, 10), minutes: 25, tasks: [] },
  { at: at(2026, 3, 9), minutes: 50, tasks: ['read', 'plan'] },
  { at: at(2026, 3, 8), minutes: 25, tasks: [] },
  { at: at(2026, 3, 5), minutes: 25, tasks: [] },
];

describe('stats', () => {
  it('dayKey uses local dates', () => {
    expect(dayKey(at(2026, 1, 2, 0))).toBe('2026-01-02');
  });

  it('sums minutes per day, oldest first, with empty days as zero', () => {
    const d = dailyTotals(sessions, 7, now);
    expect(d).toHaveLength(7);
    expect(d.at(-1)).toMatchObject({ date: '2026-03-10', minutes: 50 });
    expect(d.at(-2)?.minutes).toBe(50);
    expect(d.at(-3)?.minutes).toBe(25);
    expect(d.at(-4)?.minutes).toBe(0);
    expect(d[0].date).toBe('2026-03-04');
    expect(d.at(-1)?.label).toBe('Tu');
  });

  it('handles month boundaries', () => {
    const d = dailyTotals([], 3, at(2026, 3, 1));
    expect(d.map((x) => x.date)).toEqual(['2026-02-27', '2026-02-28', '2026-03-01']);
  });

  it('computes the streak, tolerating an empty today', () => {
    expect(streak(sessions, now)).toBe(3);
    expect(streak(sessions, at(2026, 3, 11))).toBe(3);
    expect(streak(sessions, at(2026, 3, 12))).toBe(0);
    expect(streak([], now)).toBe(0);
  });

  it('computes totals', () => {
    expect(totals(sessions, now)).toEqual({
      todayMinutes: 50,
      todaySessions: 2,
      allMinutes: 150,
      allSessions: 5,
      tasksDone: 3,
    });
  });

  it('formats minutes', () => {
    expect(formatMinutes(45)).toBe('45m');
    expect(formatMinutes(60)).toBe('1h');
    expect(formatMinutes(135)).toBe('2h 15m');
  });
});

describe('sessionsToCsv', () => {
  it('writes a header and one sorted, escaped row per session', () => {
    const csv = sessionsToCsv([
      { at: at(2026, 3, 10, 10), minutes: 25, tasks: ['Write "intro", then edit'] },
      { at: at(2026, 3, 9, 9), minutes: 50, tasks: [] },
    ]);
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('date,finished_at,minutes,tasks');
    expect(lines[1].startsWith('2026-03-09,')).toBe(true);
    expect(lines[1].endsWith(',50,')).toBe(true);
    expect(lines[2]).toContain('"Write ""intro"", then edit"');
  });
});
