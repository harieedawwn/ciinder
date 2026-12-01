<script lang="ts">
  // Shared frame for SVG embeds (plot, chart, flow): caption + tap-to-fullscreen sheet (docs/spec/embeds.md §2).
  import type { Snippet } from 'svelte'
  import { play } from '../lib/sound'
  import Icon from '../ui/Icon.svelte'

  let { label, caption = '', maxH = 320, draw }: { label: string; caption?: string; maxH?: number; draw: Snippet } = $props()

  let dialog = $state<HTMLDialogElement>()
  let full = $state(false)

  function setFull(on: boolean) {
    full = on
    if (on) dialog?.showModal()
    else dialog?.close()
    play(on ? 'open' : 'close')
  }
</script>

<figure class="fig" style="--max-h: {maxH}px">
  <button type="button" class="view" aria-label="Phóng to hình" onclick={() => setFull(true)}>{@render draw()}</button>
  {#if caption}<figcaption>{caption}</figcaption>{/if}
</figure>

<dialog class="fig-full" bind:this={dialog} onclose={() => (full = false)} aria-label={label}>
  {#if full}
    <button type="button" class="close" aria-label="Đóng" onclick={() => setFull(false)}><Icon name="close" size={20} /></button>
    <div class="sheet">{@render draw()}</div>
    {#if caption}<p class="cap">{caption}</p>{/if}
  {/if}
</dialog>

<style>
  .fig { margin: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; min-width: 0; justify-items: center; }
  .view { all: unset; box-sizing: border-box; display: block; width: 100%; min-width: 0; cursor: zoom-in; touch-action: pinch-zoom; border-radius: var(--r-ctl, 10px); }
  .view:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .view :global(svg) { display: block; width: 100%; height: auto; max-height: var(--max-h); }
  figcaption, .cap { margin: 0; font-size: var(--fs-xs, 0.8125rem); color: var(--muted); text-align: center; overflow-wrap: anywhere; }

  .fig-full { width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: var(--bg); color: var(--ink); }
  .fig-full[open] { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; align-items: center; padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom)); }
  .fig-full::backdrop { background: var(--scrim); }
  .sheet { min-width: 0; min-height: 0; height: 100%; display: grid; place-items: center; }
  .sheet :global(svg) { max-height: 100%; height: 100%; }
  .close { position: absolute; top: max(8px, env(safe-area-inset-top)); right: 8px; width: 44px; height: 44px; display: grid; place-items: center; border: 0; border-radius: var(--r-chip); background: var(--surface); color: var(--ink); }
  .cap { padding: 8px 0; }
</style>
