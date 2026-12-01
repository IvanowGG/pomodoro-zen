<script lang="ts">
  import { onMount } from 'svelte';
  import {
    DEFAULT_SETTINGS,
    PHASE_LABEL,
    advance,
    clampSettings,
    formatClock,
    initialState,
    pause,
    progress,
    remaining,
    reset,
    start,
    switchTo,
    type Phase,
    type Settings,
    type TimerState,
  } from './lib/timer';
  import { creditActive, type Task } from './lib/tasks';
  import type { Session } from './lib/stats';
  import { AMBIENTS, SoundEngine, type Ambient } from './lib/audio';
  import { isArray, isObject, load, save } from './lib/storage';
  import { notify, requestPermission } from './lib/notify';
  import { demoSessions, demoTasks } from './lib/demo';
  import Tasks from './components/Tasks.svelte';
  import Stats from './components/Stats.svelte';
  import SettingsDialog from './components/SettingsDialog.svelte';
  import HelpDialog from './components/HelpDialog.svelte';

  type Mode = 'light' | 'dark';
  type Theme = 'clay' | 'sage' | 'dusk';

  const params = new URLSearchParams(location.search);
  const demo = params.has('demo');

  let settings = $state<Settings>(clampSettings(load('settings', DEFAULT_SETTINGS, isObject)));
  let timer = $state<TimerState>(
    params.get('demo') === 'running'
      ? // a focus block 9 minutes in, two blocks done in this cycle
        { ...start(initialState(DEFAULT_SETTINGS), Date.now() - 9 * 60_000), completed: 2 }
      : load('timer', initialState(DEFAULT_SETTINGS), isObject),
  );
  let tasks = $state<Task[]>(demo ? demoTasks() : load('tasks', [], isArray));
  let sessions = $state<Session[]>(demo ? demoSessions(Date.now()) : load('sessions', [], isArray));
  let theme = $state<Theme>(load('theme', 'clay'));
  const forced = params.get('theme');
  const prefersDark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
  let mode = $state<Mode>(
    forced === 'dark' || forced === 'light' ? forced : load<Mode>('mode', prefersDark ? 'dark' : 'light'),
  );
  let ambient = $state<Ambient>('off');
  let volume = $state<number>(load('volume', 0.5));
  let now = $state(Date.now());
  let showSettings = $state(false);
  let showHelp = $state(params.get('demo') === 'help');
  let toast = $state<string | null>(null);
  let taskInput: HTMLInputElement | undefined = $state();

  const sound = new SoundEngine();

  const left = $derived(remaining(timer, now));
  const pct = $derived(progress(timer, settings, now));
  const clock = $derived(formatClock(left));
  const isBreak = $derived(timer.phase !== 'focus');
  const activeTask = $derived(tasks.find((t) => !t.done));
  const R = 140;
  const C = 2 * Math.PI * R;

  // persistence
  $effect(() => save('settings', settings));
  $effect(() => save('timer', timer));
  $effect(() => {
    if (!demo) save('tasks', tasks);
  });
  $effect(() => {
    if (!demo) save('sessions', sessions);
  });
  $effect(() => save('theme', theme));
  $effect(() => {
    if (!forced) save('mode', mode);
  });
  $effect(() => save('volume', volume));

  // theme + title
  $effect(() => {
    const root = document.documentElement;
    root.dataset.mode = mode;
    root.dataset.theme = theme;
    root.style.setProperty('--accent', isBreak ? 'var(--break)' : 'var(--focus)');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#12131a' : '#f5f1ea');
  });
  $effect(() => {
    document.title = timer.running ? `${clock} · ${PHASE_LABEL[timer.phase]} — Pomodoro Zen` : 'Pomodoro Zen';
  });
  $effect(() => sound.setVolume(volume));

  function flash(msg: string) {
    toast = msg;
    setTimeout(() => {
      if (toast === msg) toast = null;
    }, 3200);
  }

  function complete() {
    const finishedPhase = timer.phase;
    if (finishedPhase === 'focus') {
      const { list, title } = creditActive(tasks);
      tasks = list;
      sessions = [...sessions, { at: Date.now(), minutes: settings.focus, tasks: title ? [title] : [] }];
    }
    timer = advance(timer, settings, Date.now(), true);
    sound.chime(finishedPhase !== 'focus');
    const msg =
      finishedPhase === 'focus'
        ? `Focus block done. Time for a ${timer.phase === 'long' ? 'long' : 'short'} break.`
        : 'Break over. Back to focus.';
    notify('Pomodoro Zen', msg);
    flash(msg);
  }

  function toggle() {
    if (timer.running) {
      timer = pause(timer, Date.now());
    } else {
      void requestPermission();
      timer = start(timer, Date.now());
    }
  }
  function doReset() {
    timer = reset(timer, settings);
  }
  function skip() {
    timer = advance(timer, settings, Date.now(), false);
  }
  function go(p: Phase) {
    timer = switchTo(timer, p, settings);
  }
  function setAmbient(a: Ambient) {
    ambient = a;
    sound.play(a);
  }
  function cycleAmbient() {
    const i = AMBIENTS.findIndex((a) => a.id === ambient);
    setAmbient(AMBIENTS[(i + 1) % AMBIENTS.length].id);
  }
  function applySettings(s: Settings) {
    const lengthChanged = s[timer.phase] !== settings[timer.phase];
    settings = s;
    if (lengthChanged && !timer.running) timer = reset(timer, s);
    showSettings = false;
  }

  function onKey(e: KeyboardEvent) {
    const el = e.target as HTMLElement;
    if (el.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (showSettings || showHelp) return;
    const k = e.key.toLowerCase();
    const actions: Record<string, () => void> = {
      ' ': toggle,
      r: doReset,
      s: skip,
      '1': () => go('focus'),
      '2': () => go('short'),
      '3': () => go('long'),
      n: () => taskInput?.focus(),
      m: cycleAmbient,
      d: () => (mode = mode === 'dark' ? 'light' : 'dark'),
      t: () => (theme = theme === 'clay' ? 'sage' : theme === 'sage' ? 'dusk' : 'clay'),
      ',': () => (showSettings = true),
      '?': () => (showHelp = true),
    };
    const fn = actions[k];
    if (fn) {
      e.preventDefault();
      fn();
    }
  }

  onMount(() => {
    const id = setInterval(() => {
      now = Date.now();
      if (timer.running && remaining(timer, now) <= 0) complete();
    }, 250);
    return () => {
      clearInterval(id);
      sound.stopAmbient();
    };
  });
</script>

<svelte:window onkeydown={onKey} />

<div class="shell">
  <header>
    <div class="brand">
      <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="2.5" opacity=".25" /><path d="M16 3a13 13 0 0 1 13 13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" /><circle cx="16" cy="16" r="3.5" fill="currentColor" /></svg>
      <span>Pomodoro <em>Zen</em></span>
    </div>
    <div class="tools">
      <div class="swatches" role="radiogroup" aria-label="Color theme">
        {#each ['clay', 'sage', 'dusk'] as const as t (t)}
          <button
            class="swatch {t}"
            role="radio"
            aria-checked={theme === t}
            aria-label="{t} theme"
            title="{t} theme (T)"
            onclick={() => (theme = t)}
          ></button>
        {/each}
      </div>
      <button class="icon-btn" aria-label="Toggle dark mode (D)" title="Toggle dark mode (D)" onclick={() => (mode = mode === 'dark' ? 'light' : 'dark')}>
        {#if mode === 'dark'}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        {:else}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
        {/if}
      </button>
      <button class="icon-btn" aria-label="Settings (,)" title="Settings (,)" onclick={() => (showSettings = true)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" /></svg>
      </button>
      <button class="icon-btn" aria-label="Keyboard shortcuts (?)" title="Keyboard shortcuts (?)" onclick={() => (showHelp = true)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></svg>
      </button>
    </div>
  </header>

  <main>
    <section class="card timer" aria-label="Timer">
      <div class="phases" role="tablist" aria-label="Phase">
        {#each ['focus', 'short', 'long'] as const as p, i (p)}
          <button role="tab" aria-selected={timer.phase === p} class:active={timer.phase === p} onclick={() => go(p)} title="{PHASE_LABEL[p]} ({i + 1})">
            {PHASE_LABEL[p]}
          </button>
        {/each}
      </div>

      <div class="dial" class:running={timer.running}>
        <svg viewBox="0 0 320 320" aria-hidden="true">
          <circle cx="160" cy="160" r={R} class="track" />
          <circle cx="160" cy="160" r={R} class="bar" stroke-dasharray={C} stroke-dashoffset={C * (1 - pct)} transform="rotate(-90 160 160)" />
          {#each Array(60) as _, i (i)}
            <line x1="160" y1="8" x2="160" y2={i % 5 === 0 ? 16 : 12} class="tick" transform="rotate({i * 6} 160 160)" />
          {/each}
        </svg>
        <div class="readout">
          <div class="time" aria-live="off">{clock}</div>
          <div class="label">
            {#if isBreak}
              {timer.phase === 'long' ? 'Rest deeply' : 'Breathe, stretch'}
            {:else if activeTask}
              <span class="sr-only">Working on:</span>{activeTask.title}
            {:else}
              Deep work
            {/if}
          </div>
        </div>
      </div>

      <div class="controls">
        <button class="icon-btn ghost" aria-label="Reset (R)" title="Reset (R)" onclick={doReset}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
        </button>
        <button class="primary" onclick={toggle} aria-label={timer.running ? 'Pause (Space)' : 'Start (Space)'}>
          {timer.running ? 'Pause' : left < settings[timer.phase] * 60_000 ? 'Resume' : 'Start'}
        </button>
        <button class="icon-btn ghost" aria-label="Skip to next phase (S)" title="Skip (S)" onclick={skip}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4l10 8-10 8V4zM19 5v14" /></svg>
        </button>
      </div>

      <div class="cycle" aria-label="{timer.completed} of {settings.longEvery} focus blocks before a long break">
        {#each Array(settings.longEvery) as _, i (i)}
          <span class="dot" class:done={i < timer.completed}></span>
        {/each}
      </div>

      <div class="ambient">
        <span class="amb-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></svg>
          Ambient
        </span>
        <div class="seg" role="radiogroup" aria-label="Ambient sound (M)">
          {#each AMBIENTS as a (a.id)}
            <button role="radio" aria-checked={ambient === a.id} class:on={ambient === a.id} onclick={() => setAmbient(a.id)}>{a.label}</button>
          {/each}
        </div>
        <label class="vol">
          <span class="sr-only">Volume</span>
          <input type="range" min="0" max="1" step="0.01" bind:value={volume} style="--v:{volume * 100}%" />
        </label>
      </div>
    </section>

    <div class="side">
      <Tasks bind:tasks bind:input={taskInput} />
      <Stats {sessions} {now} />
    </div>
  </main>

  <footer>
    Press <kbd>Space</kbd> to start · <kbd>?</kbd> for shortcuts · works offline
  </footer>
</div>

{#if toast}
  <div class="toast" role="status">{toast}</div>
{/if}

{#if showSettings}
  <SettingsDialog {settings} onsave={applySettings} onclose={() => (showSettings = false)} />
{/if}
{#if showHelp}
  <HelpDialog onclose={() => (showHelp = false)} />
{/if}

<style>
  .shell {
    max-width: 1120px;
    margin: 0 auto;
    padding: 20px 24px 32px;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--font-display);
    font-size: 1.35rem;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: var(--text);
  }
  .brand svg { width: 28px; height: 28px; color: var(--accent); transition: color 0.5s; }
  .brand em { font-style: italic; color: var(--accent); transition: color 0.5s; }
  .tools { display: flex; align-items: center; gap: 8px; }
  .swatches { display: flex; gap: 6px; margin-right: 6px; }
  .swatch {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 2px solid var(--surface-strong);
    box-shadow: 0 0 0 1px var(--border);
    padding: 0;
    transition: transform 0.2s var(--ease), box-shadow 0.2s;
  }
  .swatch.clay { background: linear-gradient(135deg, #d0643f 50%, #3f8f86 50%); }
  .swatch.sage { background: linear-gradient(135deg, #5f8a4f 50%, #4c7fae 50%); }
  .swatch.dusk { background: linear-gradient(135deg, #7a63d6 50%, #d07a9b 50%); }
  .swatch[aria-checked='true'] { box-shadow: 0 0 0 2px var(--text); transform: scale(1.08); }

  main {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 20px;
    align-items: start;
    align-content: start;
    flex: 1;
  }
  .side { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; min-width: 0; }

  .timer {
    padding: 22px 24px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
  }
  .phases {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 999px;
    background: var(--faint);
  }
  .phases button {
    border: 0;
    background: transparent;
    padding: 8px 16px;
    border-radius: 999px;
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--muted);
    transition: background 0.25s var(--ease), color 0.25s;
  }
  .phases button.active { background: var(--surface-strong); color: var(--text); box-shadow: 0 1px 6px rgba(0, 0, 0, 0.08); }

  .dial { position: relative; width: min(340px, 78vw); aspect-ratio: 1; }
  .dial svg { width: 100%; height: 100%; display: block; }
  .track { fill: none; stroke: var(--track); stroke-width: 10; }
  .bar {
    fill: none;
    stroke: var(--accent);
    stroke-width: 10;
    stroke-linecap: round;
    transition: stroke-dashoffset 0.3s linear, stroke 0.5s;
    filter: drop-shadow(0 0 10px color-mix(in srgb, var(--accent) 45%, transparent));
  }
  .tick { stroke: var(--muted); stroke-width: 1.5; opacity: 0.35; }
  .readout {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    text-align: center;
    gap: 6px;
    padding: 0 18%;
  }
  .time {
    font-family: var(--font-display);
    font-weight: 300;
    font-size: clamp(3.4rem, 15vw, 5.2rem);
    line-height: 1;
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
  }
  .running .time { animation: breathe 4s ease-in-out infinite; }
  @keyframes breathe { 50% { opacity: 0.82; } }
  .label {
    color: var(--muted);
    font-size: 0.95rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .controls { display: flex; align-items: center; gap: 16px; }
  .ghost { background: transparent; width: 48px; height: 48px; border-radius: 50%; }
  .primary {
    min-width: 150px;
    padding: 15px 34px;
    border-radius: 999px;
    border: 0;
    font-size: 1.05rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: #fff;
    background: var(--accent);
    box-shadow: 0 10px 30px -8px color-mix(in srgb, var(--accent) 70%, transparent);
    transition: transform 0.2s var(--ease), box-shadow 0.2s, background 0.5s;
  }
  :global(:root[data-mode='dark']) .primary { color: #16141c; }
  .primary:hover { transform: translateY(-2px); }
  .primary:active { transform: translateY(0) scale(0.98); }

  .cycle { display: flex; gap: 8px; }
  .dot { width: 9px; height: 9px; border-radius: 50%; background: var(--track); transition: background 0.4s; }
  .dot.done { background: var(--focus); }

  .ambient {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    justify-content: center;
    padding-top: 16px;
    border-top: 1px solid var(--border);
  }
  .amb-label { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: 0.88rem; }
  .amb-label svg { width: 16px; height: 16px; }
  .seg { display: flex; gap: 2px; padding: 3px; border-radius: 12px; background: var(--faint); }
  .seg button {
    border: 0;
    background: transparent;
    padding: 6px 12px;
    border-radius: 9px;
    font-size: 0.85rem;
    color: var(--muted);
    transition: background 0.2s, color 0.2s;
  }
  .seg button.on { background: var(--surface-strong); color: var(--accent); font-weight: 600; }
  .vol input {
    appearance: none;
    width: 110px;
    height: 6px;
    border-radius: 6px;
    background: linear-gradient(to right, var(--accent) var(--v), var(--track) var(--v));
  }
  .vol input::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--surface-strong);
    border: 2px solid var(--accent);
  }
  .vol input::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: var(--surface-strong); border: 2px solid var(--accent); }

  footer { text-align: center; color: var(--muted); font-size: 0.85rem; }

  .toast {
    position: fixed;
    left: 50%;
    bottom: 24px;
    transform: translateX(-50%);
    background: var(--text);
    color: var(--bg);
    padding: 12px 20px;
    border-radius: 14px;
    font-size: 0.92rem;
    box-shadow: var(--shadow);
    animation: rise 0.4s var(--ease);
    z-index: 50;
  }
  @keyframes rise { from { opacity: 0; transform: translate(-50%, 12px); } }

  @media (max-width: 860px) {
    main { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 480px) {
    .shell { padding: 14px 16px 24px; gap: 14px; }
    .brand span { font-size: 1.15rem; }
    .swatches { display: none; }
    .timer { padding: 16px 14px 18px; }
    .phases button { padding: 7px 11px; font-size: 0.84rem; }
    .vol input { width: 90px; }
    .amb-label { display: none; }
    .seg button { padding: 6px 10px; }
  }
</style>
