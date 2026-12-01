import { describe, expect, it } from 'vitest'
import { chartNum, parse, splitChartCells } from './chart'
import { fmtVN, layoutChart } from './chartLayout'

const run = (src: string, attrs: Record<string, string | true> = { bar: true }) => parse(src.trim().split('\n'), attrs, 10)

const SPEC = `title: Diện tích và sản lượng lúa
unit: nghìn ha | triệu tấn
cols: 2010 | 2015 | 2020 | 2022
Diện tích: 7489 | 7828 | 7279 | 7108
Sản lượng: 40,0 | 45,1 | 42,8 | 42,7 | line right`

describe('chart', () => {
  it('parses the spec combo example', () => {
    const { model, issues } = run(SPEC)
    expect(issues).toEqual([])
    expect(model.units).toEqual(['nghìn ha', 'triệu tấn'])
    expect(model.series[1]).toMatchObject({ name: 'Sản lượng', line: true, right: true })
    expect(model.series[1].vals).toEqual([40, 45.1, 42.8, 42.7])
    const sc = layoutChart(model)
    expect(sc.rects).toHaveLength(4)
    expect(sc.shapes).toHaveLength(1)
    // right axis labels exist (start-anchored texts at the right edge)
    expect(sc.texts.some((t) => t.a === 'start' && t.t === '50')).toBe(true)
    expect(sc.texts.some((t) => t.t === '7 500' || t.t === '8 000')).toBe(true)
  })
  it('splits cells and numbers with Vietnamese decimals', () => {
    expect(splitChartCells('40,0 | 45,1')).toEqual(['40,0', '45,1'])
    expect(splitChartCells('1; 2; 3')).toEqual(['1', '2', '3'])
    expect(splitChartCells('1, 2, 3')).toEqual(['1', '2', '3'])
    expect(splitChartCells('40,0')).toEqual(['40,0'])
    expect(chartNum('42,8')).toBe(42.8)
    expect(chartNum('abc')).toBeNull()
    expect(fmtVN(7489)).toBe('7 489')
    expect(fmtVN(42.8)).toBe('42,8')
  })
  it('warns on thousand dots, bad cells and count mismatch with line numbers', () => {
    const { issues } = run('cols: a | b\nX: 7.489 | 2\nY: 1 | x\nZ: 1')
    expect(issues.map((i) => i.line)).toEqual([11, 12, 13])
  })
  it('lays out every type without NaN', () => {
    const body = 'cols: A | B | C\nS1: 10 | 20 | 30\nS2: 5 | 15 | 25'
    for (const t of ['bar', 'stacked', 'percent', 'hbar', 'line', 'area', 'pie']) {
      const sc = layoutChart(run(body, { [t]: true, values: true }).model)
      const all = JSON.stringify(sc)
      expect(all).not.toContain('NaN')
      expect(sc.rects.length + sc.shapes.length).toBeGreaterThan(0)
    }
  })
  it('percent bars fill 100% and pie makes one pie per row', () => {
    const sc = layoutChart(run('cols: A | B\nS1: 1 | 3\nS2: 2 | 2', { percent: true }).model)
    expect(sc.texts.some((t) => t.t === '100')).toBe(true)
    const p = layoutChart(run('cols: A | B\nS1: 1 | 3\nS2: 2 | 2', { pie: true }).model)
    expect(p.shapes).toHaveLength(4)
    expect(p.texts.filter((t) => t.cls === 'cat').map((t) => t.t)).toEqual(['S1', 'S2'])
  })
  it('does not throw on empty input', () => {
    expect(() => layoutChart(run('').model)).not.toThrow()
  })
})
