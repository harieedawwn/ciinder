<script lang="ts">
  import Rich from '../render/Rich.svelte'
  import type { SpotItem } from '../core/types'
  import { play } from '../lib/sound'
  import Mark from '../ui/Mark.svelte'
  import { LETTERS, type KindProps } from './registry'

  let { item, answer, onanswer, locked, reveal }: KindProps<SpotItem> = $props()

  const picks = $derived(answer?.kind === 'spot' ? answer.picks : [])
  const tag = (i: number) => LETTERS[i] ?? String(i + 1)

  function toggle(i: number) {
    if (locked || i < 0 || i >= item.segments.length) return
    const on = picks.includes(i)
    let next: number[]
    if (item.multi) next = on ? picks.filter((p) => p !== i) : [...picks, i].sort((a, b) => a - b)
    else if (on) return
    else next = [i]
    play(on ? 'deselect' : 'select')
    onanswer({ kind: 'spot', picks: next })
  }

  /** Keys 1–9 choose segment n. */
  export function choose(n: number) {
    toggle(n - 1)
  }

  /** Text parts as lines, so an instruction line never runs into the sentence. */
  const pieces = (t: string) => t.split('\n').map((s, i, a) => ({ s, br: i < a.length - 1 }))
</script>

{#snippet seg(i: number)}
  {@const s = item.segments[i]}
  {@const sel = picks.includes(i)}
  {@const bad = reveal && sel && !s.wrong}
  <button
    class="seg"
    class:rowed={item.lines}
    class:sel
    class:good={reveal && s.wrong}
    class:bad
    class:shake={bad}
    role={item.multi ? 'checkbox' : 'radio'}
    aria-checked={sel}
    aria-disabled={locked}
    aria-label={`${tag(i)}. ${s.text}`}
    onclick={() => toggle(i)}
  >
    <span class="txt"><span class="strike" class:on={reveal && s.wrong}><Rich inline src={s.text} /></span></span>
    <span class="tag" aria-hidden="true">{tag(i)}</span>
  </button>
  {#if reveal && s.wrong && s.fix}<span class="fix"><span aria-hidden="true">→ </span><Mark><Rich inline src={s.fix} /></Mark></span>{/if}
{/snippet}

{#if item.multi}<p class="multi">Chọn nhiều phần</p>{/if}
<div class="spot" class:ruled={item.lines} role={item.multi ? 'group' : 'radiogroup'}>
  {#each item.parts as part, k (k)}
    {#if part.t === 'seg'}
      {#if item.lines}<div class="row">{@render seg(part.index)}</div>{:else}{@render seg(part.index)}{/if}
    {:else if item.lines}
      {#if part.text.trim()}<div class="lead"><Rich src={part.text.trim()} /></div>{/if}
    {:else}
      {#each pieces(part.text) as p, n (n)}{#if p.s}<span class="lead-in"><Rich inline src={p.s} /></span>{/if}{#if p.br}<br />{/if}{/each}
    {/if}
  {/each}
</div>

<style>
  .multi { font-size: var(--fs-sm); color: var(--muted); }
  .spot { min-width: 0; font-size: var(--fs-lg); line-height: 2.5; overflow-wrap: anywhere; }
  .spot.ruled { display: grid; grid-template-columns: minmax(0, 1fr); line-height: 1.45; margin: 0 -4px; }
  .lead { font-weight: 500; padding: 0 4px 10px; line-height: 1.5; }
  .lead-in { font-weight: 500; }
  .row { display: contents; }
  .seg {
    position: relative; display: inline; min-width: 0; padding: 0 2px 14px; margin: 0 1px;
    text-align: left; color: inherit; border-radius: 0; border-bottom: 2px solid var(--line);
    transition: background-color var(--t-std) var(--ease-out), border-color var(--t-std) var(--ease-out);
  }
  .seg.rowed {
    display: flex; align-items: flex-start; width: 100%; min-height: 48px; padding: 11px 4px 11px 40px; margin: 0;
    border-bottom: 0; border-top: 1px solid var(--line);
  }
  .seg.rowed .tag { position: absolute; left: 4px; top: 11px; bottom: auto; }
  .txt { min-width: 0; }
  .tag {
    position: absolute; left: 50%; bottom: 0; transform: translateX(-50%); font-size: var(--fs-xs); font-weight: 600;
    line-height: 1.2; color: var(--muted); font-family: inherit;
  }
  .seg.rowed .tag {
    transform: none; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 6px;
    border: 1px solid var(--muted); font-size: var(--fs-sm); line-height: 1;
  }
  .seg.sel { background: var(--accent-soft); border-color: var(--ink); }
  .seg.good { border-color: var(--good); }
  .seg.bad { border-color: var(--bad); background: transparent; color: var(--bad); }
  .seg.rowed.sel .tag { background: var(--ink); border-color: var(--ink); color: var(--surface); }
  .seg.rowed.good .tag { border-color: var(--good); color: var(--good); }
  .seg.rowed.bad .tag { background: var(--bad); border-color: var(--bad); color: var(--surface); }
  .seg[aria-disabled='true'] { cursor: default; }
  .fix { font-size: var(--fs-md); font-weight: 600; padding: 0 4px; }
  .ruled .fix { display: block; padding: 0 4px 8px 40px; line-height: 1.5; }
  @media (hover: hover) { .seg:not([aria-disabled='true']):hover { border-color: var(--ink); } }
</style>
