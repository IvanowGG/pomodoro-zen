import { beforeEach, describe, expect, it } from 'vitest';
import { isArray, load, save } from './storage';

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips JSON under a namespaced key', () => {
    save('tasks', [{ a: 1 }]);
    expect(localStorage.getItem('pomodoro-zen:tasks')).toBe('[{"a":1}]');
    expect(load('tasks', [], isArray)).toEqual([{ a: 1 }]);
  });

  it('falls back on missing, corrupt or invalid data', () => {
    expect(load('nope', 5)).toBe(5);
    localStorage.setItem('pomodoro-zen:bad', '{oops');
    expect(load('bad', 'x')).toBe('x');
    save('obj', { a: 1 });
    expect(load('obj', [], isArray)).toEqual([]);
  });
});
