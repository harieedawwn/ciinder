// Solid presets: named vertices with good default 3D coordinates (x right, y depth, z up), edges and faces.
// Layout convention (textbook): base A front-left, B front-right, C back-right, D back-left.
import type { Solid } from './geoTypes'
import { add, lerp, mean, type V3 } from './geoVec'

export interface Built {
  solid: Solid
  pts: Record<string, V3>
}

const H = 3.2
type Quad = [V3, V3, V3, V3]

const BASES: Record<string, Quad> = {
  square: [[-1.5, -1.5, 0], [1.5, -1.5, 0], [1.5, 1.5, 0], [-1.5, 1.5, 0]],
  rect: [[-1.9, -1.2, 0], [1.9, -1.2, 0], [1.9, 1.2, 0], [-1.9, 1.2, 0]],
  para: [[-1.8, -1.5, 0], [1.2, -1.5, 0], [2.1, 1.5, 0], [-0.9, 1.5, 0]],
  trap: [[-1.9, -1.5, 0], [1.9, -1.5, 0], [0.9, 1.5, 0], [-0.9, 1.5, 0]],
}

const ring = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [i, (i + 1) % n])

function zip(names: string[], pts: V3[]): Record<string, V3> {
  const o: Record<string, V3> = {}
  names.forEach((n, i) => (o[n] = pts[i]))
  return o
}

function tetra(n: string[]): Built {
  const [A, B, C, D] = n
  const pts = zip(n, [[0.3, 0.2, 3.5], [-2, 0.3, 0], [0.9, -1.8, 0], [1.8, 1.2, 0]])
  const edges: [string, string][] = [[A, B], [A, C], [A, D], [B, C], [C, D], [B, D]]
  return { solid: { kind: 'tetra', verts: n, edges, faces: [[A, B, C], [A, C, D], [A, B, D], [B, C, D]] }, pts }
}

function pyramid(n: string[], o: Record<string, string>): Built | string {
  const quad = n.length === 5
  const [S, ...base] = n
  const b3: V3[] = quad
    ? [...(BASES[o.base || 'square'] ?? BASES.square)]
    : [[-1.6, -1.3, 0], [1.6, -1.3, 0], [0.8, 1.6, 0]]
  let foot: V3 = mean(b3)
  const f = o.foot
  if (f && f !== 'center') {
    const mid = /^mid:(.+)$/.exec(f)
    if (mid) {
      const [p, q] = splitNames(mid[1], base)
      if (p === undefined || q === undefined) return `foot=${f} không đúng, dùng foot=mid:BC với B, C là đỉnh đáy.`
      foot = lerp(b3[base.indexOf(p)], b3[base.indexOf(q)], 0.5)
    } else if (base.includes(f)) foot = b3[base.indexOf(f)]
    else return `foot=${f} không đúng, dùng center, tên một đỉnh đáy hoặc mid:BC.`
  }
  const pts = zip(n, [add(foot, [0, 0, H]), ...b3])
  const k = base.length
  const edges: [string, string][] = [...ring(k).map(([i, j]): [string, string] => [base[i], base[j]]), ...base.map((v): [string, string] => [S, v])]
  const faces = [base, ...ring(k).map(([i, j]) => [S, base[i], base[j]])]
  return { solid: { kind: 'pyramid', verts: n, edges, faces }, pts }
}

/** Splits "BC" into known names (longest match first, primes included); [] entries when impossible. */
export function splitNames(s: string, known: string[]): string[] {
  if (known.includes(s)) return [s]
  const out: string[] = []
  let rest = s
  const sorted = [...known].sort((a, b) => b.length - a.length)
  while (rest) {
    const hit = sorted.find((k) => rest.startsWith(k))
    if (!hit) return []
    out.push(hit)
    rest = rest.slice(hit.length)
  }
  return out
}

function prism(n: string[], oblique: boolean): Built {
  const base = n.slice(0, 3)
  const top = n.slice(3)
  const b: V3[] = [[-1.6, -1.2, 0], [1.6, -1.2, 0], [0.2, 1.5, 0]]
  const shift: V3 = oblique ? [1, 0.2, 2.6] : [0, 0, 2.8]
  const pts = zip(n, [...b, ...b.map((p) => add(p, shift))])
  const edges: [string, string][] = [
    ...ring(3).map(([i, j]): [string, string] => [base[i], base[j]]),
    ...ring(3).map(([i, j]): [string, string] => [top[i], top[j]]),
    ...base.map((v, i): [string, string] => [v, top[i]]),
  ]
  const faces = [base, top, ...ring(3).map(([i, j]) => [base[i], base[j], top[j], top[i]])]
  return { solid: { kind: 'prism', verts: n, edges, faces }, pts }
}

function box(n: string[], cube: boolean): Built {
  const base = n.slice(0, 4)
  const top = n.slice(4)
  const [w, d, h] = cube ? [2.4, 2.4, 2.4] : [3.2, 2.2, 2]
  const b: V3[] = [[-w / 2, -d / 2, 0], [w / 2, -d / 2, 0], [w / 2, d / 2, 0], [-w / 2, d / 2, 0]]
  const pts = zip(n, [...b, ...b.map((p) => add(p, [0, 0, h]))])
  const edges: [string, string][] = [
    ...ring(4).map(([i, j]): [string, string] => [base[i], base[j]]),
    ...ring(4).map(([i, j]): [string, string] => [top[i], top[j]]),
    ...base.map((v, i): [string, string] => [v, top[i]]),
  ]
  const faces = [base, top, ...ring(4).map(([i, j]) => [base[i], base[j], top[j], top[i]])]
  return { solid: { kind: 'box', verts: n, edges, faces }, pts }
}

function round(kind: 'cone' | 'cylinder' | 'sphere', n: string[], r: number): Built {
  const pts: Record<string, V3> = {}
  if (kind === 'cone') {
    pts[n[0]] = [0, 0, r * 1.8]
    pts[n[1]] = [0, 0, 0]
  } else if (kind === 'cylinder') {
    pts[n[0]] = [0, 0, 0]
    pts[n[1]] = [0, 0, r * 2]
  } else pts[n[0]] = [0, 0, 0]
  const c = kind === 'cone' ? n[1] : n[0]
  const top = kind === 'cone' ? n[0] : kind === 'cylinder' ? n[1] : undefined
  return { solid: { kind, verts: n, edges: [], faces: [], round: { kind, c, top, r } }, pts }
}

const COUNTS: Record<string, number[]> = { tetra: [4], pyramid: [4, 5], prism: [6], box: [8], cube: [8], cone: [2], cylinder: [2], sphere: [1] }

/** Builds a preset; returns a Vietnamese error string when the command is malformed. */
export function buildSolid(kind: string, names: string[], flags: string[], opts: Record<string, string>, r: number | null): Built | string {
  const counts = COUNTS[kind]
  if (!counts) return `Không có hình "${kind}". Dùng: tetra, pyramid, prism, box, cone, cylinder, sphere.`
  if (!counts.includes(names.length)) return `"solid ${kind}" cần ${counts.join(' hoặc ')} tên điểm, đang có ${names.length}.`
  if (new Set(names).size !== names.length) return 'Tên điểm trong "solid" bị trùng.'
  switch (kind) {
    case 'tetra': return tetra(names)
    case 'pyramid': return pyramid(names, opts)
    case 'prism': return prism(names, flags.includes('oblique'))
    case 'box': return box(names, flags.includes('cube'))
    case 'cube': return box(names, true)
    default:
      if (r === null || !(r > 0)) return `"solid ${kind}" cần bán kính, ví dụ solid ${kind} ${names.join(' ')} 2.`
      return round(kind as 'cone', names, r)
  }
}
