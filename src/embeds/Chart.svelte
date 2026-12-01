<script lang="ts">
  // `chart` embed (docs/spec/embeds.md §7): bar / stacked / percent / hbar / line / area / pie / combo as one SVG + legend.
  import type { ChartModel } from '../core/embeds/chart'
  import { layoutChart } from '../core/embeds/chartLayout'
  import Figure from './Figure.svelte'
  import type { EmbedProps } from './registry'

  let { model }: EmbedProps<ChartModel> = $props()
  const sc = $derived(layoutChart(model))
</script>

{#snippet draw()}
  <svg viewBox={sc.vb.join(' ')} role="img" aria-label={sc.summary} preserveAspectRatio="xMidYMid meet">
    {#each sc.lines as d}<path {d} class="grid" vector-effect="non-scaling-stroke" />{/each}
    {#each sc.rects as r}<rect x={r.x} y={r.y} width={r.w} height={r.h} class="s{r.c % 6}" />{/each}
    {#each sc.shapes as s}
      <path d={s.d} class="sh s{s.c % 6}" class:fill={s.fill} class:stk={s.stroke} class:dash={s.dash} vector-effect="non-scaling-stroke" />
    {/each}
    {#each sc.dots as p}<circle cx={p.x} cy={p.y} r="3" class="dot s{p.c % 6}" />{/each}
    {#each sc.texts as t}<text x={t.x} y={t.y} text-anchor={t.a} class={t.cls}>{t.t}</text>{/each}
  </svg>
{/snippet}

<div class="chart">
  {#if sc.title}<p class="title">{sc.title}</p>{/if}
  <Figure label={sc.summary} maxH={300} {draw} />
  <ul class="legend">
    {#each sc.legend as l}
      <li><i class="sw s{l.c % 6}" class:ln={l.line} class:dash={l.dash}></i><span>{l.name}</span></li>
    {/each}
  </ul>
</div>

<style>
  .chart { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; min-width: 0; }
  .title { margin: 0; text-align: center; font-weight: 600; font-size: var(--fs-sm); overflow-wrap: anywhere; }
  /* Six series colours from theme tokens; they differ in hue and lightness so they hold in all five themes. */
  .s0 { --c: var(--accent); }
  .s1 { --c: var(--good); }
  .s2 { --c: var(--bad); }
  .s3 { --c: var(--mark-strong); }
  .s4 { --c: color-mix(in oklab, var(--ink) 55%, var(--surface)); }
  .s5 { --c: color-mix(in oklab, var(--accent) 50%, var(--bad)); }
  rect, .fill { fill: var(--c); }
  .sh { fill: none; stroke: var(--c); stroke-width: 2px; stroke-linecap: round; stroke-linejoin: round; }
  .sh.fill { fill: var(--c); }
  .sh.stk { stroke: var(--surface); stroke-width: 1.4px; }
  .sh.dash { stroke-dasharray: 5 4; }
  .dot { fill: var(--c); stroke: var(--surface); stroke-width: 1px; }
  .grid { fill: none; stroke: var(--line); stroke-width: 1px; }
  text { fill: var(--ink); font: 11px var(--font-ui); }
  .tick, .unit { fill: var(--muted); font-size: 10px; }
  .on { fill: var(--on-accent); font-size: 10px; font-weight: 600; }
  .legend { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; justify-content: center; font-size: var(--fs-xs); min-width: 0; }
  .legend li { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .legend span { overflow-wrap: anywhere; }
  .sw { width: 12px; height: 12px; border-radius: 3px; background: var(--c); flex: none; }
  .sw.ln { height: 3px; border-radius: 2px; }
  .sw.dash { background: repeating-linear-gradient(90deg, var(--c) 0 4px, transparent 4px 7px); }
</style>
