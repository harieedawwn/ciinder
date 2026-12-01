import { describe, expect, it } from 'vitest'
import { cellTex, parse, splitCells } from './bbt'

const run = (s: string) => parse(s.trim().split('\n'), {}, 10)

describe('bbt', () => {
  it('parses the spec example (2n-3 sign cells)', () => {
    const { model, issues } = run(`x: -inf, -1, 1, +inf
y': +, 0, -, 0, +
y: -inf, 3, -1, +inf`)
    expect(issues).toEqual([])
    expect(model.n).toBe(4)
    expect(model.xs[0]).toBe('$-\\infty$')
    const s = model.rows[0]
    expect(s).toMatchObject({ kind: 'sign', ints: ['+', '−', '+'], pts: ['', '0', '0', ''] })
    const f = model.rows[1]
    if (f.kind !== 'fn') throw new Error('fn')
    expect(f.dirs).toEqual(['up', 'down', 'up'])
    expect(f.vals.map((v) => v.lp)).toEqual(['bot', 'top', 'bot', 'top'])
  })
  it('accepts 2n-1 cells and | separators', () => {
    const { model, issues } = run(`x: -inf | 0 | +inf
y': | - | 0 | + |
y: +inf | 1 | +inf`)
    expect(issues).toEqual([])
    expect(model.rows[0]).toMatchObject({ ints: ['−', '+'], pts: ['', '0', ''] })
  })
  it('handles || asymptote with two limits and decimal commas', () => {
    const { model, issues } = run(`x: -inf, 1, +inf
y': -, ||, -
y: 2, -inf || +inf, 2,5`)
    expect(issues).toEqual([])
    expect(model.und).toEqual([false, true, false])
    const f = model.rows[1]
    if (f.kind !== 'fn') throw new Error('fn')
    expect(f.vals[1]).toMatchObject({ l: '$-\\infty$', r: '$+\\infty$', lp: 'bot', rp: 'top' })
    expect(f.vals[2].l).toBe('$2,5$')
  })
  it('sign-only table with several rows', () => {
    const { model } = run(`x: -inf, 1, 2, +inf
x-1: -, 0, +, 0, +
x-2: -, ||, -, 0, +`)
    expect(model.rows.map((r) => r.kind)).toEqual(['sign', 'sign'])
  })
  it('splits and normalises cells; reports bad counts with line', () => {
    expect(splitCells('1,5, 2')).toEqual(['1,5', '2'])
    expect(cellTex('inf')).toBe('$+\\infty$')
    expect(cellTex('\\frac{1}{2}')).toBe('$\\frac{1}{2}$')
    const { issues } = run('x: 0, 1, 2\ny\': +\ny: 1, 2, 3')
    expect(issues[0].line).toBe(11)
  })
})
