<script lang="ts">
  import { addTask, clearDone, moveTask, removeTask, toggleTask, type Task } from '../lib/tasks';

  let { tasks = $bindable(), input = $bindable() }: { tasks: Task[]; input?: HTMLInputElement } = $props();

  let title = $state('');
  let estimate = $state(1);
  const open = $derived(tasks.filter((t) => !t.done).length);
  const doneCount = $derived(tasks.length - open);

  function submit(e: SubmitEvent) {
    e.preventDefault();
    tasks = addTask(tasks, title, estimate);
    title = '';
    estimate = 1;
  }
</script>

<section class="card tasks" aria-labelledby="tasks-h">
  <div class="head">
    <h2 id="tasks-h">Session tasks</h2>
    <span class="meta">{open} open{doneCount ? ` · ${doneCount} done` : ''}</span>
  </div>

  <form onsubmit={submit}>
    <label class="sr-only" for="task-title">New task</label>
    <input id="task-title" bind:this={input} bind:value={title} placeholder="What are you focusing on?  (N)" maxlength="140" autocomplete="off" />
    <label class="est" title="Estimated pomodoros">
      <span class="sr-only">Estimated pomodoros</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" stroke-linecap="round" /></svg>
      <input type="number" min="1" max="12" bind:value={estimate} />
    </label>
    <button class="add" type="submit" aria-label="Add task" disabled={!title.trim()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
    </button>
  </form>

  {#if tasks.length === 0}
    <p class="empty">No tasks yet. Add one and the next focus block will be credited to it.</p>
  {:else}
    <ul>
      {#each tasks as t, i (t.id)}
        <li class:done={t.done} class:current={!t.done && tasks.findIndex((x) => !x.done) === i}>
          <button class="check" role="checkbox" aria-checked={t.done} aria-label="Mark {t.title} {t.done ? 'not done' : 'done'}" onclick={() => (tasks = toggleTask(tasks, t.id))}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7" /></svg>
          </button>
          <span class="title">{t.title}</span>
          <span class="pips" title="{t.spent} of {t.estimate} pomodoros" aria-label="{t.spent} of {t.estimate} pomodoros">
            {#each Array(Math.max(t.estimate, t.spent)) as _, k (k)}
              <i class:filled={k < t.spent} class:over={k >= t.estimate}></i>
            {/each}
          </span>
          <span class="row-actions">
            <button aria-label="Move {t.title} up" onclick={() => (tasks = moveTask(tasks, t.id, -1))} disabled={i === 0}>↑</button>
            <button aria-label="Delete {t.title}" onclick={() => (tasks = removeTask(tasks, t.id))}>✕</button>
          </span>
        </li>
      {/each}
    </ul>
    {#if doneCount}
      <button class="link" onclick={() => (tasks = clearDone(tasks))}>Clear finished</button>
    {/if}
  {/if}
</section>

<style>
  .tasks { padding: 20px 22px; display: flex; flex-direction: column; gap: 14px; }
  .head { display: flex; align-items: baseline; justify-content: space-between; }
  h2 { margin: 0; font-family: var(--font-display); font-weight: 500; font-size: 1.2rem; }
  .meta { color: var(--muted); font-size: 0.85rem; }
  form { display: flex; gap: 8px; }
  form > input {
    flex: 1;
    min-width: 0;
    padding: 11px 14px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface-strong);
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  form > input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent); }
  .est {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0 8px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface-strong);
    color: var(--muted);
  }
  .est svg { width: 15px; height: 15px; flex: none; }
  .est input { width: 36px; border: 0; background: transparent; padding: 0; text-align: center; }
  .est input:focus { outline: none; }
  .add {
    width: 44px;
    border: 0;
    border-radius: var(--radius-sm);
    background: var(--accent);
    color: #fff;
    display: grid;
    place-items: center;
    transition: opacity 0.2s, transform 0.2s var(--ease);
  }
  .add:disabled { opacity: 0.4; cursor: default; }
  .add:not(:disabled):hover { transform: translateY(-1px); }
  .add svg { width: 18px; height: 18px; }
  .empty { margin: 4px 0; color: var(--muted); font-size: 0.92rem; line-height: 1.5; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
  li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 10px;
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
    transition: background 0.2s, border-color 0.2s;
  }
  li:hover { background: var(--faint); }
  li.current { border-color: color-mix(in srgb, var(--focus) 35%, transparent); background: color-mix(in srgb, var(--focus) 7%, transparent); }
  .check {
    width: 22px;
    height: 22px;
    flex: none;
    border-radius: 7px;
    border: 2px solid var(--muted);
    background: transparent;
    padding: 2px;
    color: transparent;
    display: grid;
    place-items: center;
    transition: background 0.2s, border-color 0.2s, color 0.2s;
  }
  .check svg { width: 14px; height: 14px; }
  .done .check { background: var(--focus); border-color: var(--focus); color: #fff; }
  .title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .done .title { color: var(--muted); text-decoration: line-through; }
  .pips { display: flex; gap: 3px; }
  .pips i { width: 7px; height: 7px; border-radius: 50%; border: 1.5px solid var(--focus); opacity: 0.7; }
  .pips i.filled { background: var(--focus); opacity: 1; }
  .pips i.over { border-color: var(--break); background: var(--break); }
  .row-actions { display: flex; gap: 2px; opacity: 0; transition: opacity 0.2s; }
  li:hover .row-actions,
  li:focus-within .row-actions { opacity: 1; }
  .row-actions button {
    border: 0;
    background: transparent;
    color: var(--muted);
    width: 26px;
    height: 26px;
    border-radius: 7px;
  }
  .row-actions button:hover:not(:disabled) { background: var(--faint); color: var(--text); }
  .row-actions button:disabled { opacity: 0.3; cursor: default; }
  .link { align-self: flex-start; border: 0; background: none; padding: 0; color: var(--muted); font-size: 0.85rem; text-decoration: underline; text-underline-offset: 3px; }
  @media (hover: none) { .row-actions { opacity: 1; } }
</style>
