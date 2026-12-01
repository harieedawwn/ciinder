// `flow` layout (docs/spec/embeds.md §9): longest-path ranks, 2 barycenter passes, back edges curved. Pure.
import type { FlowModel } from './flow'

export interface PlacedNode { id: number; text: string; x: number; y: number; w: number; h: number }
export interface PlacedEdge { d: string; head: string; label: string; lx: number; ly: number; back: boolean }
export interface FlowScene { vb: [number, number]; nodes: PlacedNode[]; edges: PlacedEdge[]; ranks: number; summary: string }

const GAP = 22
const RANK_GAP = 46
const PAD = 14

/** Rough rendered text length (math sources count shorter than their TeX). */
const plainLen = (t: string) => t.replace(/\\ce\{|\\[a-zA-Z]+|[${}^_\\]/g, '').length

export function nodeSize(text: string, maxW = 170): [number, number] {
  const len = plainLen(text)
  const w = Math.min(maxW, Math.max(56, len * 7.4 + 22))
  const lines = Math.max(1, Math.ceil((len * 7.4) / (w - 20)))
  return [Math.round(w), 16 + lines * 20]
}

export const ranksOf = (m: FlowModel): { rank: number[]; back: Set<number> } => {
  const n = m.nodes.length
  const out: number[][] = Array.from({ length: n }, () => [])
  m.edges.forEach((e, k) => out[e.from].push(k))
  const state = new Array<number>(n).fill(0)
  const back = new Set<number>()
  const visit = (u: number) => {
    state[u] = 1
    for (const k of out[u]) {
      const v = m.edges[k].to
      if (state[v] === 1) back.add(k)
      else if (state[v] === 0) visit(v)
    }
    state[u] = 2
  }
  const hasIn = new Set(m.edges.map((e) => e.to))
  for (let i = 0; i < n; i++) if (!hasIn.has(i) && state[i] === 0) visit(i)
  for (let i = 0; i < n; i++) if (state[i] === 0) visit(i)
  const rank = new Array<number>(n).fill(0)
  const fwd = m.edges.map((e, k) => ({ ...e, k })).filter((e) => !back.has(e.k))
  for (let pass = 0; pass < n; pass++) {
    let changed = false
    for (const e of fwd) if (rank[e.to] < rank[e.from] + 1) { rank[e.to] = rank[e.from] + 1; changed = true }
    if (!changed) break
  }
  return { rank, back }
}

export function layoutFlow(m: FlowModel, dir: 'TB' | 'LR', maxW = 170): FlowScene {
  const n = m.nodes.length
  const summary = `Sơ đồ: ${m.nodes.map((x) => x.text).join(', ')}.`
  if (!n) return { vb: [10, 10], nodes: [], edges: [], ranks: 0, summary }
  const { rank, back } = ranksOf(m)
  const R = Math.max(...rank) + 1
  const layers: number[][] = Array.from({ length: R }, () => [])
  rank.forEach((r, i) => layers[r].push(i))
  const pos = new Array<number>(n).fill(0)
  layers.forEach((l) => l.forEach((id, i) => (pos[id] = i)))
  const nbrs = (id: number, up: boolean) =>
    m.edges.filter((e, k) => !back.has(k) && (up ? e.to === id : e.from === id)).map((e) => (up ? e.from : e.to))
  const sweep = (order: number[], up: boolean) => {
    for (const l of order) {
      const bc = (id: number) => {
        const ns = nbrs(id, up)
        return ns.length ? ns.reduce((a, b) => a + pos[b], 0) / ns.length : pos[id]
      }
      layers[l].sort((a, b) => bc(a) - bc(b) || pos[a] - pos[b])
      layers[l].forEach((id, i) => (pos[id] = i))
    }
  }
  const idx = layers.map((_, i) => i)
  for (let p = 0; p < 2; p++) {
    sweep(idx.slice(1), true)
    sweep(idx.slice(0, -1).reverse(), false)
  }
  const size = m.nodes.map((x) => nodeSize(x.text, maxW))
  // "along" = within a rank, "across" = between ranks.
  const al = (i: number) => (dir === 'TB' ? size[i][0] : size[i][1])
  const ac = (i: number) => (dir === 'TB' ? size[i][1] : size[i][0])
  const spans = layers.map((l) => l.reduce((a, id) => a + al(id), 0) + GAP * Math.max(0, l.length - 1))
  const widest = Math.max(...spans)
  const labelGap = (r: number) => (m.edges.some((e, k) => !back.has(k) && e.label && rank[e.from] === r) ? 18 : 0)
  const place: PlacedNode[] = new Array(n)
  let across = PAD
  const backRoom = back.size ? 44 : 0
  layers.forEach((l, r) => {
    let along = PAD + (widest - spans[r]) / 2
    const thick = Math.max(...l.map(ac))
    for (const id of l) {
      const [w, h] = size[id]
      const a0 = along
      const c0 = across + (thick - ac(id)) / 2
      place[id] = { id, text: m.nodes[id].text, x: dir === 'TB' ? a0 : c0, y: dir === 'TB' ? c0 : a0, w, h }
      along += al(id) + GAP
    }
    across += thick + RANK_GAP + labelGap(r)
  })
  const total = across - RANK_GAP - labelGap(R - 1) + PAD
  const vb: [number, number] = dir === 'TB' ? [widest + 2 * PAD + backRoom, total] : [total + 0, widest + 2 * PAD + backRoom]
  const edges: PlacedEdge[] = m.edges.map((e, k) => {
    const a = place[e.from]
    const b = place[e.to]
    const ca: [number, number] = [a.x + a.w / 2, a.y + a.h / 2]
    const cb: [number, number] = [b.x + b.w / 2, b.y + b.h / 2]
    const isBack = back.has(k)
    let p0: [number, number]
    let p1: [number, number]
    let d: string
    let lx: number
    let ly: number
    let tail: [number, number]
    const f = (v: number) => +v.toFixed(1)
    if (isBack) {
      const side = 38 + (k % 3) * 8
      if (dir === 'TB') {
        p0 = [a.x + a.w, ca[1]]
        p1 = [b.x + b.w, cb[1]]
        const cx = Math.max(p0[0], p1[0]) + side
        d = `M${f(p0[0])} ${f(p0[1])}C${f(cx)} ${f(p0[1])} ${f(cx)} ${f(p1[1])} ${f(p1[0] + 1)} ${f(p1[1])}`
        lx = (cx * 3 + p0[0] + p1[0]) / 5 + 4
        ly = (p0[1] + p1[1]) / 2
        tail = [cx * 0.7 + p1[0] * 0.3, p1[1]]
      } else {
        p0 = [ca[0], a.y + a.h]
        p1 = [cb[0], b.y + b.h]
        const cy = Math.max(p0[1], p1[1]) + side
        d = `M${f(p0[0])} ${f(p0[1])}C${f(p0[0])} ${f(cy)} ${f(p1[0])} ${f(cy)} ${f(p1[0])} ${f(p1[1] + 1)}`
        lx = (p0[0] + p1[0]) / 2
        ly = (cy * 3 + p0[1] + p1[1]) / 5 + 12
        tail = [p1[0], cy * 0.7 + p1[1] * 0.3]
      }
    } else {
      p0 = clip(a, cb)
      p1 = clip(b, ca)
      d = `M${f(p0[0])} ${f(p0[1])}L${f(p1[0])} ${f(p1[1])}`
      lx = (p0[0] + p1[0]) / 2
      ly = (p0[1] + p1[1]) / 2
      tail = p0
    }
    const ang = Math.atan2(p1[1] - tail[1], p1[0] - tail[0])
    const hx = (r: number) => f(p1[0] - 8 * Math.cos(ang + r))
    const hy = (r: number) => f(p1[1] - 8 * Math.sin(ang + r))
    return { d, head: `M${hx(0.45)} ${hy(0.45)}L${f(p1[0])} ${f(p1[1])}L${hx(-0.45)} ${hy(-0.45)}`, label: e.label, lx, ly, back: isBack }
  })
  return { vb, nodes: place, edges, ranks: R, summary }
}

/** Point where the line from the centre of `r` towards `to` leaves the rectangle. */
function clip(r: PlacedNode, to: [number, number]): [number, number] {
  const cx = r.x + r.w / 2
  const cy = r.y + r.h / 2
  const dx = to[0] - cx
  const dy = to[1] - cy
  if (!dx && !dy) return [cx, cy]
  const t = Math.min(dx ? r.w / 2 / Math.abs(dx) : Infinity, dy ? r.h / 2 / Math.abs(dy) : Infinity)
  return [cx + dx * t, cy + dy * t]
}
