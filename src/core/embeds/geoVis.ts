// Hidden-line rules for `geo` (docs/spec/embeds.md §4 "Visibility"): front-facing faces, dashed edges / user segments.
import type { GeoModel, Round, Solid, View } from './geoTypes'
import { cross, dot, len, mean, sub, unit, type V3 } from './geoVec'

const EPS = 1e-6

export interface FaceInfo {
  v: V3[]
  /** Unit outward normal. */
  n: V3
  front: boolean
}

/** Direction from the scene towards the viewer for the oblique projection. */
export function viewDir(view: View): V3 {
  const a = (view.angle * Math.PI) / 180
  return [view.k * Math.cos(a), -1, view.k * Math.sin(a)]
}

export function faceInfo(solid: Solid, pts: Record<string, V3>, view: View): FaceInfo[] {
  const d = viewDir(view)
  const c = mean(solid.verts.map((n) => pts[n]))
  const out: FaceInfo[] = []
  for (const f of solid.faces) {
    const v = f.map((n) => pts[n])
    let n = unit(cross(sub(v[1], v[0]), sub(v[2], v[0])))
    if (len(n) < 0.5) continue
    if (dot(n, sub(c, v[0])) > 0) n = [-n[0], -n[1], -n[2]]
    out.push({ v, n, front: dot(n, d) > 1e-9 })
  }
  return out
}

const onPlane = (p: V3, f: FaceInfo): boolean => Math.abs(dot(f.n, sub(p, f.v[0]))) < EPS

/** Plane test + inside the (convex) polygon. */
function onFace(p: V3, f: FaceInfo): boolean {
  if (!onPlane(p, f)) return false
  for (let i = 0; i < f.v.length; i++) {
    const e = sub(f.v[(i + 1) % f.v.length], f.v[i])
    if (dot(cross(e, sub(p, f.v[i])), f.n) < -EPS) return false
  }
  return true
}

const insidePoly = (p: V3, faces: FaceInfo[]): boolean => faces.every((f) => dot(f.n, sub(p, f.v[0])) <= EPS)

/** Solid edges: solid when at least one adjacent face is front-facing. */
export function edgeDashed(a: string, b: string, solid: Solid, faces: FaceInfo[]): boolean {
  let adj = false
  solid.faces.forEach((f, i) => {
    if (f.includes(a) && f.includes(b)) adj = adj || (faces[i]?.front ?? false)
  })
  return !adj
}

/** Is a point on the visible part of a round solid's surface (outside → treated as visible)? */
function roundVisible(p: V3, r: Round, pts: Record<string, V3>, view: View): boolean {
  const c = pts[r.c]
  const q = sub(p, c)
  const radial = Math.hypot(q[0], q[1])
  const frontSide = q[1] <= EPS
  if (r.kind === 'sphere') {
    const dist = len(q)
    if (dist > r.r + EPS) return true
    if (dist < r.r - EPS) return false
    return dot(q, viewDir(view)) >= -EPS
  }
  const top = pts[r.top!]
  const h = top[2] - c[2]
  const z = q[2]
  if (z < -EPS || z > h + EPS || h <= 0) return true
  if (r.kind === 'cone') {
    if (len(sub(p, top)) < EPS) return true
    const rr = r.r * (1 - z / h)
    if (radial > rr + EPS) return true
    return Math.abs(radial - rr) < EPS && frontSide
  }
  if (radial > r.r + EPS) return true
  if (Math.abs(z - h) < EPS) return true
  return Math.abs(radial - r.r) < EPS && frontSide
}

export interface Vis {
  /** True when the segment ab (3D) is drawn dashed by default. */
  dashed(a: V3, b: V3): boolean
  faces: FaceInfo[]
}

export function makeVis(m: GeoModel): Vis {
  const s = m.solids[0]
  if (!m.is3d || !s) return { dashed: () => false, faces: [] }
  if (s.round) {
    const r = s.round
    return { faces: [], dashed: (a, b) => !(roundVisible(a, r, m.points, m.view) && roundVisible(b, r, m.points, m.view)) }
  }
  const faces = faceInfo(s, m.points, m.view)
  return {
    faces,
    dashed(a, b) {
      if (!insidePoly(a, faces) || !insidePoly(b, faces)) return false
      return !faces.some((f) => f.front && onFace(a, f) && onFace(b, f))
    },
  }
}
