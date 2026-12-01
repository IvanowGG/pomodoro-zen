<script lang="ts">
  import Modal from './Modal.svelte';

  let { onclose }: { onclose: () => void } = $props();

  const SHORTCUTS: [string, string][] = [
    ['Space', 'Start / pause'],
    ['R', 'Reset current phase'],
    ['S', 'Skip to next phase'],
    ['1 2 3', 'Focus / short / long break'],
    ['N', 'Add a task'],
    ['M', 'Cycle ambient sound'],
    ['D', 'Toggle dark mode'],
    ['T', 'Cycle color theme'],
    [',', 'Settings'],
    ['?', 'This help'],
  ];
</script>

<Modal title="Keyboard shortcuts" {onclose}>
  <ul>
    {#each SHORTCUTS as [keys, what] (keys)}
      <li>
        <span>{what}</span>
        <span class="keys">{#each keys.split(' ') as k (k)}<kbd>{k}</kbd>{/each}</span>
      </li>
    {/each}
  </ul>
  <p>Timer state, tasks and stats are stored locally in your browser. Install the app from the address bar to use it offline.</p>
</Modal>

<style>
  ul { list-style: none; margin: 0; padding: 0; display: grid; }
  li { display: flex; justify-content: space-between; align-items: center; padding: 9px 0; border-bottom: 1px solid var(--border); }
  .keys { display: flex; gap: 4px; }
  p { color: var(--muted); font-size: 0.85rem; line-height: 1.5; margin: 14px 0 0; }
</style>
