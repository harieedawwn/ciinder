import { describe, expect, it } from 'vitest'
import { compileExpr, constExpr } from './expr'
import { parse } from './plot'
import { fmtNum, layoutPlot, sampleCurve, ticks } from './plotLayout'

const ev = (s: string, x = 2, v = ['x']) => compileExpr(s, v).fn!(x)
const run = (src: string) => parse(src.trim().split('\n'), {}, 10)

const SPEC = `y = x^3 - 3x + 1
y = 2x - 1 dash
x: -3 .. 3
y: -2 .. 4
point (1, -1) "CT" proj
point (-1, 3) "CĐ" proj
asym x = 2`

describe('expr', () => {
  it('handles precedence, implicit multiplication and unary minus', () => {
    expect(ev('2x+1')).toBe(5)
    expect(ev('-x^2')).toBe(-4)
    expect(ev('3(x+1)')).toBe(9)
    expect(ev('x(x-1)')).toBe(2)
    expect(ev('2sin(0)')).toBe(0)
    expect(ev('2^-x')).toBe(0.25)
    expect(ev('x²+x³')).toBe(12)
    expect(ev('1,5x')).toBe(3)
    expect(ev('log(2, x)', 8)).toBeCloseTo(3)
    expect(ev('log(x)', 100)).toBeCloseTo(2)
    expect(ev('sinx', Math.PI / 2)).toBeCloseTo(1)
    expect(ev('pi x')).toBeCloseTo(2 * Math.PI)
  })
  it('tolerates LaTeX', () => {
    expect(ev('\\dfrac{1}{x}')).toBe(0.5)
    expect(ev('\\frac{x+1}{x-1}', 3)).toBe(2)
    expect(ev('\\sqrt{x+2}')).toBe(2)
    expect(ev('\\sqrt[3]{x}', -8)).toBeCloseTo(-2)
    expect(ev('\\left(x+1\\right)\\cdot 2')).toBe(6)
    expect(ev('\\sin x + \\ln e')).toBeCloseTo(Math.sin(2) + 1)
    expect(ev('e^{x}')).toBeCloseTo(Math.E ** 2)
  })
  it('uses another variable and reports errors without throwing', () => {
    expect(ev('5cos(2t)', 0, ['t'])).toBe(5)
    expect(compileExpr('2x+').error).toBeTruthy()
    expect(compileExpr('foo(x)').error).toBeTruthy()
    expect(compileExpr('1 2 )').error).toBeTruthy()
    expect(constExpr('pi/2')).toBeCloseTo(Math.PI / 2)
    expect(constExpr('-1,5')).toBe(-1.5)
    expect(constExpr('x')).toBeNull()
  })
})

describe('plot parse', () => {
  it('parses the spec example', () => {
    const { model, issues } = run(SPEC)
    expect(issues).toEqual([])
    expect(model.curves.map((c) => [c.src, c.dash])).toEqual([['x^3 - 3x + 1', false], ['2x - 1', true]])
    expect(model.x).toEqual([-3, 3])
    expect(model.y).toEqual([-2, 4])
    expect(model.points).toEqual([{ x: 1, y: -1, label: 'CT', proj: true }, { x: -1, y: 3, label: 'CĐ', proj: true }])
    expect(model.asymX).toEqual([2])
  })
  it('reads domain, flags, axes, data, Vietnamese decimals', () => {
    const { model, issues } = run(`axes t x
x = 5cos(2t) accent [0, 6]
t: 0 .. 6
data (0,0) (1,2) (2,4) line
point (1,5; 2,5) "M"
grid
caption Dao động`)
    expect(issues).toEqual([])
    expect([model.indep, model.dep, model.xlab]).toEqual(['t', 'x', 't'])
    expect(model.curves[0]).toMatchObject({ accent: true, domain: [0, 6] })
    expect(model.x).toEqual([0, 6])
    expect(model.data[0]).toEqual({ pts: [[0, 0], [1, 2], [2, 4]], line: true })
    expect(model.points[0]).toMatchObject({ x: 1.5, y: 2.5 })
    expect(model.grid).toBe(true)
    expect(model.caption).toBe('Dao động')
  })
  it('reports bad lines with absolute line numbers and keeps the rest', () => {
    const { model, issues } = run('y = x^2\ny = 2x +\nblah blah\npoint (a)')
    expect(model.curves).toHaveLength(1)
    expect(issues.map((i) => i.line).sort()).toEqual([11, 12, 13])
  })
})

describe('plot sampling', () => {
  it('breaks (2x+1)/(x-1) at x = 1', () => {
    const lines = sampleCurve((x) => (2 * x + 1) / (x - 1), -5, 5, -10, 10)
    expect(lines.length).toBeGreaterThanOrEqual(2)
    for (const l of lines) expect(l.every((p) => p[0] < 1) || l.every((p) => p[0] > 1)).toBe(true)
  })
  it('breaks LaTeX 1/x at 0 and tan at poles', () => {
    const f = compileExpr('\\dfrac{1}{x}').fn!
    for (const l of sampleCurve(f, -5, 5, -6, 6)) expect(l.every((p) => p[0] < 0) || l.every((p) => p[0] > 0)).toBe(true)
    expect(sampleCurve(Math.tan, -3, 3, -5, 5).length).toBeGreaterThanOrEqual(3)
  })
  it('keeps a smooth curve in one piece and clips to y range', () => {
    expect(sampleCurve((x) => x * x, -2, 2, -1, 5)).toHaveLength(1)
    for (const l of sampleCurve((x) => x ** 3, -3, 3, -2, 4)) for (const p of l) expect(p[1] >= -2 - 1e-9 && p[1] <= 4 + 1e-9).toBe(true)
  })
  it('lays out the spec example and the axes labels with decimal commas', () => {
    const sc = layoutPlot(run(SPEC).model)
    expect(sc.curves).toHaveLength(2)
    expect(sc.dots).toHaveLength(2)
    expect(sc.proj).toHaveLength(2)
    expect(sc.texts.some((t) => t.t === 'CĐ')).toBe(true)
    expect(fmtNum(0.5)).toBe('0,5')
    expect(ticks(-1, 1)).toContain(0.2)
    const hyper = layoutPlot(run('y = (2x+1)/(x-1)\nasym x = 1\nasym y = 2').model)
    expect(hyper.curves[0].d.split('M').length - 1).toBeGreaterThanOrEqual(2)
    expect(hyper.curves[0].d).not.toContain('NaN')
  })
})
