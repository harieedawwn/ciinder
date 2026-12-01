// Bridge between embeds and the block parser: embed spans in a block body become one placeholder line before
// role parsing (so `- ` inside a mind map is never an option), then are put back in canonical `:::` form.
import type { Line } from '../block'
import { makeIssue, type Issue } from '../issues'
import { canonicalEmbed, parseEmbed, scanEmbeds } from './index'
import { hasRootLine } from './mindmap'

const PH = /(\d+)/g

export function protectEmbeds(body: Line[], issues: Issue[], sectionTitle?: string): { lines: Line[]; embeds: string[] } {
  const spans = scanEmbeds(body.map((l) => l.text))
  if (!spans.length) return { lines: body, embeds: [] }
  const embeds: string[] = []
  const lines: Line[] = []
  let at = 0
  for (const sp of spans) {
    lines.push(...body.slice(at, sp.start))
    const opener = body[sp.start].n
    const first = body[sp.start + 1]?.n ?? opener + 1
    if (sp.fence) issues.push(makeIssue('W_EMBED_FENCE', opener))
    if (!sp.closed) issues.push(makeIssue('W_EMBED_UNCLOSED', opener))
    let text: string
    if (!sp.canonical) {
      issues.push(makeIssue('W_EMBED_UNKNOWN', opener, `(${sp.name})`))
      text = canonicalEmbed(sp.name, sp.attrsRaw, sp.body, first)
    } else {
      // A mind map without a root line takes the section title as its root.
      const addRoot = sp.canonical === 'mindmap' && sectionTitle && !hasRootLine(sp.body)
      const bodyLines = addRoot ? [sectionTitle, ...sp.body] : sp.body
      const line0 = addRoot ? first - 1 : first
      issues.push(...parseEmbed(sp.canonical, bodyLines, sp.attrs, line0).issues)
      text = canonicalEmbed(sp.canonical, sp.attrsRaw, bodyLines, line0)
    }
    embeds.push(text)
    lines.push({ n: opener, text: `${sp.prefix ? sp.prefix + ' ' : ''}${embeds.length - 1}` })
    at = sp.end
  }
  lines.push(...body.slice(at))
  return { lines, embeds }
}

function restore<T>(v: T, embeds: string[]): T {
  if (typeof v === 'string') return v.replace(PH, (m, i: string) => embeds[+i] ?? m) as T
  if (Array.isArray(v)) return v.map((x) => restore(x, embeds)) as T
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, x] of Object.entries(v)) out[k] = restore(x, embeds)
    return out as T
  }
  return v
}

/** Puts canonical embed text back into every string field of a parsed item. */
export const restoreEmbeds = <T>(item: T, embeds: string[]): T => (embeds.length ? restore(item, embeds) : item)
