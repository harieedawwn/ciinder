// Tiny 3-vector helpers for the `geo` embed (pure).
export type V3 = [number, number, number]

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: V3, t: number): V3 => [a[0] * t, a[1] * t, a[2] * t]
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2])
export const lerp = (a: V3, b: V3, t: number): V3 => add(a, mul(sub(b, a), t))
export const mean = (ps: V3[]): V3 => mul(ps.reduce(add, [0, 0, 0] as V3), 1 / (ps.length || 1))
export const near = (a: V3, b: V3, eps = 1e-9): boolean => len(sub(a, b)) <= eps
export const unit = (a: V3): V3 => {
  const l = len(a)
  return l < 1e-12 ? [0, 0, 0] : mul(a, 1 / l)
}
