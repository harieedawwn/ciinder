<script lang="ts">
  // `plot` embed (docs/spec/embeds.md §5): function graphs drawn as one SVG.
  import type { PlotModel } from '../core/embeds/plot'
  import { layoutPlot } from '../core/embeds/plotLayout'
  import Figure from './Figure.svelte'
  import type { EmbedProps } from './registry'

  let { model }: EmbedProps<PlotModel> = $props()
  const sc = $derived(layoutPlot(model))
</script>

{#snippet draw()}
  <svg viewBox={sc.vb.join(' ')} role="img" aria-label={sc.summary} preserveAspectRatio="xMidYMid meet">
    {#each sc.grid as d}<path {d} class="grid" vector-effect="non-scaling-stroke" />{/each}
    {#each sc.asym as d}<path {d} class="dash" vector-effect="non-scaling-stroke" />{/each}
    {#each sc.axes as d}<path {d} class="ax" vector-effect="non-scaling-stroke" />{/each}
    {#each sc.proj as d}<path {d} class="dash" vector-effect="non-scaling-stroke" />{/each}
    {#each sc.curves as c}<path d={c.d} class="st" class:dash={c.dash} class:accent={c.accent} vector-effect="non-scaling-stroke" />{/each}
    {#each sc.dataLines as d}<path {d} class="st accent" vector-effect="non-scaling-stroke" />{/each}
    {#each sc.dots as p}<circle cx={p[0]} cy={p[1]} r="2.6" class="dot" />{/each}
    {#each sc.texts as t}<text x={t.x} y={t.y} text-anchor={t.a} class={t.cls}>{t.t}</text>{/each}
  </svg>
{/snippet}

<Figure label={sc.summary} caption={sc.caption} {draw} />

<style>
  path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .st { stroke: var(--ink); stroke-width: 1.6px; }
  .st.accent { stroke: var(--accent); }
  .st.dash, .dash { stroke: var(--muted); stroke-width: 1.2px; stroke-dasharray: 5 4; stroke-linecap: butt; }
  .st.dash.accent { stroke: var(--accent); }
  .ax { stroke: var(--ink); stroke-width: 1.2px; }
  .grid { stroke: var(--line); stroke-width: 1px; stroke-dasharray: 1 4; }
  .dot { fill: var(--ink); }
  text { fill: var(--ink); font: 11px var(--font-ui); }
  .tick { fill: var(--muted); font-size: 10px; }
  .axis, .pt { font: italic 13px 'Times New Roman', 'Noto Serif', Lora, serif; }
</style>
