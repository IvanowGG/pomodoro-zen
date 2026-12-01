<script lang="ts">
  import Modal from './Modal.svelte';
  import { DEFAULT_SETTINGS, clampSettings, type Settings } from '../lib/timer';

  let { settings, onsave, onclose }: { settings: Settings; onsave: (s: Settings) => void; onclose: () => void } = $props();

  // Edit a local copy; nothing changes until Save.
  // svelte-ignore state_referenced_locally
  let draft = $state({ ...settings });

  const fields: { key: 'focus' | 'short' | 'long' | 'longEvery'; label: string; unit: string; max: number }[] = [
    { key: 'focus', label: 'Focus', unit: 'min', max: 180 },
    { key: 'short', label: 'Short break', unit: 'min', max: 60 },
    { key: 'long', label: 'Long break', unit: 'min', max: 120 },
    { key: 'longEvery', label: 'Long break every', unit: 'blocks', max: 12 },
  ];
</script>

<Modal title="Settings" {onclose}>
  <form
    onsubmit={(e) => {
      e.preventDefault();
      onsave(clampSettings(draft));
    }}
  >
    {#each fields as f (f.key)}
      <label class="row">
        <span>{f.label}</span>
        <span class="num">
          <input type="number" min="1" max={f.max} step="1" bind:value={draft[f.key]} required />
          <small>{f.unit}</small>
        </span>
      </label>
    {/each}
    <label class="row toggle">
      <span>Auto-start next phase</span>
      <input type="checkbox" bind:checked={draft.autoStart} />
    </label>
    <div class="actions">
      <button type="button" class="ghost" onclick={() => (draft = { ...DEFAULT_SETTINGS })}>Defaults</button>
      <button type="submit" class="save">Save</button>
    </div>
  </form>
</Modal>

<style>
  form { display: grid; gap: 4px; }
  .row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border); }
  .num { display: flex; align-items: center; gap: 8px; }
  .num input {
    width: 72px;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--bg);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  small { color: var(--muted); width: 42px; }
  .toggle input {
    appearance: none;
    width: 42px;
    height: 24px;
    border-radius: 999px;
    background: var(--track);
    position: relative;
    transition: background 0.2s;
  }
  .toggle input::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
    transition: transform 0.25s var(--ease);
  }
  .toggle input:checked { background: var(--accent); }
  .toggle input:checked::after { transform: translateX(18px); }
  .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
  .actions button { padding: 10px 18px; border-radius: 12px; border: 1px solid var(--border); font-weight: 500; }
  .ghost { background: transparent; }
  .save { background: var(--accent); color: #fff; border-color: transparent !important; }
</style>
