// Point constructions for `geo` (mid, on, foot, inter, centroid, circum, incenter, par). Works in 2D (z = 0) and 3D.
import { add, cross, dot, len, lerp, mul, sub, type V3 } from './geoVec'

export type Built = { p: V3; warn?: string } | { error: string }

const EPS = 1e-9

export const OPS: Record<string, number> = { mid: 2, on: 2, foot: 3, inter: 4, centroid: 3, circum: 3, incenter: 3, par: 3 }

export function circumcenter(a: V3, b: V3, c: V3): V3 | null {
  const u = sub(b, a)
  const v = sub(c, a)
  const w = cross(u, v)
  const w2 = dot(w, w)
  if (w2 < EPS) return null
  const t = sub(mul(v, dot(u, u)), mul(u, dot(v, v)))
  return add(a, mul(cross(t, w), 1 / (2 * w2)))
}

/** Closest approach of lines P+t·u and Q+s·w; null when parallel. */
function lineLine(p: V3, u: V3, q: V3, w: V3): { a: V3; b: V3 } | null {
  const r = sub(p, q)
  const a = dot(u, u)
  const b = dot(u, w)
  const c = dot(w, w)
  const d = dot(u, r)
  const e = dot(w, r)
  const den = a * c - b * b
  if (Math.abs(den) < EPS * a * c || den === 0) return null
  const t = (b * e - c * d) / den
  const s = (a * e - b * d) / den
  return { a: add(p, mul(u, t)), b: add(q, mul(w, s)) }
}

/** `op` args are points (V3), `t` the number for `on`. */
export function construct(op: string, a: V3[], t = 0): Built {
  switch (op) {
    case 'mid':
      return { p: lerp(a[0], a[1], 0.5) }
    case 'on':
      return { p: lerp(a[0], a[1], t) }
    case 'foot': {
      const u = sub(a[2], a[1])
      const l2 = dot(u, u)
      if (l2 < EPS) return { error: 'Hai điểm xác định đường thẳng trùng nhau.' }
      return { p: add(a[1], mul(u, dot(sub(a[0], a[1]), u) / l2)) }
    }
    case 'inter': {
      const u = sub(a[1], a[0])
      const w = sub(a[3], a[2])
      if (len(u) < EPS || len(w) < EPS) return { error: 'Hai điểm xác định đường thẳng trùng nhau.' }
      const r = lineLine(a[0], u, a[2], w)
      if (!r) return { error: 'Hai đường thẳng song song, không có giao điểm.' }
      const gap = len(sub(r.a, r.b))
      return gap > 1e-6 ? { p: r.a, warn: 'Hai đường thẳng chéo nhau, đã lấy điểm gần nhất.' } : { p: r.a }
    }
    case 'centroid':
      return { p: mul(add(add(a[0], a[1]), a[2]), 1 / 3) }
    case 'circum': {
      const o = circumcenter(a[0], a[1], a[2])
      return o ? { p: o } : { error: 'Ba điểm thẳng hàng, không có đường tròn ngoại tiếp.' }
    }
    case 'incenter': {
      const la = len(sub(a[1], a[2]))
      const lb = len(sub(a[0], a[2]))
      const lc = len(sub(a[0], a[1]))
      const s = la + lb + lc
      if (s < EPS || la < EPS || lb < EPS || lc < EPS) return { error: 'Tam giác bị suy biến.' }
      return { p: mul(add(add(mul(a[0], la), mul(a[1], lb)), mul(a[2], lc)), 1 / s) }
    }
    case 'par':
      return { p: sub(add(a[0], a[2]), a[1]) }
  }
  return { error: `Không có phép dựng "${op}".` }
}
