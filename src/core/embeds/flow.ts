// `flow` embed parser (docs/spec/embeds.md §9): chains `A -[label]-> B -> C`. Pure, never throws.
import { makeIssue, type Issue } from '../issues'
import { lineAt, type EmbedParse } from './types'

export interface FlowNode { id: number; text: string }
export interface FlowEdge { from: number; to: number; label: string }
export interface FlowModel { nodes: FlowNode[]; edges: FlowEdge[] }

const ARROW = /\s*(?:-\[([^\]]*)\]->|-+>|=+>|→)\s*/
// `$…$` and `\ce{…}` may contain arrows of their own; they are masked while splitting.
const MASK = /\$[^$]*\$|\\ce\{(?:[^{}]|\{[^{}]*\})*\}/g

export function splitChain(line: string): { parts: string[]; labels: string[] } {
  const hold: string[] = []
  const masked = line.replace(MASK, (m) => `${hold.push(m) - 1}`)
  const back = (s: string) => s.replace(/(\d+)/g, (_, i: string) => hold[+i])
  const parts: string[] = []
  const labels: string[] = []
  const re = new RegExp(ARROW.source, 'g')
  let at = 0
  for (let m = re.exec(masked); m; m = re.exec(masked)) {
    parts.push(back(masked.slice(at, m.index)).trim())
    labels.push(back(m[1] ?? '').trim())
    at = m.index + m[0].length
  }
  parts.push(back(masked.slice(at)).trim())
  return { parts, labels }
}

export const parse: EmbedParse<FlowModel> = (lines, _attrs, line0) => {
  const issues: Issue[] = []
  const nodes: FlowNode[] = []
  const edges: FlowEdge[] = []
  const ids = new Map<string, number>()
  const node = (t: string): number => {
    let id = ids.get(t)
    if (id === undefined) {
      id = nodes.length
      ids.set(t, id)
      nodes.push({ id, text: t })
    }
    return id
  }
  lines.forEach((raw, i) => {
    const s = raw.trim().replace(/^[-*]\s+/, '')
    if (!s) return
    const { parts, labels } = splitChain(s)
    if (parts.length < 2 || parts.some((p) => !p)) {
      issues.push(makeIssue('W_EMBED_BODY', lineAt(line0, i), 'Mỗi dòng cần dạng "A -> B -> C" hoặc "A -[nhãn]-> B".'))
      if (parts.length === 1 && parts[0]) node(parts[0])
      return
    }
    for (let k = 0; k < parts.length - 1; k++) {
      const from = node(parts[k])
      const to = node(parts[k + 1])
      if (!edges.some((e) => e.from === from && e.to === to && e.label === labels[k])) edges.push({ from, to, label: labels[k] })
    }
  })
  return { model: { nodes, edges }, issues }
}
