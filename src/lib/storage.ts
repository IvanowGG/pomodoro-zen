const PREFIX = 'pomodoro-zen:';

/** Read JSON from localStorage; fall back when missing, corrupt or rejected by `valid`. */
export function load<T>(key: string, fallback: T, valid: (v: unknown) => boolean = () => true): T {
  try {
    const raw = globalThis.localStorage?.getItem(PREFIX + key);
    if (raw == null) return fallback;
    const v: unknown = JSON.parse(raw);
    return valid(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or disabled: the app keeps working in memory */
  }
}

export const isArray = (v: unknown) => Array.isArray(v);
export const isObject = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v);
