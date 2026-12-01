<script lang="ts">
  // `geo` embed (docs/spec/embeds.md §4): plane and solid geometry drawn as one SVG; tap opens a fullscreen sheet.
  import { layout, type Scene } from '../core/embeds/geoLayout'
  import type { GeoModel } from '../core/embeds/geo'
  import { play } from '../lib/sound'
  import Icon from '../ui/Icon.svelte'
  import type { EmbedProps } from './registry'

  let { model }: EmbedProps<GeoModel> = $props()

  const scene = $derived(layout(model))
  let dialog = $state<HTMLDialogElement>()
  let full = $state(false)

  function setFull(on: boolean) {
    full = on
    if (on) dialog?.showModal()
    else dialog?.close()
    play(on ? 'open' : 'close')
  }
</script>

{#snippet drawing(sc: Scene)}
  <svg viewBox={sc.vb.join(' ')} role="img" aria-label={sc.summary} preserveAspectRatio="xMidYMid meet">
    {#each sc.fills as f}<path d={f.d} class="fill" class:mark={f.mark} />{/each}
    {#each sc.strokes as s}
      <path d={s.d} class="st" class:dash={s.dash} class:thick={s.thick} class:accent={s.accent} vector-effect="non-scaling-stroke" />
    {/each}
    {#each sc.dots as d}<circle cx={d[0]} cy={d[1]} r="2.6" class="dot" />{/each}
    {#each sc.labels as l}
      <text x={l.x} y={l.y} class="lbl" text-anchor="middle" dominant-baseline="central">
        {#each l.parts as p, i}
          {#if p.sub}<tspan dy="4" font-size="11">{p.t}</tspan>{:else}<tspan dy={i && l.parts[i - 1].sub ? -4 : 0}>{p.t}</tspan>{/if}
        {/each}
      </text>
    {/each}
  </svg>
{/snippet}

<figure class="geo">
  <button type="button" class="view" aria-label="Phóng to hình" onclick={() => setFull(true)}>{@render drawing(scene)}</button>
  {#if scene.caption}<figcaption>{scene.caption}</figcaption>{/if}
</figure>

<dialog class="geo-full" bind:this={dialog} onclose={() => (full = false)} aria-label={scene.summary}>
  {#if full}
    <button type="button" class="close" aria-label="Đóng" onclick={() => setFull(false)}><Icon name="close" size={20} /></button>
    <div class="sheet">{@render drawing(scene)}</div>
    {#if scene.caption}<p class="cap">{scene.caption}</p>{/if}
  {/if}
</dialog>

<style>
  .geo { margin: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; min-width: 0; justify-items: center; }
  .view { all: unset; box-sizing: border-box; display: block; width: 100%; min-width: 0; cursor: zoom-in; touch-action: pinch-zoom; border-radius: var(--r-ctl, 10px); }
  .view:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  svg { display: block; width: 100%; height: auto; max-height: 260px; }
  @media (min-width: 480px) { svg { max-height: 340px; } }
  .fill { fill: color-mix(in oklab, var(--accent) 16%, transparent); stroke: none; }
  .fill.mark { fill: color-mix(in oklab, var(--mark) 55%, transparent); }
  .st { fill: none; stroke: var(--ink); stroke-width: 1.6px; stroke-linecap: round; stroke-linejoin: round; }
  .st.thick { stroke-width: 2.6px; }
  .st.accent { stroke: var(--accent); }
  .st.dash { stroke: var(--muted); stroke-dasharray: 5 4; stroke-linecap: butt; }
  .st.dash.accent { stroke: var(--accent); }
  .dot { fill: var(--ink); }
  .lbl { fill: var(--ink); font: italic 15px 'Times New Roman', 'Noto Serif', Lora, serif; }
  figcaption, .cap { margin: 0; font-size: var(--fs-xs, 0.8125rem); color: var(--muted); text-align: center; overflow-wrap: anywhere; }

  .geo-full { width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: var(--bg); color: var(--ink); }
  .geo-full[open] { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; align-items: center; padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom)); }
  .geo-full::backdrop { background: rgb(0 0 0 / 0.32); }
  .sheet { min-width: 0; min-height: 0; height: 100%; display: grid; place-items: center; }
  .sheet svg { max-height: 100%; height: 100%; }
  .close { position: absolute; top: max(8px, env(safe-area-inset-top)); right: 8px; width: 44px; height: 44px; display: grid; place-items: center; border: 0; border-radius: var(--r-chip); background: var(--surface); color: var(--ink); }
  .cap { padding: 8px 0; }
</style>
