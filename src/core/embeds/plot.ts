// `plot` embed parser (docs/spec/embeds.md §5): function graphs, points, asymptotes, measured data. Pure, never throws.
import { makeIssue, type Issue } from '../issues'
import { compileExpr, constExpr, type Fn } from './expr'
import { lineAt, type EmbedParse } from './types'

export interface Curve {
  fn: Fn
  src: string
  dash: boolean
  accent: boolean
  domain?: [number, number]
}
export interface PlotPoint { x: number; y: number; label: string; proj: boolean }
export interface PlotData { pts: [number, number][]; line: boolean }
export interface PlotModel {
  /** Independent / dependent variable names (`axes t x`). */
  indep: string
  dep: string
  /** Axis captions. */
  xlab: string
  ylab: string
  x?: [number, number]
  y?: [number, number]
  curves: Curve[]
  points: PlotPoint[]
  asymX: number[]
  asymY: number[]
  data: PlotData[]
  grid: boolean
  caption: string
}

const KEYWORDS = new Set(['point', 'asym', 'data', 'axes', 'grid', 'caption'])

const range = (s: string): [number, number] | null => {
  const m = /^(.+?)\s*(?:\.\.+|…|→|;)\s*(.+)$/.exec(s.trim())
  const a = m && constExpr(m[1])
  const b = m && constExpr(m[2])
  return a != null && b != null && a < b ? [a, b] : null
}

/** Splits `(a, b)` contents: `;` wins, else the only comma, else the `, ` separator (so `1,5, 2,5` works). */
function splitPair(s: string): [string, string] | null {
  if (s.includes(';')) {
    const p = s.split(';')
    return p.length === 2 ? [p[0], p[1]] : null
  }
  const commas = s.split(',')
  if (commas.length === 2) return [commas[0], commas[1]]
  const p = s.split(/,\s+/)
  return p.length === 2 ? [p[0], p[1]] : null
}

const pairOf = (s: string): [number, number] | null => {
  const p = splitPair(s)
  const a = p && constExpr(p[0])
  const b = p && constExpr(p[1])
  return a != null && b != null ? [a, b] : null
}

export const parse: EmbedParse<PlotModel> = (lines, attrs, line0) => {
  const issues: Issue[] = []
  const m: PlotModel = {
    indep: 'x', dep: 'y', xlab: 'x', ylab: 'y', curves: [], points: [], asymX: [], asymY: [], data: [], grid: !!attrs.grid, caption: '',
  }
  const mark = (name: 'x' | 'y', v: string | true) => {
    const r = typeof v === 'string' ? range(v) : null
    if (r) m[name] = r
  }
  mark('x', attrs.x)
  mark('y', attrs.y)
  let cur = 0
  const bad = (detail: string) => {
    if (issues.length < 30) issues.push(makeIssue('W_EMBED_BODY', lineAt(line0, cur), detail))
  }
  const curveLines: { text: string; at: number }[] = []

  for (cur = 0; cur < lines.length; cur++) {
    const raw = lines[cur].trim()
    if (!raw) continue
    const kw = /^([A-Za-z]+)\b\s*(.*)$/.exec(raw)
    const key = kw?.[1].toLowerCase() ?? ''
    const rest = kw?.[2] ?? ''
    if (KEYWORDS.has(key) && !/^=/.test(rest)) {
      if (key === 'grid') m.grid = true
      else if (key === 'caption') m.caption = rest.trim()
      else if (key === 'axes') {
        const names = [...rest.matchAll(/"([^"]*)"|“([^”]*)”|(\S+)/g)].map((t) => t[1] ?? t[2] ?? t[3])
        if (names.length === 2) {
          m.xlab = names[0]
          m.ylab = names[1]
          m.indep = names[0].trim().split(/[\s(]/)[0] || 'x'
          m.dep = names[1].trim().split(/[\s(]/)[0] || 'y'
        } else bad('Dòng axes cần hai tên trục, ví dụ: axes t x.')
      } else if (key === 'point') {
        const p = /^\(\s*(.+?)\s*\)\s*(?:["“]([^"”]*)["”])?\s*(proj)?\s*$/i.exec(rest)
        const xy = p && pairOf(p[1])
        if (xy) m.points.push({ x: xy[0], y: xy[1], label: p![2] ?? '', proj: !!p![3] })
        else bad('Điểm cần dạng: point (a, b) "nhãn" proj.')
      } else if (key === 'asym') {
        const a = /^([xy])\s*=\s*(.+)$/i.exec(rest)
        const v = a && constExpr(a[2])
        if (v != null) (a![1].toLowerCase() === 'x' ? m.asymX : m.asymY).push(v)
        else bad('Tiệm cận cần dạng: asym x = 2 hoặc asym y = 1.')
      } else if (key === 'data') {
        const pts = [...rest.matchAll(/\(([^()]*)\)/g)].map((t) => pairOf(t[1]))
        if (pts.length && pts.every(Boolean)) m.data.push({ pts: pts as [number, number][], line: /\bline\s*$/i.test(rest) })
        else bad('Dữ liệu cần dạng: data (0, 0) (1, 2) (2, 4) line.')
      }
      continue
    }
    const rg = /^([^\s:=]+)\s*:\s*(.+)$/.exec(raw)
    if (rg && !raw.includes('=')) {
      const r = range(rg[2])
      const n = rg[1]
      if (r) {
        if (n === m.indep || (n === 'x' && m.indep === 'x')) m.x = r
        else if (n === m.dep || n === 'y') m.y = r
        else if (n === 'x') m.x = r
        else bad(`Khoảng "${n}" không khớp tên trục.`)
      } else bad('Khoảng cần dạng: x: -3 .. 3.')
      continue
    }
    if (/^[^=]+=/.test(raw)) curveLines.push({ text: raw, at: cur })
    else bad(`Không hiểu dòng này: "${raw.slice(0, 40)}".`)
  }

  // Curves are compiled last so `axes t x` can appear after the formulas.
  for (const { text, at } of curveLines) {
    cur = at
    let body = text.replace(/^[^=]+=\s*/, '')
    const lhs = text.slice(0, text.indexOf('=')).trim()
    let dash = false
    let accent = false
    let domain: [number, number] | undefined
    // Flags and the `[a, b]` domain may come in either order at the end of the line.
    for (let more = true; more; ) {
      more = false
      const f = /\s+(dash|accent)\s*$/i.exec(body)
      if (f) {
        if (f[1].toLowerCase() === 'dash') dash = true
        else accent = true
        body = body.slice(0, f.index)
        more = true
      }
      const d = !domain && /\[\s*([^\]]+?)\s*\]\s*$/.exec(body)
      const dr = d && pairOf(d[1])
      if (d && dr && dr[0] < dr[1]) {
        domain = dr
        body = body.slice(0, d.index)
        more = true
      }
    }
    // `x = 2` under default axes: a vertical line.
    if (lhs === m.indep) {
      const v = constExpr(body)
      if (v != null) { m.asymX.push(v); continue }
    }
    if (lhs !== m.dep && !/^[A-Za-z]\w*(\(\s*\w+\s*\))?$/.test(lhs)) { bad(`Vế trái "${lhs}" không hợp lệ.`); continue }
    const r = compileExpr(body, [m.indep])
    if (r.fn) m.curves.push({ fn: r.fn, src: body.trim(), dash, accent, domain })
    else bad(`${r.error} (trong "${body.trim().slice(0, 40)}").`)
  }
  return { model: m, issues }
}
