<script lang="ts">
  // `bbt` embed (docs/spec/embeds.md §6): variation / sign table. Pixel layout from the measured width.
  import type { BbtModel, Pos } from '../core/embeds/bbt'
  import Rich from '../render/Rich.svelte'
  import type { EmbedProps } from './registry'

  let { model }: EmbedProps<BbtModel> = $props()

  const LW = 54
  const PAD = 30
  const H_HEAD = 38
  const H_SIGN = 38
  const H_FN = 104
  const Y: Record<Pos, number> = { top: 20, mid: 52, bot: 84 }

  let w = $state(320)
  const n = $derived(model.n)
  const step = $derived(n > 1 ? (w - LW - 2 * PAD) / (n - 1) : 0)
  const px = (i: number) => LW + PAD + i * step
  const small = $derived(step < 74)
  const tops = $derived.by(() => {
    const out: number[] = []
    let y = H_HEAD
    for (const r of model.rows) { out.push(y); y += r.kind === 'sign' ? H_SIGN : H_FN }
    return out
  })
  const total = $derived(tops.length ? tops[tops.length - 1] + (model.rows[model.rows.length - 1].kind === 'sign' ? H_SIGN : H_FN) : H_HEAD)

  const arrows = $derived.by(() => {
    const out: { d: string; head: string }[] = []
    model.rows.forEach((r, k) => {
      if (r.kind !== 'fn') return
      for (let i = 0; i < n - 1; i++) {
        if (r.dirs[i] === 'flat' && r.vals[i].rp === r.vals[i + 1].lp) {
          const y = tops[k] + Y[r.vals[i].rp]
          out.push(seg(px(i) + off(i, true), y, px(i + 1) - off(i + 1, false), y))
          continue
        }
        out.push(seg(px(i) + off(i, true), tops[k] + Y[r.vals[i].rp], px(i + 1) - off(i + 1, false), tops[k] + Y[r.vals[i + 1].lp]))
      }
    })
    return out
  })
  const off = (i: number, right: boolean) => (model.und[i] ? (right ? 44 : 44) : 20)
  function seg(x1: number, y1: number, x2: number, y2: number) {
    const a = Math.atan2(y2 - y1, x2 - x1)
    const hx = (r: number) => (x2 - 8 * Math.cos(a + r)).toFixed(1)
    const hy = (r: number) => (y2 - 8 * Math.sin(a + r)).toFixed(1)
    return { d: `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`, head: `M${hx(0.4)} ${hy(0.4)}L${x2.toFixed(1)} ${y2.toFixed(1)}L${hx(-0.4)} ${hy(-0.4)}` }
  }
  const summary = $derived(`Bảng ${model.rows.some((r) => r.kind === 'fn') ? 'biến thiên' : 'xét dấu'} theo ${model.xname}`)
</script>

<div class="bbt" class:small bind:clientWidth={w} style="height:{total}px" role="img" aria-label={summary}>
  <span class="lab" style="top:0;height:{H_HEAD}px"><i>{model.xname}</i></span>
  {#each model.xs as t, i}<span class="c" style="left:{px(i)}px;top:{H_HEAD / 2}px"><Rich inline src={t} /></span>{/each}
  {#each model.rows as r, k}
    <div class="hr" style="top:{tops[k]}px"></div>
    <span class="lab" style="top:{tops[k]}px;height:{r.kind === 'sign' ? H_SIGN : H_FN}px"><i>{r.name}</i></span>
    {#if r.kind === 'sign'}
      {#each r.ints as s, i}{#if s}<span class="c sg" style="left:{(px(i) + px(i + 1)) / 2}px;top:{tops[k] + H_SIGN / 2}px">{s}</span>{/if}{/each}
      {#each r.pts as p, i}{#if p === '0'}<span class="c" style="left:{px(i)}px;top:{tops[k] + H_SIGN / 2}px">0</span>{/if}{/each}
    {:else}
      {#each r.vals as v, i}
        {#if v.r !== undefined}
          <span class="c e" style="left:{px(i) - 7}px;top:{tops[k] + Y[v.lp]}px"><Rich inline src={v.l} /></span>
          <span class="c s" style="left:{px(i) + 7}px;top:{tops[k] + Y[v.rp]}px"><Rich inline src={v.r} /></span>
        {:else}
          <span class="c" style="left:{px(i)}px;top:{tops[k] + Y[v.lp]}px"><Rich inline src={v.l} /></span>
        {/if}
      {/each}
    {/if}
  {/each}
  <div class="vl" style="left:{LW}px"></div>
  {#each model.und as u, i}{#if u}<div class="bar" style="left:{px(i) - 2}px;top:{H_HEAD}px;height:{total - H_HEAD}px"></div>{/if}{/each}
  <svg width={w} height={total} viewBox="0 0 {w} {total}" aria-hidden="true">
    {#each arrows as a}<path d={a.d} class="ar" /><path d={a.head} class="ar" />{/each}
  </svg>
</div>

<style>
  .bbt { position: relative; width: 100%; min-width: 0; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 2px; font-size: 1rem; color: var(--ink); overflow: hidden; }
  .bbt.small { font-size: 0.85rem; }
  .hr { position: absolute; left: 0; right: 0; border-top: 1.5px solid var(--ink); }
  .vl { position: absolute; top: 0; bottom: 0; width: 0; border-left: 1.5px solid var(--ink); }
  .bar { position: absolute; width: 4px; border-left: 1.5px solid var(--ink); border-right: 1.5px solid var(--ink); background: var(--bg); }
  .lab { position: absolute; left: 0; width: 54px; display: grid; place-items: center; font-family: var(--font-read); font-size: 0.95em; overflow-wrap: anywhere; }
  .c { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; line-height: 1; }
  .c.e { transform: translate(-100%, -50%); }
  .c.s { transform: translate(0, -50%); }
  .sg { font-size: 1.15em; }
  svg { position: absolute; inset: 0; pointer-events: none; }
  .ar { fill: none; stroke: var(--ink); stroke-width: 1.4px; stroke-linecap: round; stroke-linejoin: round; }
</style>
