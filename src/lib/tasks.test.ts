import { describe, expect, it } from 'vitest';
import { addTask, clearDone, creditActive, moveTask, removeTask, toggleTask, type Task } from './tasks';

describe('tasks', () => {
  it('adds trimmed tasks and ignores blanks', () => {
    let l: Task[] = [];
    l = addTask(l, '  Write report  ', 3);
    l = addTask(l, '   ');
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ title: 'Write report', estimate: 3, spent: 0, done: false });
  });

  it('clamps the estimate', () => {
    expect(addTask([], 'a', 99)[0].estimate).toBe(12);
    expect(addTask([], 'a', 0)[0].estimate).toBe(1);
  });

  it('gives unique ids', () => {
    const l = addTask(addTask([], 'a'), 'b');
    expect(l[0].id).not.toBe(l[1].id);
  });

  it('toggles, removes and clears done tasks', () => {
    let l = addTask(addTask([], 'a'), 'b');
    l = toggleTask(l, l[0].id);
    expect(l[0].done).toBe(true);
    expect(clearDone(l).map((t) => t.title)).toEqual(['b']);
    expect(removeTask(l, l[1].id).map((t) => t.title)).toEqual(['a']);
  });

  it('credits the first open task', () => {
    let l = addTask(addTask([], 'a'), 'b');
    l = toggleTask(l, l[0].id);
    const r = creditActive(l);
    expect(r.title).toBe('b');
    expect(r.list[1].spent).toBe(1);
    expect(creditActive(toggleTask(r.list, r.list[1].id)).title).toBeNull();
  });

  it('moves tasks within bounds', () => {
    const l = addTask(addTask(addTask([], 'a'), 'b'), 'c');
    expect(moveTask(l, l[2].id, -1).map((t) => t.title)).toEqual(['a', 'c', 'b']);
    expect(moveTask(l, l[0].id, -1)).toBe(l);
    expect(moveTask(l, 'nope', 1)).toBe(l);
  });
});
