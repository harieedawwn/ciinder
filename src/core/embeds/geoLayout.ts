// `geo` scene builder: projection, fit, strokes with hidden-line rules, labels → SVG-ready data (docs/spec/embeds.md §4).
import type { Flags, GeoModel, Round } from './geoTypes'
import { labelParts, placeLabels, type Label, type LabelPart, type P2, type Pending } from './geoLabels'
import { edgeDashed, makeVis } from './geoVis'
import type { V3 } from './geoVec'

export type { Label, LabelPart } from './geoLabels'

export interface Stroke {
  d: string
  pts: P2[]
  dash: boolean
  thick: boolean
  accent: boolean
}
export interface Fill {
  d: string
  mark: boolean
}
export interface Scene {
  vb: [number, number, number, number]
  fills: Fill[]
  strokes: Stroke[]
  dots: P2[]
  labels: Label[]
  caption: string
  summary: string
}

const FIT_W = 400
const FIT_H = 300
const ARROW = 7

const path = (pts: P2[], close = false): string =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + (close ? 'Z' : '')

function ellipse(c: P2, rx: number, ry: number, from: number, to: number): P2[] {
  const n = Math.max(8, Math.round((72 * (to - from)) / (2 * Math.PI)))
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n
    return [c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)] as P2
  })
}

const arrowHead = (tip: P2, from: P2): P2[] => {
  const a = Math.atan2(tip[1] - from[1], tip[0] - from[0])
  const wing = (k: number): P2 => [tip[0] - ARROW * Math.cos(a + k * 0.45), tip[1] - ARROW * Math.sin(a + k * 0.45)]
  return [wing(-1), tip, wing(1)]
}

export function layout(m: GeoModel): Scene {
  const ang = (m.view.angle * Math.PI) / 180
  const kc = m.view.k * Math.cos(ang)
  const ks = m.view.k * Math.sin(ang)
  const proj = (p: V3): P2 => (m.is3d ? [p[0] + kc * p[1], p[2] + ks * p[1]] : [p[0], p[1]])
  const vis = makeVis(m)
  const model: Record<string, P2> = {}
  for (const n of m.order) model[n] = proj(m.points[n])

  // ---- bounding box in model units
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const grow = (x: number, y: number) => {
    box.x0 = Math.min(box.x0, x)
    box.x1 = Math.max(box.x1, x)
    box.y0 = Math.min(box.y0, y)
    box.y1 = Math.max(box.y1, y)
  }
  for (const n of m.order) grow(...model[n])
  const ery = (r: Round) => Math.max(0.15, Math.abs(m.view.k * Math.sin(ang))) * r.r
  for (const s of m.solids) {
    const r = s.round
    if (!r) continue
    const c = model[r.c]
    if (r.kind === 'sphere') (grow(c[0] - r.r, c[1] - r.r), grow(c[0] + r.r, c[1] + r.r))
    else {
      const tops = [c, ...(r.kind === 'cylinder' ? [model[r.top!]] : [])]
      for (const t of tops) (grow(t[0] - r.r, t[1] - ery(r)), grow(t[0] + r.r, t[1] + ery(r)))
    }
  }
  for (const it of m.items) {
    if (it.t !== 'circle') continue
    const c = proj(it.c)
    grow(c[0] - it.r, c[1] - it.r)
    grow(c[0] + it.r, c[1] + it.r)
  }
  const hasAxes = m.items.some((i) => i.t === 'axes')
  if (!isFinite(box.x0)) Object.assign(box, { x0: 0, y0: 0, x1: 1, y1: 1 })
  if (hasAxes) {
    const w = Math.max(box.x1 - box.x0, 1)
    const h = Math.max(box.y1 - box.y0, 1)
    grow(0, 0)
    grow(box.x0 - 0.12 * w, box.y0 - 0.12 * h)
    grow(box.x1 + 0.12 * w, box.y1 + 0.12 * h)
  }
  const bw = box.x1 - box.x0
  const bh = box.y1 - box.y0
  const s = bw < 1e-9 && bh < 1e-9 ? 60 : Math.min(bw < 1e-9 ? Infinity : FIT_W / bw, bh < 1e-9 ? Infinity : FIT_H / bh)
  const tr = (p: P2): P2 => [(p[0] - box.x0) * s, (box.y1 - p[1]) * s]
  const P: Record<string, P2> = {}
  for (const n of m.order) P[n] = tr(model[n])

  // ---- strokes
  const strokes: Stroke[] = []
  const fills: Fill[] = []
  const links: Record<string, Set<string>> = {}
  const link = (a: string, b: string) => {
    ;(links[a] ??= new Set()).add(b)
    ;(links[b] ??= new Set()).add(a)
  }
  const stroke = (pts: P2[], dash: boolean, f: Flags = {}) => strokes.push({ d: path(pts), pts, dash, thick: !!f.thick, accent: !!f.accent })
  const dashOf = (f: Flags, a: V3, b: V3): boolean => (f.dash ? true : f.solid ? false : vis.dashed(a, b))

  for (const sol of m.solids) {
    if (sol.round) {
      const r = sol.round
      const c = tr(model[r.c])
      const rx = r.r * s
      const ry = (r.kind === 'sphere' ? 0.3 * r.r : ery(r)) * s
      const half = (at: P2, back: boolean) => stroke(ellipse(at, rx, ry, back ? Math.PI : 0, back ? 2 * Math.PI : Math.PI), back)
      if (r.kind === 'sphere') stroke(ellipse(c, rx, rx, 0, 2 * Math.PI), false)
      if (r.kind === 'cylinder') {
        const t = tr(model[r.top!])
        stroke(ellipse(t, rx, ry, 0, 2 * Math.PI), false)
        stroke([[c[0] - rx, c[1]], [t[0] - rx, t[1]]], false)
        stroke([[c[0] + rx, c[1]], [t[0] + rx, t[1]]], false)
      }
      if (r.kind === 'cone') {
        const t = tr(model[r.top!])
        stroke([t, [c[0] - rx, c[1]]], false)
        stroke([t, [c[0] + rx, c[1]]], false)
      }
      half(c, false)
      half(c, true)
      continue
    }
    for (const [a, b] of sol.edges) {
      stroke([P[a], P[b]], edgeDashed(a, b, sol, vis.faces))
      link(a, b)
    }
  }

  for (const it of m.items) {
    const pt = (n: string): V3 => m.points[n]
    switch (it.t) {
      case 'seg':
        stroke([P[it.a], P[it.b]], dashOf(it.f, pt(it.a), pt(it.b)), it.f)
        link(it.a, it.b)
        break
      case 'line':
      case 'ray': {
        const [a, b] = [P[it.a], P[it.b]]
        const e = it.t === 'line' ? 0.15 : 0.3
        const from: P2 = it.t === 'line' ? [a[0] - e * (b[0] - a[0]), a[1] - e * (b[1] - a[1])] : a
        const to: P2 = [b[0] + e * (b[0] - a[0]), b[1] + e * (b[1] - a[1])]
        const dash = dashOf(it.f, pt(it.a), pt(it.b))
        stroke([from, to], dash, it.f)
        if (it.t === 'ray') stroke(arrowHead(to, from), false, it.f)
        link(it.a, it.b)
        break
      }
      case 'poly': {
        const ps = it.pts.map((n) => P[n])
        if (it.fill) fills.push({ d: path(ps, true), mark: it.fill === 'mark' })
        it.pts.forEach((n, i) => {
          const o = it.pts[(i + 1) % it.pts.length]
          stroke([P[n], P[o]], dashOf(it.f, pt(n), pt(o)), it.f)
          link(n, o)
        })
        break
      }
      case 'circle': {
        const c = tr(proj(it.c))
        stroke(ellipse(c, it.r * s, it.r * s, 0, 2 * Math.PI), !!it.f.dash, it.f)
        break
      }
      case 'angle': {
        const [a, b, c] = [P[it.a], P[it.b], P[it.c]]
        const a0 = Math.atan2(a[1] - b[1], a[0] - b[0])
        let d = Math.atan2(c[1] - b[1], c[0] - b[0]) - a0
        d = Math.atan2(Math.sin(d), Math.cos(d))
        const cap = 0.4 * Math.min(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(c[0] - b[0], c[1] - b[1]))
        for (let i = 0; i < it.n; i++) {
          const r = Math.min(16 + 4.5 * i, cap)
          const arc = Array.from({ length: 13 }, (_, j) => [b[0] + r * Math.cos(a0 + (d * j) / 12), b[1] + r * Math.sin(a0 + (d * j) / 12)] as P2)
          stroke(arc, false, it.f)
        }
        break
      }
      case 'right': {
        const [a, h, b] = [P[it.a], P[it.h], P[it.b]]
        const unit = (p: P2): P2 => {
          const l = Math.hypot(p[0] - h[0], p[1] - h[1]) || 1
          return [(p[0] - h[0]) / l, (p[1] - h[1]) / l]
        }
        const sz = Math.min(11, 0.35 * Math.min(Math.hypot(a[0] - h[0], a[1] - h[1]), Math.hypot(b[0] - h[0], b[1] - h[1])))
        const [u, v] = [unit(a), unit(b)]
        stroke([[h[0] + u[0] * sz, h[1] + u[1] * sz], [h[0] + (u[0] + v[0]) * sz, h[1] + (u[1] + v[1]) * sz], [h[0] + v[0] * sz, h[1] + v[1] * sz]], false, it.f)
        break
      }
      case 'tick': {
        const [a, b] = [P[it.a], P[it.b]]
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
        const mid: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        for (let i = 0; i < it.n; i++) {
          const o = (i - (it.n - 1) / 2) * 4.5
          const c: P2 = [mid[0] + ux * o, mid[1] + uy * o]
          stroke([[c[0] - uy * 4.5, c[1] + ux * 4.5], [c[0] + uy * 4.5, c[1] - ux * 4.5]], false, it.f)
        }
        break
      }
      case 'axes': {
        const [x0, x1, y0, y1] = [box.x0, box.x1, box.y0, box.y1]
        const ox = tr([0, 0])
        const xa = [tr([x0, 0]), tr([x1, 0])]
        const ya = [tr([0, y0]), tr([0, y1])]
        stroke(xa, false, it.f)
        stroke(ya, false, it.f)
        stroke(arrowHead(xa[1], ox), false, it.f)
        stroke(arrowHead(ya[1], ox), false, it.f)
        break
      }
    }
  }

  // ---- labels + dots
  const shown = m.order.filter((n) => !m.hidden.includes(n))
  const dots: P2[] = m.nodot ? [] : shown.map((n) => P[n])
  const segs: [P2, P2][] = strokes.flatMap((st) => st.pts.slice(1).map((p, i) => [st.pts[i], p] as [P2, P2]))
  const all = shown.map((n) => P[n])
  const centre: P2 = all.length ? [all.reduce((a, p) => a + p[0], 0) / all.length, all.reduce((a, p) => a + p[1], 0) / all.length] : [0, 0]
  const pending: Pending[] = shown.map((n) => ({ name: n, at: P[n], links: [...(links[n] ?? [])].map((o) => P[o]) }))
  const { labels, rects } = placeLabels(pending, segs, all, centre)
  if (hasAxes) {
    const xe = tr([box.x1, 0])
    const ye = tr([0, box.y1])
    for (const [p, t, dx, dy] of [[xe, 'x', -6, 14], [ye, 'y', 12, 6]] as const) {
      labels.push({ x: p[0] + dx, y: p[1] + dy, parts: labelParts(t) })
      rects.push([p[0] + dx - 5, p[1] + dy - 8, p[0] + dx + 5, p[1] + dy + 8])
    }
  }

  // ---- final view box
  const ext = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const take = (x: number, y: number) => {
    ext.x0 = Math.min(ext.x0, x)
    ext.x1 = Math.max(ext.x1, x)
    ext.y0 = Math.min(ext.y0, y)
    ext.y1 = Math.max(ext.y1, y)
  }
  for (const st of strokes) for (const p of st.pts) take(...p)
  for (const p of all) take(...p)
  for (const r of rects) (take(r[0], r[1]), take(r[2], r[3]))
  if (!isFinite(ext.x0)) Object.assign(ext, { x0: 0, y0: 0, x1: 1, y1: 1 })
  const w = Math.max(ext.x1 - ext.x0, 20)
  const h = Math.max(ext.y1 - ext.y0, 20)
  const pad = Math.max(8, 0.08 * Math.max(w, h))
  const vb: [number, number, number, number] = [ext.x0 - pad, ext.y0 - pad, w + 2 * pad, h + 2 * pad]

  const first = m.solids[0]
  const summary = m.caption || `${first ? `Hình không gian ${first.kind}` : 'Hình phẳng'} gồm các điểm ${shown.join(', ')}`
  return { vb, fills, strokes, dots, labels, caption: m.caption, summary }
}
