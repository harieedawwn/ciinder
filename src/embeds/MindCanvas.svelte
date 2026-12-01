<script lang="ts">
  // Map view: horizontal tidy tree (layoutTree), cubic connectors, native scrolling both ways, zoom via transform.
  import { connector, layoutTree, type Size } from '../core/embeds/mindmapLayout'
  import MindText from './MindText.svelte'
  import MindToggle from './MindToggle.svelte'
  import { grow } from './motion'
  import type { MindState } from './mindState.svelte'

  let { st, zoom = 1, full = false }: { st: MindState; zoom?: number; full?: boolean } = $props()

  const PAD = 16
  let sizes = $state.raw(new Map<string, Size>())
  let measured = $state(false)
  const layout = $derived(layoutTree(st.visible(), sizes))
  const w = $derived(layout.width + PAD * 2)
  const h = $derived(layout.height + PAD * 2)

  // One ResizeObserver for all nodes; updates are batched into one new Map per frame.
  let pending = new Map<string, Size>()
  let raf = 0
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const id = (e.target as HTMLElement).dataset.id!
      const box = e.borderBoxSize?.[0]
      const s = box ? { w: box.inlineSize, h: box.blockSize } : { w: e.contentRect.width, h: e.contentRect.height }
      const old = sizes.get(id)
      if (!old || Math.abs(old.w - s.w) > 0.5 || Math.abs(old.h - s.h) > 0.5) pending.set(id, s)
    }
    if (pending.size && !raf)
      raf = requestAnimationFrame(() => {
        raf = 0
        const next = new Map(sizes)
        for (const [k, v] of pending) next.set(k, v)
        pending = new Map()
        sizes = next
        measured = true
      })
    else if (!pending.size) measured = true
  })

  function measure(el: HTMLElement) {
    ro.observe(el)
    return { destroy: () => ro.unobserve(el) }
  }

  // Bring the root into view once measured and after Mở hết / Thu gọn (big maps are taller than the viewport);
  // keeps doing so for a moment while new nodes are measured and the layout settles.
  let scroller = $state<HTMLDivElement>()
  let since = performance.now()
  $effect(() => {
    const r = layout.nodes[0]
    if (st.recentre > since) since = st.recentre
    if (!measured || !scroller || performance.now() - since > 500) return
    scroller.scrollTop = Math.max(0, (r.y + PAD + r.h / 2) * zoom - scroller.clientHeight / 2)
  })

  $effect(() => () => {
    ro.disconnect()
    cancelAnimationFrame(raf)
  })
</script>

<div class="scroll" class:full bind:this={scroller}>
  <div class="sizer" style:width="{w * zoom}px" style:height="{h * zoom}px">
    <div class="canvas" class:ready={measured} style:width="{w}px" style:height="{h}px" style:transform="scale({zoom})">
      <svg class="edges" width={w} height={h} viewBox="0 0 {w} {h}" aria-hidden="true">
        <g transform="translate({PAD} {PAD})">
          {#each layout.edges as e (e.to)}<path d={connector(e)} />{/each}
        </g>
      </svg>
      {#each layout.nodes as p (p.id)}
        {@const n = st.byId.get(p.id)!}
        <div
          class="node d{Math.min(n.depth, 2)}"
          data-id={p.id}
          style:transform="translate({p.x + PAD}px, {p.y + PAD}px)"
          use:measure
          in:grow={{ axis: 'x' }}
        >
          <MindText node={n} {st} />
          {#if n.children.length}<span class="tgw"><MindToggle node={n} {st} dir="back" /></span>{/if}
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .scroll { overflow: auto; max-height: min(70vh, 720px); overscroll-behavior: contain; touch-action: pan-x pan-y pinch-zoom; -webkit-overflow-scrolling: touch; }
  .scroll.full { max-height: none; height: 100%; }
  .sizer { position: relative; }
  .canvas { position: absolute; left: 0; top: 0; transform-origin: 0 0; opacity: 0; }
  .canvas.ready { opacity: 1; }
  .edges { position: absolute; left: 0; top: 0; overflow: visible; }
  .edges path { fill: none; stroke: color-mix(in oklab, var(--muted) 45%, transparent); stroke-width: 1.5px; vector-effect: non-scaling-stroke; }
  .node {
    position: absolute; left: 0; top: 0; width: max-content; max-width: 300px; padding: 6px 10px; border-radius: 8px;
    border: 1px solid var(--line); background: var(--surface); line-height: 1.4; font-size: 0.9375rem; overflow-wrap: anywhere;
  }
  .node.d0 { background: var(--ink); color: var(--bg); border-color: var(--ink); font-weight: 600; padding: 8px 12px; }
  .node.d1 { border-left: 3px solid var(--accent); font-weight: 500; } /* slop-ok: depth-1 bar per embeds.md §3 */
  .tgw { position: absolute; right: -12px; top: 50%; transform: translateY(-50%); line-height: 0; }
</style>
