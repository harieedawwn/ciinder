// Label text parsing and placement for `geo` (docs/spec/embeds.md §4 "Labels"). Pixel space, y down.
export type P2 = [number, number]

export interface LabelPart {
  t: string
  /** Subscript (`A_1`). */
  sub?: boolean
}

export interface Label {
  /** Rectangle centre. */
  x: number
  y: number
  parts: LabelPart[]
}

export const FONT_PX = 15

/** `A'` stays, `A_1` / `x_{12}` → subscript part. */
export function labelParts(name: string): LabelPart[] {
  const m = /^(.*?)_\{?([^}]+)\}?$/.exec(name)
  return m ? [{ t: m[1] }, { t: m[2], sub: true }] : [{ t: name }]
}

const textWidth = (parts: LabelPart[]): number => parts.reduce((w, p) => w + p.t.length * (p.sub ? 5.5 : 8), 0) + 2

function segHitsRect(a: P2, b: P2, r: [number, number, number, number]): boolean {
  let t0 = 0
  let t1 = 1
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  for (const [p, q] of [[-dx, a[0] - r[0]], [dx, r[2] - a[0]], [-dy, a[1] - r[1]], [dy, r[3] - a[1]]]) {
    if (p === 0) {
      if (q < 0) return false
    } else {
      const t = q / p
      if (p < 0) t0 = Math.max(t0, t)
      else t1 = Math.min(t1, t)
      if (t0 > t1) return false
    }
  }
  return true
}

const overlap = (a: number[], b: number[]): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

export interface Pending {
  name: string
  at: P2
  /** Positions of connected points (px); used for the preferred direction. */
  links: P2[]
}

/** Places labels 8–12px from their points, away from connected points, trying 8 directions to avoid lines and other labels. */
export function placeLabels(items: Pending[], segs: [P2, P2][], dots: P2[], centre: P2): { labels: Label[]; rects: number[][] } {
  const labels: Label[] = []
  const rects: number[][] = []
  const half = FONT_PX * 0.55
  for (const it of items) {
    const parts = labelParts(it.name)
    const hw = textWidth(parts) / 2
    let [dx, dy] = [0, 0]
    for (const l of it.links) (dx += it.at[0] - l[0]), (dy += it.at[1] - l[1])
    if (Math.hypot(dx, dy) < 1e-6) (dx = it.at[0] - centre[0]), (dy = it.at[1] - centre[1])
    if (Math.hypot(dx, dy) < 1e-6) (dx = 0), (dy = -1)
    const base = Math.atan2(dy, dx)
    let best: { score: number; x: number; y: number; r: number[] } | null = null
    for (const [i, k] of [0, 1, -1, 2, -2, 3, -3, 4].entries()) {
      const a = base + (k * Math.PI) / 4
      const ux = Math.cos(a)
      const uy = Math.sin(a)
      const x = it.at[0] + ux * (9 + hw * Math.abs(ux) + 1)
      const y = it.at[1] + uy * (9 + half * Math.abs(uy) * 1.1)
      const r = [x - hw, y - half, x + hw, y + half]
      let score = i * 1.5
      for (const [p, q] of segs) if (segHitsRect(p, q, r as [number, number, number, number])) score += 8
      for (const rr of rects) if (overlap(r, rr)) score += 20
      for (const d of dots) if (Math.abs(d[0] - it.at[0]) + Math.abs(d[1] - it.at[1]) > 1 && overlap(r, [d[0] - 3, d[1] - 3, d[0] + 3, d[1] + 3])) score += 12
      if (!best || score < best.score) best = { score, x, y, r }
    }
    labels.push({ x: best!.x, y: best!.y, parts })
    rects.push(best!.r)
  }
  return { labels, rects }
}
