<script lang="ts">
  import { onMount, type Snippet } from 'svelte';

  let { title, onclose, children }: { title: string; onclose: () => void; children: Snippet } = $props();
  let dialog: HTMLDialogElement;

  onMount(() => {
    dialog.showModal();
  });
</script>

<dialog
  bind:this={dialog}
  aria-label={title}
  onclose={onclose}
  onclick={(e) => {
    if (e.target === dialog) onclose();
  }}
>
  <div class="inner">
    <div class="top">
      <h2>{title}</h2>
      <button class="icon-btn" aria-label="Close" onclick={onclose}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 0;
    width: min(440px, calc(100vw - 32px));
    background: var(--surface-strong);
    color: var(--text);
    box-shadow: 0 30px 80px -20px rgba(0, 0, 0, 0.45);
    animation: pop 0.3s var(--ease);
  }
  dialog::backdrop { background: rgba(10, 10, 20, 0.35); backdrop-filter: blur(4px); }
  .inner { padding: 20px 22px 22px; }
  .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
  h2 { margin: 0; font-family: var(--font-display); font-weight: 500; font-size: 1.3rem; }
  @keyframes pop { from { opacity: 0; transform: translateY(10px) scale(0.98); } }
</style>
