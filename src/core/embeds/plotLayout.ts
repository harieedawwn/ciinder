// `plot` layout (docs/spec/embeds.md §5): sampling with asymptote breaks, nice ticks, SVG path data. Pure.
import type { Curve, PlotModel } from './plot'

export type Pt = [number, number]

/** Vietnamese number text: decimal comma, no float noise. */
export const fmtNum = (v: number): string => {
  const s = (Math.abs(v) < 1e-9 ? 0 : +v.toPrecision(6)).toString()
  return s.replace('.', ',')
}

export function niceStep(span: number, target = 6): number {
  const raw = span / target
  const p = Math.pow(10, Math.floor(Math.log10(raw)))
  const f = raw / p
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p
}

export function ticks(a: number, b: number): number[] {
  const st = niceStep(b - a)
  const out: number[] = []
  for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-9; v += st) out.push(Math.abs(v) < st * 1e-9 ? 0 : +v.toFixed(10))
  return out
}

/** Clips segment p→q to y ∈ [lo, hi] (Liang–Barsky); null when fully outside. */
function clipY(p: Pt, q: Pt, lo: number, hi: number): [Pt, Pt] | null {
  const dy = q[1] - p[1]
  let t0 = 0
  let t1 = 1
  if (dy === 0) return p[1] < lo || p[1] > hi ? null : [p, q]
  const ta = (lo - p[1]) / dy
  const tb = (hi - p[1]) / dy
  t0 = Math.max(t0, Math.min(ta, tb))
  t1 = Math.min(t1, Math.max(ta, tb))
  if (t0 > t1) return null
  const at = (t: number): Pt => (t <= 0 ? p : t >= 1 ? q : [p[0] + (q[0] - p[0]) * t, p[1] + dy * t])
  return [at(t0), at(t1)]
}

/**
 * Polylines (data space) of `fn` over [a, b], visible part y ∈ [lo, hi]. 400 samples, refined where steep; the path is
 * broken where the function is undefined or jumps across the range (asymptotes), so no line joins the two branches.
 */
export function sampleCurve(fn: (x: number) => number, a: number, b: number, lo: number, hi: number, n = 400): Pt[][] {
  const span = hi - lo
  const val = (x: number): number => {
    const y = fn(x)
    return Number.isFinite(y) ? y : NaN
  }
  const pts: (Pt | null)[] = []
  const push = (x: number, y: number) => pts.push(Number.isNaN(y) ? null : [x, y])
  const refine = (x0: number, y0: number, x1: number, y1: number, depth: number) => {
    if (depth < 7 && !Number.isNaN(y0) && !Number.isNaN(y1) && Math.abs(y1 - y0) > span * 0.05) {
      const xm = (x0 + x1) / 2
      const ym = val(xm)
      refine(x0, y0, xm, ym, depth + 1)
      push(xm, ym)
      refine(xm, ym, x1, y1, depth + 1)
    }
  }
  let px = a
  let py = val(a)
  push(px, py)
  for (let i = 1; i <= n; i++) {
    const x = a + ((b - a) * i) / n
    const y = val(x)
    refine(px, py, x, y, 0)
    push(x, y)
    px = x
    py = y
  }
  const lines: Pt[][] = []
  let run: Pt[] = []
  const flush = () => {
    if (run.length) lines.push(run)
    run = []
  }
  let prev: Pt | null = null
  for (const p of pts) {
    if (!p || (prev && Math.abs(p[1] - prev[1]) > span * 0.5 && Math.abs(p[0] - prev[0]) < (b - a) / n / 8)) {
      flush()
      prev = p
      continue
    }
    if (prev) {
      const seg = clipY(prev, p, lo, hi)
      if (seg) {
        const last = run[run.length - 1]
        if (!last || last[0] !== seg[0][0] || last[1] !== seg[0][1]) {
          flush()
          run.push(seg[0])
        }
        run.push(seg[1])
      } else flush()
    }
    prev = p
  }
  flush()
  return lines.filter((l) => l.length > 1)
}

export interface Txt { x: number; y: number; t: string; a: 'start' | 'middle' | 'end'; cls?: string }
export interface PlotScene {
  vb: [number, number, number, number]
  /** Axis lines with arrow heads. */
  axes: string[]
  grid: string[]
  curves: { d: string; dash: boolean; accent: boolean }[]
  asym: string[]
  proj: string[]
  dots: Pt[]
  dataLines: string[]
  texts: Txt[]
  caption: string
  summary: string
}

const W = 400
const ML = 30
const MR = 20
const MT = 16
const MB = 26

function autoY(m: PlotModel, xs: [number, number]): [number, number] {
  const vals: number[] = []
  for (const c of m.curves) {
    const [a, b] = [Math.max(xs[0], c.domain?.[0] ?? -Infinity), Math.min(xs[1], c.domain?.[1] ?? Infinity)]
    for (let i = 0; i <= 200; i++) {
      const y = c.fn(a + ((b - a) * i) / 200)
      if (Number.isFinite(y)) vals.push(y)
    }
  }
  vals.sort((p, q) => p - q)
  let lo = vals.length ? vals[Math.floor(vals.length * 0.05)] : -5
  let hi = vals.length ? vals[Math.ceil(vals.length * 0.95) - 1] : 5
  for (const p of m.points) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y) }
  for (const d of m.data) for (const p of d.pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]) }
  for (const v of m.asymY) { lo = Math.min(lo, v); hi = Math.max(hi, v) }
  if (hi - lo < 1e-6) { lo -= 1; hi += 1 }
  const pad = (hi - lo) * 0.12
  return [lo - pad, hi + pad]
}

function autoX(m: PlotModel): [number, number] {
  const xs: number[] = [...m.points.map((p) => p.x), ...m.data.flatMap((d) => d.pts.map((p) => p[0])), ...m.asymX]
  if (!m.curves.length && xs.length) {
    const lo = Math.min(...xs), hi = Math.max(...xs)
    const pad = (hi - lo || 2) * 0.12
    return [lo - pad, hi + pad]
  }
  return [Math.min(-5, ...xs), Math.max(5, ...xs)]
}

export function layoutPlot(m: PlotModel): PlotScene {
  const [x0, x1] = m.x ?? autoX(m)
  const [y0, y1] = m.y ?? autoY(m, [x0, x1])
  const ratio = Math.min(1.6, Math.max(0.5, (y1 - y0) / (x1 - x0)))
  const pw = W - ML - MR
  const ph = Math.round(pw * Math.min(ratio, 0.85))
  const H = ph + MT + MB
  const sx = (x: number) => ML + ((x - x0) / (x1 - x0)) * pw
  const sy = (y: number) => MT + (1 - (y - y0) / (y1 - y0)) * ph
  const f = (v: number) => +v.toFixed(1)
  const P = (p: Pt) => `${f(sx(p[0]))} ${f(sy(p[1]))}`
  const ax = Math.min(Math.max(0, y0), y1) // y of the x axis
  const ay = Math.min(Math.max(0, x0), x1) // x of the y axis
  const texts: Txt[] = []
  const axes = [
    `M${f(ML)} ${f(sy(ax))}H${f(W - MR + 8)}M${f(W - MR + 2)} ${f(sy(ax) - 3)}L${f(W - MR + 8)} ${f(sy(ax))}L${f(W - MR + 2)} ${f(sy(ax) + 3)}`,
    `M${f(sx(ay))} ${f(MT + ph)}V${f(MT - 8)}M${f(sx(ay) - 3)} ${f(MT - 2)}L${f(sx(ay))} ${f(MT - 8)}L${f(sx(ay) + 3)} ${f(MT - 2)}`,
  ]
  const grid: string[] = []
  const xt = ticks(x0, x1)
  const yt = ticks(y0, y1)
  for (const v of xt) {
    if (m.grid) grid.push(`M${f(sx(v))} ${f(MT)}V${f(MT + ph)}`)
    if (v !== 0 || ay !== 0) {
      axes.push(`M${f(sx(v))} ${f(sy(ax) - 2.5)}v5`)
      texts.push({ x: sx(v), y: sy(ax) + 14, t: fmtNum(v), a: 'middle', cls: 'tick' })
    }
  }
  for (const v of yt) {
    if (m.grid) grid.push(`M${f(ML)} ${f(sy(v))}H${f(ML + pw)}`)
    if (v !== 0 || ax !== 0) {
      axes.push(`M${f(sx(ay) - 2.5)} ${f(sy(v))}h5`)
      texts.push({ x: sx(ay) - 6, y: sy(v) + 4, t: fmtNum(v), a: 'end', cls: 'tick' })
    }
  }
  if (ax === 0 && ay === 0) texts.push({ x: sx(0) - 6, y: sy(0) + 14, t: 'O', a: 'end', cls: 'tick' })
  texts.push({ x: W - 4, y: sy(ax) - 8, t: m.xlab, a: 'end', cls: 'axis' }, { x: sx(ay) + 8, y: MT - 2, t: m.ylab, a: 'start', cls: 'axis' })

  const curves = m.curves.map((c: Curve) => {
    const a = Math.max(x0, c.domain?.[0] ?? x0)
    const b = Math.min(x1, c.domain?.[1] ?? x1)
    const lines = b > a ? sampleCurve(c.fn, a, b, y0, y1) : []
    return { d: lines.map((l) => 'M' + l.map(P).join('L')).join(''), dash: c.dash, accent: c.accent }
  })
  const asym = [
    ...m.asymX.filter((v) => v >= x0 && v <= x1).map((v) => `M${f(sx(v))} ${f(MT)}V${f(MT + ph)}`),
    ...m.asymY.filter((v) => v >= y0 && v <= y1).map((v) => `M${f(ML)} ${f(sy(v))}H${f(ML + pw)}`),
  ]
  const proj: string[] = []
  const dots: Pt[] = []
  const dataLines: string[] = []
  for (const p of m.points) {
    if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue
    dots.push([sx(p.x), sy(p.y)])
    if (p.proj) {
      proj.push(`M${f(sx(p.x))} ${f(sy(p.y))}V${f(sy(ax))}M${f(sx(p.x))} ${f(sy(p.y))}H${f(sx(ay))}`)
      if (p.x !== 0) texts.push({ x: sx(p.x), y: sy(ax) + (p.y >= ax ? 14 : -6), t: fmtNum(p.x), a: 'middle', cls: 'tick' })
      if (p.y !== 0) texts.push({ x: sx(ay) - 6, y: sy(p.y) + 4, t: fmtNum(p.y), a: 'end', cls: 'tick' })
    }
    if (p.label) texts.push({ x: sx(p.x) + 6, y: sy(p.y) - 7, t: p.label, a: 'start', cls: 'pt' })
  }
  for (const d of m.data) {
    const vis = d.pts.filter((p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1)
    for (const p of vis) dots.push([sx(p[0]), sy(p[1])])
    if (d.line && d.pts.length > 1) dataLines.push('M' + d.pts.map(P).join('L'))
  }
  const what = m.curves.length ? `Đồ thị ${m.curves.map((c) => `${m.dep} = ${c.src}`).join('; ')}` : 'Đồ thị dữ liệu'
  return {
    vb: [0, 0, W, H], axes, grid, curves, asym, proj, dots, dataLines, texts,
    caption: m.caption,
    summary: m.caption || `${what}, ${m.indep} từ ${fmtNum(x0)} đến ${fmtNum(x1)}.`,
  }
}
