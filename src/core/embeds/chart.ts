// `chart` embed parser (docs/spec/embeds.md §7): bar, stacked, percent, hbar, line, area, pie, combo. Pure, never throws.
import { makeIssue, type Issue } from '../issues'
import { lineAt, type EmbedParse } from './types'

export type ChartType = 'bar' | 'stacked' | 'percent' | 'hbar' | 'line' | 'area' | 'pie'
export interface Series {
  name: string
  vals: (number | null)[]
  line: boolean
  right: boolean
  dash: boolean
}
export interface ChartModel {
  type: ChartType
  title: string
  /** `unit: left | right`. */
  units: string[]
  cols: string[]
  series: Series[]
  values: boolean
}

const TYPES: ChartType[] = ['bar', 'stacked', 'percent', 'hbar', 'line', 'area', 'pie']
const FLAGS = new Set(['line', 'right', 'dash'])

/** Cells split by `|`, `;` or tab; only if none appears, by `, ` (so `40,0` stays a number). */
export function splitChartCells(s: string): string[] {
  const parts = /[|;\t]/.test(s) ? s.split(/[|;\t]/) : /,\s/.test(s) ? s.split(/,\s+/) : [s]
  return parts.map((c) => c.trim())
}

/** `7489`, `40,0`, `42.8`, `-3` → number; null when not numeric. */
export function chartNum(c: string): number | null {
  const t = c.trim().replace(/[\s ]/g, '').replace(/−/g, '-').replace('%', '').replace(',', '.')
  return /^-?(?:\d+\.?\d*|\.\d+)$/.test(t) ? +t : null
}

export const parse: EmbedParse<ChartModel> = (lines, attrs, line0) => {
  const issues: Issue[] = []
  const type = TYPES.find((t) => attrs[t]) ?? 'bar'
  const m: ChartModel = { type, title: '', units: [], cols: [], series: [], values: !!attrs.values }
  let cur = 0
  const warn = (detail: string) => {
    if (issues.length < 30) issues.push(makeIssue('W_EMBED_BODY', lineAt(line0, cur), detail))
  }
  const rows: { name: string; cells: string[]; at: number }[] = []
  for (cur = 0; cur < lines.length; cur++) {
    const raw = lines[cur].trim()
    if (!raw) continue
    const k = /^([^:]{1,60}?)\s*:\s*(.*)$/.exec(raw)
    if (!k) { warn('Mỗi dòng cần dạng "tên: giá trị".'); continue }
    const key = k[1].toLowerCase()
    if (key === 'title' || key === 'tiêu đề') m.title = k[2]
    else if (key === 'unit' || key === 'đơn vị') m.units = splitChartCells(k[2])
    else if (key === 'cols' || key === 'cột') m.cols = splitChartCells(k[2])
    else if (key === 'values') m.values = true
    else rows.push({ name: k[1], cells: splitChartCells(k[2]), at: cur })
  }
  if (!m.cols.length) { cur = 0; warn('Thiếu dòng cols: (nhãn các cột).') }
  for (const r of rows) {
    cur = r.at
    const flags = { line: false, right: false, dash: false }
    let cells = r.cells
    const last = cells[cells.length - 1]?.toLowerCase().split(/\s+/) ?? []
    if (last.length && last.every((f) => FLAGS.has(f))) {
      for (const f of last) flags[f as keyof typeof flags] = true
      cells = cells.slice(0, -1)
    }
    const vals = cells.map((c) => (c === '' ? null : chartNum(c)))
    if (cells.some((c, i) => c !== '' && vals[i] === null)) warn(`Dòng "${r.name}" có ô không phải số.`)
    if (cells.some((c) => /^\d{1,3}\.\d{3}$/.test(c.trim()))) warn(`Dòng "${r.name}": không dùng dấu chấm ngăn cách hàng nghìn (7.489).`)
    if (m.cols.length && vals.length !== m.cols.length) {
      warn(`Dòng "${r.name}" có ${vals.length} giá trị, cols có ${m.cols.length}.`)
      while (vals.length < m.cols.length) vals.push(null)
      vals.length = Math.max(m.cols.length, 0)
    }
    m.series.push({ name: r.name, vals, ...flags })
  }
  if (!m.series.length) { cur = 0; warn('Chưa có dòng dữ liệu.') }
  if (m.cols.length === 0 && m.series.length) m.cols = m.series[0].vals.map((_, i) => String(i + 1))
  return { model: m, issues }
}
