import type { Session } from './stats';
import { addTask, toggleTask, type Task } from './tasks';

/**
 * Sample data shown with `?demo` in the URL (used for screenshots and trying the app).
 * It is never written to storage.
 */
export function demoSessions(now: number): Session[] {
  const pattern = [3, 5, 0, 6, 4, 8, 2, 5, 7, 4, 6, 9, 5, 3];
  const out: Session[] = [];
  pattern.forEach((blocks, i) => {
    const day = new Date(now);
    day.setDate(day.getDate() - (pattern.length - 1 - i));
    for (let b = 0; b < blocks; b++) {
      day.setHours(9 + b, 10, 0, 0);
      out.push({ at: day.getTime(), minutes: 25, tasks: b % 2 ? ['Demo task'] : [] });
    }
  });
  return out;
}

export function demoTasks(): Task[] {
  let l: Task[] = [];
  l = addTask(l, 'Outline the quarterly report', 3);
  l = addTask(l, 'Review pull request #42', 1);
  l = addTask(l, 'Read chapter 4 of Deep Work', 2);
  l = addTask(l, 'Inbox zero', 1);
  l = toggleTask(l, l[3].id);
  l = l.map((t, i) => (i === 0 ? { ...t, spent: 2 } : i === 3 ? { ...t, spent: 1 } : t));
  return l;
}
