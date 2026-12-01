import { describe, expect, it } from 'vitest'
import sample from '../../public/samples/vat-li-11-song-co.txt?raw'
import { parse } from './parse'

describe('sample set', () => {
  it('parses with zero issues and uses every kind and embed', () => {
    const { set, issues } = parse(sample)
    expect(issues.map((i) => `${i.code}@${i.line}`)).toEqual([])
    expect(new Set(set.items.map((i) => i.kind)).size).toBe(11)
    expect(sample).toContain('--- mindmap')
    for (const e of ['geo', 'plot', 'bbt', 'chart', 'timeline', 'flow']) expect(sample).toContain(`::: ${e}`)
    expect(set.items.length).toBeGreaterThanOrEqual(20)
  })
})
