import { describe, expect, it } from 'vitest'
import { parse, num } from './geo'
import { layout } from './geoLayout'
import { edgeDashed, faceInfo, makeVis } from './geoVis'
import { len, sub } from './geoVec'

const run = (src: string) => parse(src.trim().split('\n'), {}, 10)
const hiddenEdges = (src: string): string[] => {
  const { model } = run(src)
  const s = model.solids[0]
  const faces = faceInfo(s, model.points, model.view)
  return s.edges.filter(([a, b]) => edgeDashed(a, b, s, faces)).map(([a, b]) => [a, b].sort().join('')).sort()
}
const dashOf = (src: string, a: string, b: string) => {
  const { model } = run(src)
  return makeVis(model).dashed(model.points[a], model.points[b])
}
const d = (m: ReturnType<typeof run>['model'], a: string, b: string) => len(sub(m.points[a], m.points[b]))

const TETRA = `solid tetra A B C D
M = on A B 1/3
E = mid B D
F = on A C 0.4
K = on C D 0.6
poly M F K E fill
caption Hình 3`

describe('geo numbers', () => {
  it('reads fractions, decimal commas, decimals', () => {
    expect([num('1/3'), num('2,5'), num('0.25'), num('-1'), num('x')]).toEqual([1 / 3, 2.5, 0.25, -1, null])
  })
})

describe('geo points', () => {
  const src = `A (0, 0)
B = (4, 0)
C = (0, 3)
M = mid A B
N = on A B 1/4
P = on A B 2
H = foot A B C
I = inter A B M C
G = centroid A B C
O = circum A B C
J = incenter A B C
D = par A B C`
  const { model, issues } = run(src)
  it('computes every construction', () => {
    expect(issues).toEqual([])
    expect(model.points.M).toEqual([2, 0, 0])
    expect(model.points.N).toEqual([1, 0, 0])
    expect(model.points.P).toEqual([8, 0, 0])
    expect(model.points.H[0]).toBeCloseTo(1.44)
    expect(model.points.H[1]).toBeCloseTo(1.92)
    expect(model.points.I).toEqual([2, 0, 0])
    expect(model.points.G[0]).toBeCloseTo(4 / 3)
    expect(model.points.O[0]).toBeCloseTo(2)
    expect(model.points.O[1]).toBeCloseTo(1.5)
    expect(model.points.J[0]).toBeCloseTo(1)
    expect(model.points.J[1]).toBeCloseTo(1)
    expect(model.points.D).toEqual([-4, 3, 0])
    expect(model.is3d).toBe(false)
  })
  it('works in 3D and warns on skew lines', () => {
    const r = run(`A = (0,0,0)\nB = (2,0,0)\nC = (0,1,1)\nD = (0,3,1)\nX = inter A B C D`)
    expect(r.issues.map((i) => i.line)).toEqual([14])
    expect(r.model.is3d).toBe(true)
    expect(r.model.points.X).toEqual([0, 0, 0])
    const h = run(`A = (0,0,0)\nB = (2,0,0)\nC = (0,0,2)\nH = foot C A B`).model.points.H
    expect(h).toEqual([0, 0, 0])
  })
  it('reports undefined points and bad lines with absolute line numbers, never throws', () => {
    const r = run(`A (0,0)\nseg A Z\nM = on A B\nblah blah\nB = (1, x)\nM = mid A A`)
    expect(r.issues.map((i) => i.line)).toEqual([11, 12, 13, 14])
    expect(r.issues[0].message_vi).toContain('Z')
  })
  it('splits glued names and accepts primes and subscripts', () => {
    const r = run(`A (0,0)\nB (1,0)\nA' (0,1)\nB_1 (1,1)\nseg AB\nseg A'B_1\nseg AA' BB_1`)
    expect(r.issues).toEqual([])
    expect(r.model.items).toHaveLength(5)
  })
})

describe('geo solids', () => {
  it('tetra: only BD is hidden; section edges dashed per face rule', () => {
    expect(hiddenEdges(TETRA)).toEqual(['BD'])
    expect(run(TETRA).issues).toEqual([])
    expect(dashOf(TETRA, 'M', 'F')).toBe(false)
    expect(dashOf(TETRA, 'F', 'K')).toBe(false)
    expect(dashOf(TETRA, 'K', 'E')).toBe(true)
    expect(dashOf(TETRA, 'E', 'M')).toBe(true)
  })
  it('tetra section polygon: two dashed edges inside the figure', () => {
    const sc = layout(run(TETRA).model)
    expect(sc.fills).toHaveLength(1)
    expect(sc.strokes.filter((s) => s.dash)).toHaveLength(3) // BD, KE, EM
    expect(sc.labels.map((l) => l.parts[0].t)).toEqual(['A', 'B', 'C', 'D', 'M', 'E', 'F', 'K'])
    expect(sc.caption).toBe('Hình 3')
  })
  it('pyramid S.ABCD: AD, DC, SD hidden (also with SA ⊥ base)', () => {
    expect(hiddenEdges('solid pyramid S A B C D')).toEqual(['AD', 'CD', 'DS'])
    expect(hiddenEdges('solid pyramid S A B C D foot=A')).toEqual(['AD', 'CD', 'DS'])
    for (const base of ['rect', 'para', 'trap']) expect(hiddenEdges(`solid pyramid S A B C D base=${base}`)).toEqual(['AD', 'CD', 'DS'])
  })
  it('SA ⊥ base: S sits above A', () => {
    const { model } = run('solid pyramid S A B C D foot=A')
    expect(model.points.S.slice(0, 2)).toEqual(model.points.A.slice(0, 2))
    expect(dashOf('solid pyramid S A B C D foot=A\nH = mid A C', 'S', 'H')).toBe(true)
  })
  it('triangular pyramid with foot options', () => {
    const mid = run('solid pyramid S A B C foot=mid:BC').model.points
    expect(mid.S[0]).toBeCloseTo((mid.B[0] + mid.C[0]) / 2)
    expect(run('solid pyramid S A B C foot=A').model.points.S[0]).toBe(run('solid pyramid S A B C foot=A').model.points.A[0])
    expect(run('solid pyramid S A B C foot=Z').issues).toHaveLength(1)
    expect(hiddenEdges('solid pyramid S A B C')).toEqual(['AC'])
  })
  it("box: AD, DC, DD' hidden; cube too", () => {
    const want = ['AD', 'CD', "DD'"]
    expect(hiddenEdges("solid box A B C D A' B' C' D'")).toEqual(want)
    expect(hiddenEdges("solid box A B C D A' B' C' D' cube")).toEqual(want)
    expect(hiddenEdges("solid cube A B C D A' B' C' D'")).toEqual(want)
  })
  it('prism: right and oblique, three hidden edges at most', () => {
    expect(run("solid prism A B C A' B' C'").issues).toEqual([])
    expect(hiddenEdges("solid prism A B C A' B' C'").length).toBeGreaterThanOrEqual(2)
    expect(run("solid prism A B C A' B' C' oblique").model.points["A'"][0]).toBeGreaterThan(run("solid prism A B C A' B' C'").model.points["A'"][0])
  })
  it('cube diagonal section: segments across the interior are dashed, face segments solid', () => {
    const src = `solid box A B C D A' B' C' D' cube\nseg A C'\nseg A' C\nseg A' B\nseg A' C'`
    expect(dashOf(src, 'A', "C'")).toBe(true)
    expect(dashOf(src, "A'", "C'")).toBe(false)
    expect(dashOf(src, "A'", 'B')).toBe(false)
  })
  it('bad solid commands become issues', () => {
    expect(run('solid tetra A B C').issues[0].line).toBe(10)
    expect(run('solid cube2 A B').issues).toHaveLength(1)
    expect(run('solid tetra A B C C').issues).toHaveLength(1)
    expect(run('solid sphere O').issues).toHaveLength(1)
  })
  it('round solids: cone, cylinder, sphere', () => {
    const cone = run('solid cone S O 2\nA = (2, 0, 0)\nB = (0, 2, 0)\nseg S A\nseg S B\nseg S O')
    expect(cone.issues).toEqual([])
    expect(cone.model.view).toEqual({ k: 0.3, angle: 90 })
    expect(cone.model.points.S[2]).toBeCloseTo(3.6)
    expect(makeVis(cone.model).dashed(cone.model.points.S, cone.model.points.A)).toBe(false)
    expect(makeVis(cone.model).dashed(cone.model.points.S, cone.model.points.B)).toBe(true)
    expect(makeVis(cone.model).dashed(cone.model.points.S, cone.model.points.O)).toBe(true)
    const cyl = run('solid cylinder O O\' 1.5')
    expect(cyl.issues).toEqual([])
    expect(layout(cyl.model).strokes.length).toBeGreaterThanOrEqual(5)
    const sph = layout(run('solid sphere O 2\nA = (0,-2,0)\nB = (0,2,0)').model)
    expect(sph.strokes.some((s) => s.dash)).toBe(true) // back half of the equator
    expect(d(run('solid cone S O 2\nA = (2,0,0)').model, 'O', 'A')).toBe(2)
  })
})

describe('geo drawing', () => {
  const tri = `A (0, 0)\nB (4, 0)\nC (0, 3)\nH = foot A B C`
  it('right triangle with altitude and right-angle marks', () => {
    const r = run(`${tri}\nseg A B C A\nseg A H dash\nright B A C\nright A H B\nangle A C B 2\ntick A B 2\ncaption Hình tam giác`)
    expect(r.issues).toEqual([])
    const sc = layout(r.model)
    expect(sc.fills).toHaveLength(0)
    expect(sc.strokes.filter((s) => s.dash)).toHaveLength(1)
    expect(sc.dots).toHaveLength(4)
  })
  it('circumcircle and circle by radius / through a point', () => {
    const r = run(`${tri}\nO = circum A B C\ncircle A B C\ncircle O A thick\ncircle O 2 dash`)
    expect(r.issues).toEqual([])
    const circles = r.model.items.filter((i) => i.t === 'circle')
    expect(circles.map((c) => (c.t === 'circle' ? +c.r.toFixed(3) : 0))).toEqual([2.5, 2.5, 2])
    const sc = layout(r.model)
    const xs = sc.strokes.flatMap((s) => s.pts.map((p) => p[0]))
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(sc.vb[0])
    expect(Math.max(...xs)).toBeLessThanOrEqual(sc.vb[0] + sc.vb[2])
  })
  it('line, ray, poly flags, hide, axes, nodot', () => {
    const r = parse(`${tri}\nline A B\nray A C dash\npoly A B C fill=mark accent\nhide H\naxes`.split('\n'), { nodot: true }, 0)
    expect(r.issues).toEqual([])
    const sc = layout(r.model)
    expect(sc.fills[0].mark).toBe(true)
    expect(sc.dots).toHaveLength(0)
    expect(sc.labels.map((l) => l.parts[0].t).sort()).toEqual(['A', 'B', 'C', 'x', 'y'])
    expect(sc.strokes.some((s) => s.accent)).toBe(true)
  })
  it('warns when 2D and 3D mix', () => {
    const r = run(`A (0,0)\nB (1,0,1)`)
    expect(r.issues).toHaveLength(1)
    expect(r.issues[0].line).toBe(10)
    expect(r.model.is3d).toBe(true)
  })
  it('subscript labels and unicode names', () => {
    const sc = layout(run(`A_1 (0,0)\nB' (1,1)\nĐ (2,0)`).model)
    expect(sc.labels[0].parts).toEqual([{ t: 'A' }, { t: '1', sub: true }])
    expect(sc.labels[1].parts).toEqual([{ t: "B'" }])
    expect(sc.labels[2].parts[0].t).toBe('Đ')
  })
  it('flags and comments', () => {
    const r = run(`A (0,0) // gốc\nB (1,0)\nseg A B thick accent // nét đậm\ncaption Hình // không bỏ`)
    expect(r.issues).toEqual([])
    expect(r.model.caption).toBe('Hình // không bỏ')
    const it = r.model.items[0]
    expect(it.f).toEqual({ thick: true, accent: true })
  })
  it('never throws on garbage and handles empty input', () => {
    for (const src of ['', '::: x', 'solid', 'circle', 'seg', 'A = ', '(((', 'A (1', 'angle A B']) {
      const r = run(src)
      expect(() => layout(r.model)).not.toThrow()
    }
    expect(run('').issues).toHaveLength(1)
  })
  it('fits long messy figures: 40 points', () => {
    const src = Array.from({ length: 40 }, (_, i) => `P${i} (${Math.cos(i) * 5}, ${Math.sin(i) * 5})`).join('\n') + '\nseg ' + Array.from({ length: 40 }, (_, i) => `P${i}`).join(' ')
    const sc = layout(run(src).model)
    expect(sc.labels).toHaveLength(40)
    expect(sc.vb[2]).toBeGreaterThan(0)
  })
})
