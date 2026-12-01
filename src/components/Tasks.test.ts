import { afterEach, describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Tasks from './Tasks.svelte';
import { addTask } from '../lib/tasks';

let app: ReturnType<typeof mount> | null = null;
afterEach(() => {
  if (app) unmount(app);
  app = null;
  document.body.innerHTML = '';
});

describe('<Tasks>', () => {
  it('shows an empty state', () => {
    app = mount(Tasks, { target: document.body, props: { tasks: [] } });
    expect(document.body.textContent).toContain('No tasks yet');
  });

  it('adds a task from the form and toggles it done', () => {
    app = mount(Tasks, { target: document.body, props: { tasks: [] } });
    const input = document.querySelector<HTMLInputElement>('#task-title')!;
    input.value = 'Write tests';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    flushSync();
    const items = document.querySelectorAll('li');
    expect(items).toHaveLength(1);
    expect(items[0].textContent).toContain('Write tests');
    expect(input.value).toBe('');

    document.querySelector<HTMLButtonElement>('.check')!.click();
    flushSync();
    expect(document.querySelector('li')!.classList.contains('done')).toBe(true);
    expect(document.body.textContent).toContain('0 open · 1 done');
  });

  it('renders one pip per estimated pomodoro', () => {
    app = mount(Tasks, { target: document.body, props: { tasks: addTask([], 'Deep work', 3) } });
    expect(document.querySelectorAll('.pips i')).toHaveLength(3);
  });
});
