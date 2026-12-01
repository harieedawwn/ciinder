// Embed registry + scanner (docs/spec/embeds.md §1–§2). Adding an embed = parser file + one line in EMBEDS.
import { makeIssue } from '../issues'
import * as bbt from './bbt'
import * as chart from './chart'
import * as flow from './flow'
import * as geo from './geo'
import * as mindmap from './mindmap'
import * as plot from './plot'
import * as timeline from './timeline'
import type { EmbedAttrs, EmbedDef, EmbedResult } from './types'

export type { EmbedAttrs, EmbedResult } from './types'

export const EMBEDS: readonly EmbedDef[] = [
  { name: 'mindmap', aliases: ['so-do-tu-duy', 'sodo', 'mm', 'map'], parse: mindmap.parse },
  { name: 'geo', aliases: ['hinh', 'hinh-hoc', 'figure', 'fig'], parse: geo.parse },
  { name: 'plot', aliases: ['do-thi', 'graph', 'ham-so'], parse: plot.parse },
  { name: 'bbt', aliases: ['bang-bien-thien', 'variation', 'bxd', 'bang-xet-dau', 'sign'], parse: bbt.parse },
  { name: 'chart', aliases: ['bieu-do'], parse: chart.parse },
  { name: 'timeline', aliases: ['moc', 'dong-thoi-gian', 'nien-bieu'], parse: timeline.parse },
  { name: 'flow', aliases: ['quy-trinh', 'chuoi', 'so-do-khoi'], parse: flow.parse },
]

const BY_NAME = new Map<string, EmbedDef>()
for (const d of EMBEDS) for (const n of [d.name, ...d.aliases]) BY_NAME.set(n, d)

/** Canonical embed name for a name or alias (case-insensitive), else null. */
export const resolveEmbed = (name: string): string | null => BY_NAME.get(name.toLowerCase())?.name ?? null

/** Runs an embed parser; a parser bug becomes a warning instead of an exception. */
export function parseEmbed(name: string, lines: string[], attrs: EmbedAttrs, line0: number): EmbedResult {
  const def = BY_NAME.get(name.toLowerCase())
  if (!def) return { model: { raw: lines.join('\n') }, issues: [] }
  try {
    return def.parse(lines, attrs, line0)
  } catch {
    return { model: { raw: lines.join('\n') }, issues: [makeIssue('W_EMBED_BODY', line0)] }
  }
}

const OPEN = /^ {0,3}(?:(\?\?|!!)[ \t]+)?:::[ \t]*([A-Za-z][\w-]*)(?:[ \t]+(.*))?$/
const CLOSE = /^ {0,3}:::[ \t]*$/
const FENCE_OPEN = /^ {0,3}(?:(\?\?|!!)[ \t]+)?(`{3,}|~{3,})[ \t]*([A-Za-z][\w-]*)(?:[ \t]+(.*))?$/

export interface EmbedSpan {
  /** Index of the opener line. */
  start: number
  /** Index just after the span (after the closer when closed). */
  end: number
  body: string[]
  /** Name as written. */
  name: string
  /** Canonical name, null when unknown. */
  canonical: string | null
  attrsRaw: string
  attrs: EmbedAttrs
  /** Absolute line of body[0] from a `@N` attr (set by the document parser), else 0. */
  line0: number
  /** `??` / `!!` written before the opener (explanation / hint), else ''. */
  prefix: string
  fence: boolean
  closed: boolean
}

export function parseAttrs(raw: string): { attrs: EmbedAttrs; line0: number; rest: string } {
  const attrs: EmbedAttrs = {}
  let line0 = 0
  const rest: string[] = []
  for (const m of raw.matchAll(/([^\s=]+)(?:=("[^"]*"|'[^']*'|\S*))?/g)) {
    const [tok, k, v] = m
    if (/^@\d+$/.test(tok)) {
      line0 = +tok.slice(1)
      continue
    }
    rest.push(tok)
    attrs[k.toLowerCase()] = v === undefined ? true : v.replace(/^(["'])(.*)\1$/, '$2')
  }
  return { attrs, line0, rest: rest.join(' ') }
}

/** Opener on line `text` (`::: name` or a fence with a known embed name), else null. */
export function openerAt(text: string): { prefix: string; name: string; attrs: string; fence: string } | null {
  let m = OPEN.exec(text)
  if (m) return { prefix: m[1] ?? '', name: m[2], attrs: m[3] ?? '', fence: '' }
  m = FENCE_OPEN.exec(text)
  if (m && resolveEmbed(m[3])) return { prefix: m[1] ?? '', name: m[3], attrs: m[4] ?? '', fence: m[2] }
  return null
}

const closes = (text: string, fence: string): boolean =>
  fence ? text.trim().startsWith(fence[0].repeat(fence.length)) && /^([`~])\1*$/.test(text.trim()) : CLOSE.test(text)

/** Index of the closer of the embed opened at `i`, or -1 (stops at a line for which `stop` is true). */
export function closerIndex(lines: string[], i: number, stop: (s: string) => boolean = () => false): number {
  const op = openerAt(lines[i])
  if (!op) return -1
  for (let j = i + 1; j < lines.length; j++) {
    if (closes(lines[j], op.fence)) return j
    if (stop(lines[j])) return -1
  }
  return -1
}

/**
 * All embeds in `lines`. An unclosed embed ends before the first line for which `stop` is true, else at the end.
 * Lines inside an embed are never scanned for other embeds.
 */
export function scanEmbeds(lines: string[], stop: (s: string) => boolean = () => false): EmbedSpan[] {
  const out: EmbedSpan[] = []
  for (let i = 0; i < lines.length; i++) {
    const op = openerAt(lines[i])
    if (!op) continue
    const close = closerIndex(lines, i, stop)
    let end = close
    if (close < 0) {
      end = i + 1
      while (end < lines.length && !stop(lines[end])) end++
    }
    const { attrs, line0, rest } = parseAttrs(op.attrs)
    out.push({
      start: i,
      end: close < 0 ? end : close + 1,
      body: lines.slice(i + 1, end),
      name: op.name,
      canonical: resolveEmbed(op.name),
      attrsRaw: rest,
      attrs,
      line0,
      prefix: op.prefix,
      fence: !!op.fence,
      closed: close >= 0,
    })
    i = (close < 0 ? end : close + 1) - 1
  }
  return out
}

/** Stop rule for rendered content and whole documents: the next `--- kind` header or `## ` section. */
export const DOC_STOP = (s: string): boolean => /^---[ \t]*[A-Za-z]/.test(s) || /^##[ \t]/.test(s)

/** Embeds in a content string (the renderer's view; model strings are already canonical). */
export const findEmbeds = (text: string): EmbedSpan[] => scanEmbeds(text.split('\n'), DOC_STOP)

/** Canonical `:::` form stored in item fields; `@N` keeps the absolute line of the first body line. */
export function canonicalEmbed(name: string, attrs: string, body: string[], line0: number): string {
  const head = [':::', name, line0 > 0 ? `@${line0}` : '', attrs].filter(Boolean).join(' ')
  return [head, ...body, ':::'].join('\n')
}
