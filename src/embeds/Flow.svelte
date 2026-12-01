<script lang="ts">
  // `flow` embed (docs/spec/embeds.md §9): layered boxes and arrows; left→right when wide and ≤ 4 ranks.
  import type { FlowModel } from '../core/embeds/flow'
  import { layoutFlow, ranksOf } from '../core/embeds/flowLayout'
  import Rich from '../render/Rich.svelte'
  import Figure from './Figure.svelte'
  import type { EmbedProps } from './registry'

  let { model }: EmbedProps<FlowModel> = $props()

  let w = $state(360)
  const wide = $derived(w >= 560 && ranksOf(model).rank.reduce((a, b) => Math.max(a, b), 0) < 4)
  const sc = $derived(layoutFlow(model, wide ? 'LR' : 'TB', w < 400 ? 150 : 190))
</script>

{#snippet draw()}
  <svg viewBox="0 0 {sc.vb[0]} {sc.vb[1]}" role="img" aria-label={sc.summary} preserveAspectRatio="xMidYMid meet" style="max-height:{Math.max(sc.vb[1], 60)}px">
    {#each sc.edges as e}
      <path d={e.d} class="ed" vector-effect="non-scaling-stroke" />
      <path d={e.head} class="ed" vector-effect="non-scaling-stroke" />
      {#if e.label}
        <foreignObject x={e.lx - 50} y={e.ly - 11} width="100" height="22"><div class="el"><Rich inline src={e.label} /></div></foreignObject>
      {/if}
    {/each}
    {#each sc.nodes as n}
      <rect x={n.x} y={n.y} width={n.w} height={n.h} rx="8" class="nd" vector-effect="non-scaling-stroke" />
      <foreignObject x={n.x} y={n.y} width={n.w} height={n.h}><div class="nt"><Rich inline src={n.text} /></div></foreignObject>
    {/each}
  </svg>
{/snippet}

<div class="flow" bind:clientWidth={w}>
  <Figure label={sc.summary} maxH={420} {draw} />
</div>

<style>
  .flow { min-width: 0; }
  .ed { fill: none; stroke: var(--ink); stroke-width: 1.5px; stroke-linecap: round; stroke-linejoin: round; }
  .nd { fill: var(--surface); stroke: var(--line); stroke-width: 1.2px; }
  .nt { height: 100%; display: grid; place-items: center; padding: 0 8px; box-sizing: border-box; text-align: center; font: 13px/1.3 var(--font-ui); color: var(--ink); overflow-wrap: anywhere; }
  .el :global(.rich) { background: var(--bg); padding: 0 4px; border-radius: 4px; }
  .el { display: grid; place-items: center; height: 100%; font: 11px var(--font-ui); color: var(--muted); text-align: center; white-space: nowrap; }
</style>
