import { describe, expect, it } from 'vitest'
import { parse, splitChain } from './flow'
import { layoutFlow, ranksOf } from './flowLayout'

const run = (s: string) => parse(s.trim().split('\n'), {}, 10)

describe('flow', () => {
  it('parses the spec example', () => {
    const { model, issues } = run('Tinh bột -[enzim]-> Glucozơ -[lên men]-> Etanol\nEtanol -> Axit axetic')
    expect(issues).toEqual([])
    expect(model.nodes.map((n) => n.text)).toEqual(['Tinh bột', 'Glucozơ', 'Etanol', 'Axit axetic'])
    expect(model.edges).toEqual([
      { from: 0, to: 1, label: 'enzim' },
      { from: 1, to: 2, label: 'lên men' },
      { from: 2, to: 3, label: '' },
    ])
  })
  it('accepts → and => and keeps arrows inside math', () => {
    expect(splitChain('A → B => C').parts).toEqual(['A', 'B', 'C'])
    expect(splitChain('$A -> B$ -> \\ce{C -> D}').parts).toEqual(['$A -> B$', '\\ce{C -> D}'])
  })
  it('ranks by longest path and curves back edges (cycles)', () => {
    const { model } = run('A -> B -> C\nA -> C\nC -> A')
    const { rank, back } = ranksOf(model)
    expect(rank).toEqual([0, 1, 2])
    expect([...back]).toEqual([3])
    for (const dir of ['TB', 'LR'] as const) {
      const sc = layoutFlow(model, dir)
      expect(JSON.stringify(sc)).not.toContain('NaN')
      expect(sc.edges.filter((e) => e.back)).toHaveLength(1)
    }
  })
  it('reports bad lines with their line number and survives empty input', () => {
    const { issues } = run('A -> B\nA ->\nloose')
    expect(issues.map((i) => i.line)).toEqual([11, 12])
    expect(layoutFlow(run('').model, 'TB').nodes).toEqual([])
  })
  it('keeps same-rank siblings apart', () => {
    const sc = layoutFlow(run('A -> B\nA -> C').model, 'TB')
    const [, b, c] = sc.nodes
    expect(b.y).toBe(c.y)
    expect(Math.abs(b.x - c.x)).toBeGreaterThanOrEqual(b.w)
  })
})
