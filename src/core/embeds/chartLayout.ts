// `chart` layout (docs/spec/embeds.md §7): scales, bars, lines, areas, pies as SVG shapes. Pure; colours are series indexes.
import type { ChartModel } from './chart'
import { niceStep, ticks, type Txt } from './plotLayout'

export interface Rect { x: number; y: number; w: number; h: number; c: number }
export interface Shape { d: string; c: number; dash?: boolean; fill?: boolean; stroke?: boolean }
export interface ChartScene {
  vb: [number, number, number, number]
  rects: Rect[]
  shapes: Shape[]
  dots: { x: number; y: number; c: number }[]
  lines: string[]
  texts: Txt[]
  legend: { name: string; c: number; dash: boolean; line: boolean }[]
  title: string
  summary: string
}

/** Vietnamese number text: `7 489`, `42,8`. */
export function fmtVN(v: number): string {
  const [i, f] = (+v.toFixed(2)).toString().split('.')
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return f ? `${g},${f}` : g
}

const W = 400
const f1 = (v: number) => +v.toFixed(1)

function niceMax(max: number): number {
  if (max <= 0) return 1
  const st = niceStep(max, 5)
  return Math.ceil(max / st - 1e-9) * st
}

interface Axis { max: number; min: number; ticks: number[] }
function axis(vals: number[], pct = false): Axis {
  if (pct) return { min: 0, max: 100, ticks: [0, 25, 50, 75, 100] }
  const mx = niceMax(Math.max(0, ...vals))
  const mn = Math.min(0, ...vals)
  const lo = mn < 0 ? -niceMax(-mn) : 0
  return { min: lo, max: mx, ticks: ticks(lo, mx) }
}

const val = (v: number | null) => v ?? 0

export function layoutChart(m: ChartModel): ChartScene {
  const legend = m.type === 'pie'
    ? m.cols.map((name, i) => ({ name, c: i, dash: false, line: false }))
    : m.series.map((s, i) => ({ name: s.name, c: i, dash: s.dash, line: s.line || m.type === 'line' }))
  const base = { rects: [], shapes: [], dots: [], lines: [], texts: [], legend, title: m.title }
  const summary = `${m.title || 'Biểu đồ'}: ${m.series.map((s) => s.name).join(', ')} theo ${m.cols.join(', ')}.`
  if (!m.series.length || !m.cols.length) return { ...base, vb: [0, 0, W, 60], summary }
  return m.type === 'pie' ? pie(m, base, summary) : m.type === 'hbar' ? hbar(m, base, summary) : cartesian(m, base, summary)
}

type Base = Omit<ChartScene, 'vb' | 'summary'>

function pie(m: ChartModel, base: Base, summary: string): ChartScene {
  const per = m.series.length > 1 ? 2 : 1
  const R = per === 2 ? 70 : 90
  const cellW = W / per
  const rowsN = Math.ceil(m.series.length / per)
  const cellH = 2 * R + 46
  const sc: ChartScene = { ...base, vb: [0, 0, W, rowsN * cellH + 6], summary }
  m.series.forEach((s, k) => {
    const cx = cellW * (k % per) + cellW / 2
    const cy = Math.floor(k / per) * cellH + R + 8
    const total = s.vals.reduce<number>((a, v) => a + Math.max(0, val(v)), 0) || 1
    let a0 = -Math.PI / 2
    s.vals.forEach((v, i) => {
      const frac = Math.max(0, val(v)) / total
      if (frac <= 0) return
      const a1 = a0 + frac * 2 * Math.PI
      const p = (a: number, r = R): [number, number] => [f1(cx + r * Math.cos(a)), f1(cy + r * Math.sin(a))]
      const [x0, y0] = p(a0)
      const [x1, y1] = p(a1)
      const d = frac > 0.9999
        ? `M${f1(cx - R)} ${f1(cy)}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z`
        : `M${f1(cx)} ${f1(cy)}L${x0} ${y0}A${R} ${R} 0 ${frac > 0.5 ? 1 : 0} 1 ${x1} ${y1}Z`
      sc.shapes.push({ d, c: i, fill: true, stroke: true })
      if (frac >= 0.04) {
        const [tx, ty] = p((a0 + a1) / 2, R * 0.62)
        sc.texts.push({ x: tx, y: ty + 4, t: `${fmtVN(+(frac * 100).toFixed(1))}%`, a: 'middle', cls: 'on' })
      }
      a0 = a1
    })
    sc.texts.push({ x: cx, y: cy + R + 18, t: s.name, a: 'middle', cls: 'cat' })
  })
  return sc
}

function hbar(m: ChartModel, base: Base, summary: string): ChartScene {
  const ns = m.series.length
  const L = 76
  const R = 30
  const bandH = Math.max(26, ns * 14 + 10)
  const T = 8
  const B = 26
  const H = T + m.cols.length * bandH + B
  const ax = axis(m.series.flatMap((s) => s.vals.map(val)))
  const pw = W - L - R
  const sx = (v: number) => L + ((v - ax.min) / (ax.max - ax.min)) * pw
  const sc: ChartScene = { ...base, vb: [0, 0, W, H], summary }
  for (const t of ax.ticks) {
    sc.lines.push(`M${f1(sx(t))} ${T}V${H - B}`)
    sc.texts.push({ x: sx(t), y: H - B + 15, t: fmtVN(t), a: 'middle', cls: 'tick' })
  }
  const bh = Math.min(16, (bandH - 8) / ns)
  m.cols.forEach((col, i) => {
    const cy = T + i * bandH + bandH / 2
    sc.texts.push({ x: L - 6, y: cy + 4, t: col, a: 'end', cls: 'cat' })
    m.series.forEach((s, k) => {
      const v = val(s.vals[i])
      const y = cy - (ns * bh) / 2 + k * bh
      sc.rects.push({ x: f1(Math.min(sx(0), sx(v))), y: f1(y), w: f1(Math.abs(sx(v) - sx(0))), h: f1(bh - 1), c: k })
      if (m.values && s.vals[i] !== null) sc.texts.push({ x: sx(v) + 4, y: y + bh - 3, t: fmtVN(v), a: 'start', cls: 'tick' })
    })
  })
  sc.lines.push(`M${f1(sx(0))} ${T}V${H - B}`)
  return sc
}

function cartesian(m: ChartModel, base: Base, summary: string): ChartScene {
  const stacked = m.type === 'stacked' || m.type === 'percent' || m.type === 'area'
  const pct = m.type === 'percent' || m.type === 'area'
  const isLine = (i: number) => m.type === 'line' || (m.type !== 'area' && m.series[i].line)
  const hasRight = m.series.some((s) => s.right)
  const L = 46
  const R = hasRight ? 46 : 12
  const T = 24
  const B = 28
  const H = 270
  const pw = W - L - R
  const ph = H - T - B
  const nc = m.cols.length
  const band = pw / nc
  const bars = m.series.map((_, i) => i).filter((i) => !isLine(i) && m.type !== 'area')
  const colTotal = m.cols.map((_, c) => m.series.reduce((a, s) => a + Math.max(0, val(s.vals[c])), 0) || 1)
  const stackVals = (i: number, c: number) => (pct ? (Math.max(0, val(m.series[i].vals[c])) / colTotal[c]) * 100 : val(m.series[i].vals[c]))

  const leftIdx = m.series.map((_, i) => i).filter((i) => !m.series[i].right)
  const rightIdx = m.series.map((_, i) => i).filter((i) => m.series[i].right)
  const leftVals = pct
    ? []
    : stacked
      ? m.cols.map((_, c) => leftIdx.reduce((a, i) => a + stackVals(i, c), 0))
      : leftIdx.flatMap((i) => m.series[i].vals.map(val))
  const la = axis(leftVals, pct)
  const ra = axis(rightIdx.flatMap((i) => m.series[i].vals.map(val)))
  const syL = (v: number) => T + (1 - (v - la.min) / (la.max - la.min)) * ph
  const syR = (v: number) => T + (1 - (v - ra.min) / (ra.max - ra.min)) * ph
  const sy = (i: number) => (m.series[i].right ? syR : syL)
  const cx = (c: number) => L + band * (c + 0.5)
  const sc: ChartScene = { ...base, vb: [0, 0, W, H], summary }

  for (const t of la.ticks) {
    sc.lines.push(`M${L} ${f1(syL(t))}H${W - R}`)
    sc.texts.push({ x: L - 6, y: syL(t) + 4, t: fmtVN(t), a: 'end', cls: 'tick' })
  }
  if (hasRight) for (const t of ra.ticks) sc.texts.push({ x: W - R + 6, y: syR(t) + 4, t: fmtVN(t), a: 'start', cls: 'tick' })
  if (m.units[0]) sc.texts.push({ x: 2, y: 10, t: m.units[0], a: 'start', cls: 'unit' })
  if (hasRight && m.units[1]) sc.texts.push({ x: W - 2, y: 10, t: m.units[1], a: 'end', cls: 'unit' })
  m.cols.forEach((col, c) => sc.texts.push({ x: cx(c), y: H - B + 16, t: col, a: 'middle', cls: 'cat' }))

  if (m.type === 'area') {
    const acc = new Array(nc).fill(0) as number[]
    m.series.forEach((_, i) => {
      const lo = [...acc]
      m.cols.forEach((_c, c) => (acc[c] += stackVals(i, c)))
      const top = m.cols.map((_c, c) => `${f1(cx(c))} ${f1(syL(acc[c]))}`)
      const bot = m.cols.map((_c, c) => `${f1(cx(c))} ${f1(syL(lo[c]))}`).reverse()
      sc.shapes.push({ d: `M${top.join('L')}L${bot.join('L')}Z`, c: i, fill: true, stroke: true })
    })
  } else if (bars.length) {
    const gw = band * 0.7
    const acc = new Array(nc).fill(0) as number[]
    bars.forEach((i, k) => {
      m.cols.forEach((_c, c) => {
        if (m.series[i].vals[c] === null) return
        if (stacked) {
          const v = stackVals(i, c)
          const y0 = syL(acc[c])
          const y1 = syL(acc[c] + v)
          sc.rects.push({ x: f1(cx(c) - gw / 2), y: f1(y1), w: f1(gw), h: f1(y0 - y1), c: i })
          if (m.values) sc.texts.push({ x: cx(c), y: (y0 + y1) / 2 + 4, t: fmtVN(pct ? +v.toFixed(1) : v), a: 'middle', cls: 'on' })
          acc[c] += v
        } else {
          const bw = gw / bars.length
          const v = val(m.series[i].vals[c])
          const y0 = syL(0)
          const y1 = syL(v)
          const x = cx(c) - gw / 2 + k * bw
          sc.rects.push({ x: f1(x), y: f1(Math.min(y0, y1)), w: f1(bw - 1), h: f1(Math.abs(y0 - y1)), c: i })
          if (m.values) sc.texts.push({ x: x + bw / 2, y: Math.min(y0, y1) - 4, t: fmtVN(v), a: 'middle', cls: 'tick' })
        }
      })
    })
  }
  m.series.forEach((s, i) => {
    if (!isLine(i)) return
    const pts = s.vals.map((v, c) => (v === null ? null : ([cx(c), sy(i)(v)] as [number, number])))
    let d = ''
    pts.forEach((p, c) => (d += p ? `${pts[c - 1] ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}` : ''))
    sc.shapes.push({ d, c: i, dash: s.dash })
    pts.forEach((p, c) => {
      if (!p) return
      sc.dots.push({ x: f1(p[0]), y: f1(p[1]), c: i })
      if (m.values) sc.texts.push({ x: p[0], y: p[1] - 7, t: fmtVN(s.vals[c]!), a: 'middle', cls: 'tick' })
    })
  })
  sc.lines.push(`M${L} ${f1(syL(0))}H${W - R}`)
  return sc
}
