// `bbt` embed parser (docs/spec/embeds.md §6): variation tables and sign tables. Pure, never throws.
import { makeIssue, type Issue } from '../issues'
import { lineAt, type EmbedParse } from './types'

export type Dir = 'up' | 'down' | 'flat'
/** Where a value sits in the function row: top, middle or bottom. */
export type Pos = 'top' | 'mid' | 'bot'

export interface FnVal {
  /** Value (TeX in `$…$`); for an undefined point the left limit. */
  l: string
  /** Right limit at an undefined point. */
  r?: string
  lp: Pos
  rp: Pos
}
export type BbtRow =
  | { kind: 'sign'; name: string; /** n−1 interval signs: '+', '−' or ''. */ ints: string[]; /** n point cells: '0', '||' or ''. */ pts: string[] }
  | { kind: 'fn'; name: string; vals: FnVal[]; /** n−1 arrow directions. */ dirs: Dir[] }
export interface BbtModel {
  n: number
  xname: string
  xs: string[]
  /** Points where the function is undefined (double bar). */
  und: boolean[]
  rows: BbtRow[]
}

const BAR = ''
const SIGN_CELL = /^(?:\+|-|−|0||)$/

/** Splits one row's cells: `|` wins when present, else `, ` (so `1,5` stays), else `,`. `||` is protected. */
export function splitCells(s: string): string[] {
  const t = s.replace(/\|\|/g, BAR)
  const parts = t.includes('|') ? t.split('|') : /,\s+/.test(t) ? t.split(/,\s+/) : t.split(',')
  return parts.map((c) => c.trim())
}

const INF = /^([+\-−]?)\s*(?:inf|infty|\\infty|∞)$/i

/** Cell → TeX in `$…$` (∞ forms normalised, signs kept). */
export function cellTex(c: string): string {
  const s = c.replace(new RegExp(BAR, 'g'), '||').trim()
  if (!s) return ''
  if (s.includes('$')) return s
  const m = INF.exec(s)
  if (m) return `$${m[1] === '-' || m[1] === '−' ? '-' : '+'}\\infty$`
  return `$${s.replace(/\binf(?:ty)?\b/gi, '\\infty')}$`
}

const num = (c: string): number | null => {
  const s = c.trim().replace(/−/g, '-').replace(',', '.')
  const m = INF.exec(s)
  if (m) return m[1].startsWith('-') ? -Infinity : Infinity
  const f = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s)
  if (f) return +f[1] / +f[2]
  return /^-?\d+(?:\.\d+)?$/.test(s) ? +s : null
}

export const parse: EmbedParse<BbtModel> = (lines, _attrs, line0) => {
  const issues: Issue[] = []
  const rows: { name: string; cells: string[]; at: number }[] = []
  let cur = 0
  const bad = (detail: string, at = cur) => {
    if (issues.length < 30) issues.push(makeIssue('W_EMBED_BODY', lineAt(line0, at), detail))
  }
  for (cur = 0; cur < lines.length; cur++) {
    const raw = lines[cur].trim()
    if (!raw) continue
    const m = /^([^:]{1,24}?)\s*:\s*(.*)$/.exec(raw)
    if (!m) { bad('Mỗi dòng cần dạng "tên: ô, ô, ô".'); continue }
    rows.push({ name: m[1], cells: splitCells(m[2]), at: cur })
  }
  const empty: BbtModel = { n: 0, xname: 'x', xs: [], und: [], rows: [] }
  if (!rows.length) return { model: empty, issues }
  const head = rows[0]
  const n = head.cells.length
  if (n < 2) { bad('Dòng đầu (biến x) cần ít nhất 2 giá trị.', head.at); return { model: empty, issues } }
  const model: BbtModel = { n, xname: head.name, xs: head.cells.map(cellTex), und: new Array(n).fill(false), rows: [] }

  const body = rows.slice(1)
  const isSign = (r: { cells: string[] }) => r.cells.every((c) => SIGN_CELL.test(c))
  const lastFn = body.map(isSign).lastIndexOf(false)
  type Sign = { name: string; ints: string[]; pts: string[] }
  const signs = new Map<number, Sign>()
  body.forEach((r, k) => {
    if (k === lastFn || !isSign(r)) return
    let c = r.cells
    if (c.length === 2 * n - 1) c = c.slice(1, -1)
    else if (c.length !== 2 * n - 3) {
      bad(`Dòng "${r.name}" cần ${2 * n - 3} hoặc ${2 * n - 1} ô (đang có ${c.length}).`, r.at)
      c = [...c, ...new Array(Math.max(0, 2 * n - 3 - c.length)).fill('')].slice(0, 2 * n - 3)
    }
    const ints: string[] = []
    const pts: string[] = ['']
    for (let i = 0; i < n - 1; i++) {
      ints.push(c[2 * i].replace('-', '−'))
      pts.push(i < n - 2 ? (c[2 * i + 1] === BAR ? '||' : c[2 * i + 1]) : '')
    }
    signs.set(k, { name: r.name, ints, pts })
    pts.forEach((p, i) => { if (p === '||') model.und[i] = true })
  })
  // Function-row cells that carry two limits also mark an undefined point.
  const fnRow = lastFn >= 0 ? body[lastFn] : null
  if (fnRow) {
    if (fnRow.cells.length !== n) bad(`Dòng "${fnRow.name}" cần ${n} giá trị (đang có ${fnRow.cells.length}).`, fnRow.at)
    fnRow.cells.forEach((c, i) => { if (i < n && c.includes(BAR)) model.und[i] = true })
  }

  const prevSign = (k: number): Sign | undefined => {
    for (let j = k - 1; j >= 0; j--) if (signs.has(j)) return signs.get(j)
  }
  body.forEach((r, k) => {
    const s = signs.get(k)
    if (s) return void model.rows.push({ kind: 'sign', ...s })
    if (k !== lastFn) { bad(`Dòng "${r.name}" không phải dòng dấu hợp lệ.`, r.at); return }
    const cells = Array.from({ length: n }, (_, i) => r.cells[i] ?? '')
    const ps = prevSign(k)
    const limits = cells.map((c) => c.split(BAR).map((x) => x.trim()))
    const dirs: Dir[] = []
    for (let i = 0; i < n - 1; i++) {
      const sg = ps?.ints[i]
      if (sg === '+') dirs.push('up')
      else if (sg === '−') dirs.push('down')
      else {
        const a = num(limits[i][limits[i].length - 1])
        const b = num(limits[i + 1][0])
        dirs.push(a == null || b == null || a === b ? 'flat' : b > a ? 'up' : 'down')
      }
    }
    const vals: FnVal[] = limits.map((lim, i) => {
      const L: Dir = i > 0 ? dirs[i - 1] : 'flat'
      const R: Dir = i < n - 1 ? dirs[i] : 'flat'
      const two = model.und[i]
      // An undefined point keeps its two limits apart; each follows its own side.
      const posL = (): Pos => (L === 'up' ? 'top' : L === 'down' ? 'bot' : i === 0 ? (R === 'down' ? 'top' : R === 'up' ? 'bot' : 'mid') : 'mid')
      const posR = (): Pos => (R === 'up' ? 'bot' : R === 'down' ? 'top' : 'mid')
      if (two) return { l: cellTex(lim[0]), r: cellTex(lim[1] ?? lim[0]), lp: posL(), rp: posR() }
      let p: Pos
      if (i === 0) p = R === 'up' ? 'bot' : R === 'down' ? 'top' : 'mid'
      else if (i === n - 1) p = L === 'up' ? 'top' : L === 'down' ? 'bot' : 'mid'
      else if (L === R && L !== 'flat') p = 'mid'
      else p = L === 'up' || R === 'down' ? 'top' : L === 'down' || R === 'up' ? 'bot' : 'mid'
      return { l: cellTex(lim[0]), lp: p, rp: p }
    })
    model.rows.push({ kind: 'fn', name: r.name, vals, dirs })
  })
  return { model, issues }
}
