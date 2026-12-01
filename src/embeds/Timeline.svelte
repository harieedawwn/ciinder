<script lang="ts">
  // `timeline` embed (docs/spec/embeds.md §8): vertical list, date column + line with dots / range brackets.
  import type { TimelineModel } from '../core/embeds/timeline'
  import Rich from '../render/Rich.svelte'
  import type { EmbedProps } from './registry'

  let { model }: EmbedProps<TimelineModel> = $props()
</script>

<ol class="tl" aria-label="Dòng thời gian">
  {#each model.events as e}
    <li>
      <span class="date">{e.date}</span>
      <span class="rail" class:range={e.range} aria-hidden="true"></span>
      <span class="txt"><Rich inline src={e.text} /></span>
    </li>
  {/each}
</ol>

<style>
  .tl { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); }
  li { display: grid; grid-template-columns: minmax(64px, 28%) 18px minmax(0, 1fr); column-gap: 8px; align-items: stretch; min-width: 0; }
  .date { text-align: right; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; padding: 6px 0; overflow-wrap: anywhere; }
  .rail { position: relative; }
  .rail::before { content: ''; position: absolute; left: 8px; top: 0; bottom: 0; width: 2px; background: var(--line); }
  li:first-child .rail::before { top: 14px; }
  li:last-child .rail::before { bottom: calc(100% - 14px); }
  .rail::after { content: ''; position: absolute; left: 3px; top: 9px; width: 12px; height: 12px; box-sizing: border-box; border-radius: 50%; background: var(--accent); border: 2px solid var(--bg); }
  .rail.range::after { left: 5px; top: 8px; width: 8px; height: calc(100% - 12px); min-height: 14px; border-radius: 4px; border: 0; }
  .txt { padding: 6px 0 10px; min-width: 0; overflow-wrap: anywhere; }
</style>
