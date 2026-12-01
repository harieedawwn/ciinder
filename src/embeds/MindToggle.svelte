<script lang="ts">
  // Collapse toggle: 24px visual, 44px hit area; shows the hidden count when collapsed.
  import type { MindNode } from '../core/embeds/mindmap'
  import { play } from '../lib/sound'
  import Icon from '../ui/Icon.svelte'
  import type { MindState } from './mindState.svelte'

  let { node, st, dir = 'down' }: { node: MindNode; st: MindState; dir?: 'down' | 'back' } = $props()
  const closed = $derived(st.collapsed.has(node.id))

  function click(e: MouseEvent) {
    e.stopPropagation()
    play(st.toggle(node.id) ? 'expand' : 'collapse')
  }
</script>

<button
  type="button"
  class="tg"
  class:closed
  aria-expanded={!closed}
  aria-label={closed ? `Mở ${st.hiddenCount(node)} mục` : 'Thu gọn'}
  onclick={click}
>
  {#if closed}<span class="n">{st.hiddenCount(node)}</span>{:else}<Icon name={dir === 'down' ? 'up' : 'back'} size={14} />{/if}
</button>

<style>
  .tg {
    position: relative; flex: none; display: inline-grid; place-items: center; width: 24px; height: 24px; padding: 0;
    border: 1px solid var(--line); border-radius: 50%; background: var(--raised); color: var(--muted);
    font-size: 0.75rem; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 1;
  }
  .tg::before { content: ''; position: absolute; inset: -10px; }
  .tg.closed { background: var(--accent-soft); border-color: transparent; color: var(--ink); min-width: 24px; width: auto; padding: 0 6px; border-radius: 12px; }
  .tg:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  @media (hover: hover) { .tg:hover { color: var(--ink); border-color: var(--muted); } }
</style>
