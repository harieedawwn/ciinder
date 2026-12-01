// Embed name → lazy renderer (docs/spec/embeds.md §2). Each renderer is its own chunk, never in the initial bundle.
// Adding an embed = core parser + component + one line here and one in src/core/embeds/index.ts.
import type { Component } from 'svelte'
import type { EmbedSpan } from '../core/embeds/index'
import type { Issue } from '../core/issues'

export interface EmbedProps<M = unknown> {
  model: M
  issues: Issue[]
  span: EmbedSpan
}

// Props are contravariant in `model`; each component types its own model.
type Loader = () => Promise<{ default: Component<EmbedProps<any>> }>

export const EMBED_UI: Record<string, Loader> = {
  mindmap: () => import('./Mindmap.svelte'),
  geo: () => import('./Geo.svelte'),
  plot: () => import('./Plot.svelte'),
  bbt: () => import('./Bbt.svelte'),
  chart: () => import('./Chart.svelte'),
  timeline: () => import('./Timeline.svelte'),
  flow: () => import('./Flow.svelte'),
}
