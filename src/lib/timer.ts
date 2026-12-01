export type Phase = 'focus' | 'short' | 'long';

export interface Settings {
  focus: number; // minutes
  short: number;
  long: number;
  longEvery: number; // long break after N focus blocks
  autoStart: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  focus: 25,
  short: 5,
  long: 15,
  longEvery: 4,
  autoStart: false,
};

export const PHASE_LABEL: Record<Phase, string> = {
  focus: 'Focus',
  short: 'Short break',
  long: 'Long break',
};

export interface TimerState {
  phase: Phase;
  /** Focus blocks finished in the current cycle (resets after a long break). */
  completed: number;
  running: boolean;
  /** Epoch ms at which the phase ends while running. */
  endsAt: number | null;
  /** Remaining ms while paused. */
  remainingMs: number;
}

export function phaseMs(phase: Phase, s: Settings): number {
  return Math.round(s[phase] * 60_000);
}

export function initialState(s: Settings): TimerState {
  return { phase: 'focus', completed: 0, running: false, endsAt: null, remainingMs: phaseMs('focus', s) };
}

export function remaining(t: TimerState, now: number): number {
  if (t.running && t.endsAt !== null) return Math.max(0, t.endsAt - now);
  return t.remainingMs;
}

export function start(t: TimerState, now: number): TimerState {
  if (t.running) return t;
  return { ...t, running: true, endsAt: now + t.remainingMs };
}

export function pause(t: TimerState, now: number): TimerState {
  if (!t.running) return t;
  return { ...t, running: false, endsAt: null, remainingMs: remaining(t, now) };
}

export function reset(t: TimerState, s: Settings): TimerState {
  return { ...t, running: false, endsAt: null, remainingMs: phaseMs(t.phase, s) };
}

/** Which phase follows `phase`, given how many focus blocks are done (including the one just finished). */
export function nextPhase(phase: Phase, completed: number, s: Settings): Phase {
  if (phase !== 'focus') return 'focus';
  const every = Math.max(1, Math.floor(s.longEvery));
  return completed > 0 && completed % every === 0 ? 'long' : 'short';
}

/**
 * Move to the next phase. `finished` means the phase ran down to zero and
 * counts toward the cycle; a skipped focus block never earns a long break.
 */
export function advance(t: TimerState, s: Settings, now: number, finished: boolean): TimerState {
  let completed = t.completed;
  let next: Phase;
  if (t.phase === 'focus') {
    if (finished) completed += 1;
    next = finished ? nextPhase('focus', completed, s) : 'short';
  } else {
    next = 'focus';
    if (t.phase === 'long') completed = 0;
  }
  const base: TimerState = {
    phase: next,
    completed,
    running: false,
    endsAt: null,
    remainingMs: phaseMs(next, s),
  };
  return s.autoStart && finished ? start(base, now) : base;
}

/** Switch manually to a phase (resets the clock for it). */
export function switchTo(t: TimerState, phase: Phase, s: Settings): TimerState {
  return { ...t, phase, running: false, endsAt: null, remainingMs: phaseMs(phase, s) };
}

/** Fraction of the current phase that has elapsed, 0..1. */
export function progress(t: TimerState, s: Settings, now: number): number {
  const total = phaseMs(t.phase, s);
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, 1 - remaining(t, now) / total));
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function clampSettings(s: Partial<Settings>): Settings {
  const n = (v: unknown, d: number, lo: number, hi: number) => {
    const x = typeof v === 'number' && Number.isFinite(v) ? v : d;
    return Math.min(hi, Math.max(lo, x));
  };
  return {
    focus: n(s.focus, DEFAULT_SETTINGS.focus, 1, 180),
    short: n(s.short, DEFAULT_SETTINGS.short, 1, 60),
    long: n(s.long, DEFAULT_SETTINGS.long, 1, 120),
    longEvery: Math.round(n(s.longEvery, DEFAULT_SETTINGS.longEvery, 1, 12)),
    autoStart: typeof s.autoStart === 'boolean' ? s.autoStart : DEFAULT_SETTINGS.autoStart,
  };
}
