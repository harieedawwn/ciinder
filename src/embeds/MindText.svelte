<script lang="ts">
  // One node's text: `Label: detail` with a semibold label; in Che chữ mode a highlighter bar hides it until tapped.
  import type { MindNode } from '../core/embeds/mindmap'
  import { play } from '../lib/sound'
  import Rich from '../render/Rich.svelte'
  import type { MindState } from './mindState.svelte'

  let { node, st }: { node: MindNode; st: MindState } = $props()

  const maskable = $derived(st.mask && st.maskable.includes(node.id))
  const hidden = $derived(maskable && !st.revealed.has(node.id))
  let pressTimer = 0
  let skipClick = false

  function reveal() {
    if (skipClick) return void (skipClick = false)
    if (!hidden) return
    st.revealed.add(node.id)
    play('select')
  }

  function hide(e?: Event) {
    e?.preventDefault()
    if (st.revealed.delete(node.id)) play('collapse')
  }

  function down(e: PointerEvent) {
    if (e.pointerType === 'mouse' || hidden) return
    pressTimer = window.setTimeout(() => {
      skipClick = true
      hide()
    }, 500)
  }
  const cancel = () => clearTimeout(pressTimer)
</script>

{#snippet text()}
  {#if node.label}<strong class="lab">{node.label}:</strong> <Rich inline src={node.detail ?? ''} />{:else}<Rich inline src={node.text} />{/if}
{/snippet}

{#if maskable}
  <button
    type="button"
    class="mt masked"
    class:hidden
    aria-label={hidden ? 'Mở chữ' : undefined}
    onclick={reveal}
    oncontextmenu={hide}
    onpointerdown={down}
    onpointerup={cancel}
    onpointercancel={cancel}
    onpointerleave={cancel}
  ><span class="txt" aria-hidden={hidden}>{@render text()}</span></button>
{:else}
  <span class="mt">{@render text()}</span>
{/if}

<style>
  .mt { display: inline; min-width: 0; overflow-wrap: anywhere; font: inherit; color: inherit; text-align: inherit; }
  .lab { font-weight: 600; }
  .masked { position: relative; display: inline-block; max-width: 100%; padding: 0; border: 0; background: none; cursor: pointer; -webkit-touch-callout: none; user-select: none; }
  .masked::after {
    content: ''; position: absolute; inset: 1px -2px; border-radius: 4px; background: var(--mark);
    transform-origin: right center; transform: scaleX(0); transition: transform var(--t-std) var(--ease-out);
  }
  .masked.hidden::after { transform: scaleX(1); transition: none; }
  .masked .txt { transition: opacity var(--t-std) var(--ease-out); }
  .masked.hidden .txt { opacity: 0; visibility: hidden; transition: none; }
  .masked:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 4px; }
</style>
