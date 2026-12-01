// `mindmap` embed parser (docs/spec/embeds.md §3): optional root line + lenient outline. Pure, never throws.
import { makeIssue, type Issue } from '../issues'
import { lineAt, type EmbedParse } from './types'

export interface MindNode {
  /** Path id, stable for a given outline: "0", "0.1", "0.1.3". */
  id: string
  /** Full markdown text of the node. */
  text: string
  /** `Label: detail` split (label ≤ 7 words, no math). */
  label?: string
  detail?: string
  depth: number
  /** Absolute source line, 0 when unknown. */
  line: number
  children: MindNode[]
}

export interface MindmapModel {
  root: MindNode
  /** Number of nodes including the root. */
  count: number
}

export const DEFAULT_ROOT = 'Sơ đồ'

const ITEM = /^(\s*)(?:[-*+•]|\d{1,3}[.)])\s+(.*)$/
const HEADING = /^\s{0,3}(#{1,3})\s+(.+?)\s*#*$/
const MAX_LABEL_WORDS = 7

const expand = (s: string) => s.replace(/\t/g, '    ')
const indentOf = (s: string) => /^ */.exec(expand(s))![0].length

/** True when the body starts with a root line (first non-blank line is neither a list item nor a `##`/`###` heading). */
export function hasRootLine(lines: string[]): boolean {
  const first = lines.find((l) => l.trim())
  if (!first) return false
  const h = HEADING.exec(first)
  if (h) return h[1].length === 1 && lines.filter((l) => /^\s{0,3}#\s/.test(l)).length === 1
  return !ITEM.test(first)
}

/** Splits `Label: detail`; returns null when the part before the colon is not a short plain label. */
export function splitLabel(text: string): { label: string; detail: string } | null {
  const m = /^(.+?)\s*[:：]\s+(.+)$/s.exec(text)
  if (!m) return null
  const label = m[1].replace(/^\*\*(.+)\*\*$/, '$1').trim()
  if (!label || label.includes('$') || label.split(/\s+/).length > MAX_LABEL_WORDS) return null
  return { label, detail: m[2].trim() }
}

const makeNode = (text: string, depth: number, line: number): MindNode => ({ id: '', text: text.trim(), depth, line, children: [] })

function finalize(node: MindNode, id: string, depth: number): number {
  node.id = id
  node.depth = depth
  const sp = depth > 0 ? splitLabel(node.text) : null
  if (sp) Object.assign(node, sp)
  let n = 1
  node.children.forEach((c, i) => (n += finalize(c, `${id}.${i}`, depth + 1)))
  return n
}

export const parse: EmbedParse<MindmapModel> = (lines, _attrs, line0) => {
  const issues: Issue[] = []
  const warn = (i: number, detail: string) => {
    if (issues.length < 5) issues.push(makeIssue('W_EMBED_BODY', lineAt(line0, i), detail))
  }
  const rootLine = hasRootLine(lines) ? lines.findIndex((l) => l.trim()) : -1
  const rootText = rootLine >= 0 ? lines[rootLine].replace(HEADING, '$2').trim() : DEFAULT_ROOT
  const root = makeNode(rootText, 0, rootLine >= 0 ? lineAt(line0, rootLine) : line0 > 0 ? line0 - 1 : 0)

  // Indent stack: pop while indent ≤ top. Headings get large negative indents so list items nest under them.
  const stack: { indent: number; node: MindNode }[] = [{ indent: -Infinity, node: root }]
  let last: MindNode = root
  let items = 0
  let afterHeading = false
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    if (!raw.trim() || i === rootLine) continue
    let indent: number
    let text: string
    const h = HEADING.exec(raw)
    const it = h ? null : ITEM.exec(expand(raw))
    if (h) [indent, text] = [-1000 + h[1].length * 10, h[2]]
    else if (it) [indent, text] = [it[1].length, it[2]]
    else if (!items || afterHeading || indentOf(raw) > 0) {
      // Wrapped text: continuation of the previous node (or of the root before the first item).
      last.text += ' ' + raw.trim()
      continue
    } else {
      warn(i, `(dòng "${raw.trim().slice(0, 30)}" không phải một mục "- ")`)
      ;[indent, text] = [0, raw]
    }
    let popped: number | null = null
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) popped = stack.pop()!.indent
    const top = stack[stack.length - 1]
    if (popped !== null && indent > top.indent && indent < popped && indent >= 0 && top.indent >= 0)
      warn(i, '(thụt lề không đều)')
    if (!text.trim()) continue
    const node = makeNode(text, stack.length, lineAt(line0, i))
    top.node.children.push(node)
    stack.push({ indent, node })
    last = node
    afterHeading = !!h
    items++
  }
  const count = finalize(root, '0', 0)
  return { model: { root, count }, issues }
}

export interface MindCard {
  front: string
  back: string
  line: number
}

/** Auto-flashcards from `Label: detail` nodes: front = `Root › … › Label`, back = detail. */
export function cardsFromMindmap(model: MindmapModel): MindCard[] {
  const out: MindCard[] = []
  const walk = (node: MindNode, path: string[]) => {
    const name = node.label ?? node.text
    if (node.label && node.detail) out.push({ front: [...path, node.label].join(' › '), back: node.detail, line: node.line })
    node.children.forEach((c) => walk(c, [...path, name]))
  }
  walk(model.root, [])
  return out
}

/** All node ids, depth-first. */
export function nodeIds(node: MindNode, out: string[] = []): string[] {
  out.push(node.id)
  node.children.forEach((c) => nodeIds(c, out))
  return out
}
