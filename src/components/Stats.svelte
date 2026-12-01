<script lang="ts">
  import { dailyTotals, dayKey, formatMinutes, sessionsToCsv, streak, totals, type Session } from '../lib/stats';

  let { sessions, now }: { sessions: Session[]; now: number } = $props();

  // Recompute at most once a minute, not on every timer tick.
  const minute = $derived(Math.floor(now / 60_000));
  const days = $derived(dailyTotals(sessions, 14, minute * 60_000));
  const t = $derived(totals(sessions, minute * 60_000));
  const run = $derived(streak(sessions, minute * 60_000));
  const max = $derived(Math.max(60, ...days.map((d) => d.minutes)));
  const avg = $derived(Math.round(days.reduce((a, d) => a + d.minutes, 0) / days.length));

  const W = 420;
  const H = 150;
  const PAD = 18;
  const gap = 6;
  const bw = $derived((W - gap * (days.length - 1)) / days.length);
  const y = (m: number) => H - PAD - (m / max) * (H - PAD - 8);

  function exportCsv() {
    const url = URL.createObjectURL(new Blob([sessionsToCsv(sessions)], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `focus-sessions-${dayKey(Date.now())}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
</script>

<section class="card stats" aria-labelledby="stats-h">
  <div class="head">
    <h2 id="stats-h">Focus rhythm</h2>
    <span class="meta">last 14 days</span>
  </div>

  <dl class="kpis">
    <div><dt>Today</dt><dd>{formatMinutes(t.todayMinutes)}</dd><small>{t.todaySessions} blocks</small></div>
    <div><dt>Streak</dt><dd>{run}<span class="unit">{run === 1 ? 'day' : 'days'}</span></dd><small>keep it going</small></div>
    <div><dt>All time</dt><dd>{formatMinutes(t.allMinutes)}</dd><small>{t.tasksDone} task blocks</small></div>
  </dl>

  <figure>
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="Bar chart of focus minutes per day for the last 14 days">
      <line x1="0" x2={W} y1={y(avg)} y2={y(avg)} class="avg" />
      {#each days as d, i (d.date)}
        <g class="col" class:today={i === days.length - 1}>
          <rect x={i * (bw + gap)} y={y(d.minutes)} width={bw} height={Math.max(0, H - PAD - y(d.minutes))} rx="5">
            <title>{d.date}: {formatMinutes(d.minutes)}</title>
          </rect>
          {#if d.minutes === 0}
            <rect x={i * (bw + gap)} y={H - PAD - 3} width={bw} height="3" rx="1.5" class="zero" />
          {/if}
          <text x={i * (bw + gap) + bw / 2} y={H - 3} text-anchor="middle">{d.label}</text>
        </g>
      {/each}
    </svg>
    <figcaption>
      <span>Dashed line: 14-day average ({formatMinutes(avg)} / day)</span>
      <button class="export" onclick={exportCsv} disabled={!sessions.length}>Export CSV</button>
    </figcaption>
  </figure>
</section>

<style>
  .stats { padding: 20px 22px; display: flex; flex-direction: column; gap: 14px; }
  .head { display: flex; align-items: baseline; justify-content: space-between; }
  h2 { margin: 0; font-family: var(--font-display); font-weight: 500; font-size: 1.2rem; }
  .meta { color: var(--muted); font-size: 0.85rem; }
  .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0; }
  .kpis div { padding: 12px 14px; border-radius: var(--radius-sm); background: var(--faint); }
  dt { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
  dd { margin: 4px 0 2px; font-family: var(--font-display); font-size: 1.55rem; font-weight: 500; font-variant-numeric: tabular-nums; }
  .unit { font-size: 0.85rem; margin-left: 4px; color: var(--muted); font-family: var(--font-ui); }
  small { color: var(--muted); font-size: 0.75rem; }
  figure { margin: 0; }
  svg { width: 100%; height: auto; display: block; overflow: visible; }
  rect { fill: color-mix(in srgb, var(--focus) 45%, transparent); transition: y 0.5s var(--ease), height 0.5s var(--ease); }
  .col:hover rect { fill: var(--focus); }
  .today rect { fill: var(--focus); }
  rect.zero { fill: var(--track); }
  text { font-size: 10px; fill: var(--muted); font-family: var(--font-ui); }
  .avg { stroke: var(--muted); stroke-dasharray: 4 4; opacity: 0.5; }
  figcaption { margin-top: 6px; font-size: 0.75rem; color: var(--muted); display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .export { border: 1px solid var(--border); background: transparent; color: var(--muted); border-radius: 8px; padding: 4px 10px; font-size: 0.75rem; transition: color 0.2s, border-color 0.2s; }
  .export:hover:not(:disabled) { color: var(--text); border-color: var(--muted); }
  .export:disabled { opacity: 0.4; cursor: default; }
  @media (max-width: 480px) {
    dd { font-size: 1.1rem; white-space: nowrap; }
    .kpis div { padding: 10px; }
  }
</style>
