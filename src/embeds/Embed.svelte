<script lang="ts">
  // Host mounted by Rich into each `.embed` placeholder: parses the body, lazy-loads the renderer, notes body errors.
  import type { Component } from 'svelte'
  import { parseEmbed, type EmbedSpan } from '../core/embeds/index'
  import Code from './Code.svelte'
  import { EMBED_UI, type EmbedProps } from './registry'

  let { span }: { span: EmbedSpan } = $props()

  const result = $derived(span.canonical ? parseEmbed(span.canonical, span.body, span.attrs, span.line0) : null)
  const errLine = $derived(result?.issues.find((i) => i.line > 0)?.line ?? 0)
  let Comp = $state<Component<EmbedProps<any>> | null>(null)
  let failed = $state(false)

  $effect(() => {
    const load = span.canonical ? EMBED_UI[span.canonical] : undefined
    if (!load) return
    let live = true
    load().then(
      (m) => live && (Comp = m.default),
      () => live && (failed = true),
    )
    return () => (live = false)
  })
</script>

<div class="embed-host">
  {#if !span.canonical || failed}
    <Code body={span.body} />
  {:else if Comp && result}
    <Comp model={result.model} issues={result.issues} {span} />
  {:else}
    <div class="embed-wait" aria-busy="true"></div>
  {/if}
  {#if result?.issues.length}
    <p class="embed-err">{errLine ? `Hình có lỗi ở dòng ${errLine}` : 'Hình có lỗi'}</p>
  {/if}
</div>

<style>
  .embed-host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; min-width: 0; margin: 4px 0; }
  .embed-wait { min-height: 48px; }
  .embed-err { margin: 0; font-size: var(--fs-xs, 0.8125rem); color: var(--muted); }
</style>
