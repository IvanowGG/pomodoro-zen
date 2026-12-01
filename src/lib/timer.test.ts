import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  advance,
  clampSettings,
  formatClock,
  initialState,
  nextPhase,
  pause,
  progress,
  remaining,
  reset,
  start,
  switchTo,
} from './timer';

const s = DEFAULT_SETTINGS;

describe('timer state machine', () => {
  it('starts paused on a full focus block', () => {
    const t = initialState(s);
    expect(t.phase).toBe('focus');
    expect(t.running).toBe(false);
    expect(remaining(t, 0)).toBe(25 * 60_000);
  });

  it('counts down from wall-clock time while running and freezes on pause', () => {
    let t = start(initialState(s), 1000);
    expect(remaining(t, 1000 + 60_000)).toBe(24 * 60_000);
    t = pause(t, 1000 + 90_000);
    expect(t.running).toBe(false);
    expect(remaining(t, 999_999_999)).toBe(25 * 60_000 - 90_000);
    t = start(t, 5_000_000);
    expect(remaining(t, 5_000_000 + 30_000)).toBe(25 * 60_000 - 120_000);
  });

  it('never returns negative remaining time', () => {
    const t = start(initialState(s), 0);
    expect(remaining(t, 10 * 60 * 60_000)).toBe(0);
  });

  it('start and pause are idempotent', () => {
    const t = start(initialState(s), 0);
    expect(start(t, 500)).toBe(t);
    const p = pause(t, 100);
    expect(pause(p, 200)).toBe(p);
  });

  it('reset restores the full phase length', () => {
    const t = reset(pause(start(initialState(s), 0), 60_000), s);
    expect(t.remainingMs).toBe(25 * 60_000);
    expect(t.running).toBe(false);
  });

  it('cycles focus -> short -> ... -> long after longEvery focus blocks', () => {
    let t = initialState(s);
    const phases: string[] = [];
    for (let i = 0; i < 8; i++) {
      t = advance(t, s, 0, true);
      phases.push(t.phase);
    }
    expect(phases).toEqual(['short', 'focus', 'short', 'focus', 'short', 'focus', 'long', 'focus']);
    expect(t.completed).toBe(0); // reset after the long break
  });

  it('a skipped focus block goes to a short break without counting', () => {
    const t = advance(initialState(s), s, 0, false);
    expect(t.phase).toBe('short');
    expect(t.completed).toBe(0);
  });

  it('auto-starts the next phase only when enabled and the phase finished', () => {
    const auto = { ...s, autoStart: true };
    expect(advance(initialState(auto), auto, 0, true).running).toBe(true);
    expect(advance(initialState(auto), auto, 0, false).running).toBe(false);
    expect(advance(initialState(s), s, 0, true).running).toBe(false);
  });

  it('nextPhase honours custom intervals', () => {
    const two = { ...s, longEvery: 2 };
    expect(nextPhase('focus', 1, two)).toBe('short');
    expect(nextPhase('focus', 2, two)).toBe('long');
    expect(nextPhase('long', 2, two)).toBe('focus');
  });

  it('switchTo loads the chosen phase length', () => {
    const t = switchTo(initialState(s), 'long', s);
    expect(t.phase).toBe('long');
    expect(t.remainingMs).toBe(15 * 60_000);
  });

  it('reports progress between 0 and 1', () => {
    const t = start(initialState(s), 0);
    expect(progress(t, s, 0)).toBe(0);
    expect(progress(t, s, 12.5 * 60_000)).toBeCloseTo(0.5);
    expect(progress(t, s, 99 * 60_000)).toBe(1);
  });
});

describe('formatClock', () => {
  it('formats mm:ss and rounds partial seconds up', () => {
    expect(formatClock(25 * 60_000)).toBe('25:00');
    expect(formatClock(61_001)).toBe('01:02');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(-5)).toBe('00:00');
  });
});

describe('clampSettings', () => {
  it('fills defaults and clamps out-of-range values', () => {
    expect(clampSettings({})).toEqual(DEFAULT_SETTINGS);
    const c = clampSettings({ focus: 0, short: 999, long: Number.NaN, longEvery: 2.6, autoStart: true });
    expect(c).toEqual({ focus: 1, short: 60, long: 15, longEvery: 3, autoStart: true });
  });
});
