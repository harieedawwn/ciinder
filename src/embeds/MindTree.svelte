<script lang="ts">
  // Tree view (narrow containers): vertical outline with elbow connectors from the parent's left edge.
  import type { MindNode } from '../core/embeds/mindmap'
  import MindText from './MindText.svelte'
  import MindToggle from './MindToggle.svelte'
  import MindTree from './MindTree.svelte'
  import { grow } from './motion'
  import type { MindState } from './mindState.svelte'

  let { node, st }: { node: MindNode; st: MindState } = $props()
</script>

<ul class="kids" class:top={node.depth === 0}>
  {#each node.children as c (c.id)}
    <li class:d1={c.depth === 1}>
      <div class="row">
        <div class="txt"><MindText node={c} {st} /></div>
        {#if c.children.length}<MindToggle node={c} {st} />{/if}
      </div>
      {#if c.children.length && !st.collapsed.has(c.id)}
        <div class="sub" transition:grow><MindTree node={c} {st} /></div>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .kids { --conn: color-mix(in oklab, var(--muted) 40%, transparent); --gap: 4px; --mid: 15px; list-style: none; margin: 0; padding: var(--gap) 0 0 18px; display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--gap); }
  .kids.top { --gap: 8px; padding-left: 16px; }
  li { position: relative; min-width: 0; }
  li.d1 { --mid: 19px; }
  /* Elbow from the parent's vertical line to this row; the line continues down for later siblings. */
  li::before {
    content: ''; position: absolute; left: -12px; top: calc(-1 * var(--gap)); width: 9px; height: calc(var(--gap) + var(--mid));
    border-left: 1.5px solid var(--conn); border-bottom: 1.5px solid var(--conn); border-bottom-left-radius: 6px;
  }
  li:not(:last-child)::after { content: ''; position: absolute; left: -12px; top: var(--mid); bottom: calc(-1 * var(--gap)); border-left: 1.5px solid var(--conn); }
  .row { display: flex; align-items: flex-start; gap: 8px; min-width: 0; padding: 4px 0; line-height: 1.45; }
  .row :global(.tg) { margin-top: -1px; }
  .txt { flex: 1; min-width: 0; }
  li.d1 > .row { padding: 7px 8px 7px 10px; border: 1px solid var(--line); border-left: 3px solid var(--accent); border-radius: 8px; background: var(--surface); } /* slop-ok: depth-1 bar per embeds.md §3 */
  li.d1 > .row :global(.tg) { margin-top: 0; }
  li:not(.d1) > .row { font-size: 0.95em; }
</style>
