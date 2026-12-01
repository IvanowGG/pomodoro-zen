export interface Task {
  id: string;
  title: string;
  done: boolean;
  /** Pomodoros estimated / spent. */
  estimate: number;
  spent: number;
}

let counter = 0;
export function makeId(): string {
  counter = (counter + 1) % 1e6;
  return `${Date.now().toString(36)}-${counter.toString(36)}`;
}

export function addTask(list: Task[], title: string, estimate = 1): Task[] {
  const t = title.trim();
  if (!t) return list;
  const est = Math.max(1, Math.min(12, Math.round(estimate) || 1));
  return [...list, { id: makeId(), title: t.slice(0, 140), done: false, estimate: est, spent: 0 }];
}

export function toggleTask(list: Task[], id: string): Task[] {
  return list.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}

export function removeTask(list: Task[], id: string): Task[] {
  return list.filter((t) => t.id !== id);
}

/** Credit a finished focus block to the first open task. */
export function creditActive(list: Task[]): { list: Task[]; title: string | null } {
  const active = list.find((t) => !t.done);
  if (!active) return { list, title: null };
  return { list: list.map((t) => (t === active ? { ...t, spent: t.spent + 1 } : t)), title: active.title };
}

export function clearDone(list: Task[]): Task[] {
  return list.filter((t) => !t.done);
}

export function moveTask(list: Task[], id: string, dir: -1 | 1): Task[] {
  const i = list.findIndex((t) => t.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}
