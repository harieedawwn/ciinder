<script lang="ts">
  // `mindmap` embed (docs/spec/embeds.md §3): tree view < 720px, map view ≥ 720px and in fullscreen.
  import type { MindmapModel } from '../core/embeds/mindmap'
  import { play } from '../lib/sound'
  import Rich from '../render/Rich.svelte'
  import Icon from '../ui/Icon.svelte'
  import MindCanvas from './MindCanvas.svelte'
  import MindTree from './MindTree.svelte'
  import { MindState } from './mindState.svelte'
  import type { EmbedProps } from './registry'

  let { model }: EmbedProps<MindmapModel> = $props()

  const st = $derived(new MindState(model))
  const ZOOMS = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2]
  let width = $state(0)
  let zi = $state(3)
  let full = $state(false)
  let dialog = $state<HTMLDialogElement>()
  const map = $derived(width >= 720)
  const opened = $derived(st.maskable.filter((id) => st.revealed.has(id)).length)
  const summary = $derived(`Sơ đồ tư duy: ${model.root.text}, ${model.count} mục`)

  function zoom(d: number) {
    zi = d === 0 ? 3 : Math.max(0, Math.min(ZOOMS.length - 1, zi + d))
    play('press')
  }

  function setFull(on: boolean) {
    full = on
    if (on) dialog?.showModal()
    else dialog?.close()
    play(on ? 'open' : 'close')
  }
</script>

{#snippet tools(inFull: boolean)}
  <div class="tools">
    {#if st.mask}<span class="count" aria-live="polite">Đã mở {opened}/{st.maskable.length}</span>{/if}
    <button type="button" class="tb" onclick={() => (st.expandAll(), play('expand'))}>Mở hết</button>
    <button type="button" class="tb" onclick={() => (st.collapseFrom(1), play('collapse'))}>Thu gọn</button>
    {#if st.maskable.length}
      <button type="button" class="tb" aria-pressed={st.mask} onclick={() => (st.setMask(!st.mask), play('select'))}>Che chữ</button>
    {/if}
    {#if inFull || map}
      <span class="zoom" role="group" aria-label="Thu phóng">
        <button type="button" class="tb z" aria-label="Thu nhỏ" disabled={zi === 0} onclick={() => zoom(-1)}>−</button>
        <button type="button" class="tb z pct" onclick={() => zoom(0)}>{Math.round(ZOOMS[zi] * 100)}%</button>
        <button type="button" class="tb z" aria-label="Phóng to" disabled={zi === ZOOMS.length - 1} onclick={() => zoom(1)}>+</button>
      </span>
    {/if}
    {#if !inFull}
      <button type="button" class="tb icon" aria-label="Toàn màn hình" onclick={() => setFull(true)}><Icon name="expand" size={18} /></button>
    {/if}
  </div>
{/snippet}

<figure class="mm" role="group" aria-label={summary} bind:clientWidth={width}>
  {@render tools(false)}
  {#if map}
    <MindCanvas {st} zoom={ZOOMS[zi]} />
  {:else}
    <div class="tree">
      <div class="root"><Rich inline src={model.root.text} /></div>
      <MindTree node={model.root} {st} />
    </div>
  {/if}
</figure>

<dialog class="mm-full" bind:this={dialog} onclose={() => (full = false)} aria-label={summary}>
  {#if full}
    <div class="full-head">
      <p class="full-title"><Rich inline src={model.root.text} /></p>
      <button type="button" class="tb icon close" aria-label="Đóng" onclick={() => setFull(false)}><Icon name="close" size={20} /></button>
      {@render tools(true)}
    </div>
    <div class="full-body"><MindCanvas {st} zoom={ZOOMS[zi]} full /></div>
  {/if}
</dialog>

<style>
  .mm { margin: 0; font-weight: 400; display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; min-width: 0; }
  .tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 2px; min-width: 0; }
  .tb {
    min-height: 36px; padding: 0 10px; border: 0; border-radius: var(--r-chip); background: none; color: var(--muted);
    font: inherit; font-size: var(--fs-xs); font-weight: 600; position: relative;
  }
  .tb::before { content: ''; position: absolute; inset: -2px 0; }
  .tb[aria-pressed='true'] { background: var(--mark); color: var(--ink); }
  .tb:disabled { opacity: 0.4; }
  .tb.icon { display: inline-grid; place-items: center; width: 40px; padding: 0; }
  .tb.z { min-width: 36px; padding: 0 6px; font-variant-numeric: tabular-nums; }
  .tb.pct { min-width: 52px; }
  .tb:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  @media (hover: hover) { .tb:not(:disabled):hover { color: var(--ink); background: var(--bg); } .tb[aria-pressed='true']:hover { background: var(--mark); } }
  .zoom { display: inline-flex; align-items: center; }
  .count { margin-right: auto; font-size: var(--fs-xs); color: var(--muted); font-variant-numeric: tabular-nums; }
  .tree { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  .root { justify-self: start; max-width: 100%; padding: 8px 12px; border-radius: 8px; background: var(--ink); color: var(--bg); font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }

  .mm-full {
    width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0;
    background: var(--bg); color: var(--ink);
  }
  .mm-full[open] { display: grid; grid-template-rows: auto minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); }
  .mm-full::backdrop { background: rgb(0 0 0 / 0.32); }
  .full-head {
    display: grid; grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: 'title tools close'; align-items: center; gap: 4px 8px; min-width: 0;
    padding: max(8px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) 8px max(16px, env(safe-area-inset-left));
    border-bottom: 1px solid var(--line); background: var(--surface);
  }
  .full-title { grid-area: title; min-width: 0; margin: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .full-head .tools { grid-area: tools; }
  .full-head .close { grid-area: close; }
  @media (max-width: 640px) {
    .full-head { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'title close' 'tools tools'; }
    .full-head .tools { justify-content: flex-start; margin-left: -10px; }
  }
  .full-body { min-height: 0; padding-bottom: env(safe-area-inset-bottom); }
</style>
