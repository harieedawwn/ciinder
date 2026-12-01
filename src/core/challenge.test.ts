import { describe, expect, it } from 'vitest'
import { cardQueue, itemScores, pairRounds, pairSources, quickCards, speedPoints } from './challenge'
import { parse } from './parse'

const SRC = `# Bộ thử

--- mcq
Thủ đô của Việt Nam là gì?
- Huế
+ Hà Nội
- Đà Nẵng

--- tf
Chọn đúng sai
+ Nước sôi ở 100°C
- Trái đất phẳng

--- match
Nối
Hà Nội :: Thủ đô
Huế :: Cố đô
Đà Nẵng :: Thành phố biển

--- flash
Nước
>>>
H2O

--- flash
Muối
>>>
NaCl
`

describe('challenge core', () => {
  const set = parse(SRC).set
  it('builds one-tap cards (tf statements one by one)', () => {
    const cards = quickCards(set, 1)
    expect(cards.map((c) => c.kind).sort()).toEqual(['mcq', 'tf', 'tf'])
    const mcq = cards.find((c) => c.kind === 'mcq')!
    expect(mcq.options[mcq.correct]).toBe('Hà Nội')
    const tf = cards.filter((c) => c.kind === 'tf')
    expect(tf.map((c) => c.options[c.correct])).toEqual(['Đúng', 'Sai'])
  })
  it('queue reshuffles forever without immediate repeats', () => {
    const cards = quickCards(set, 1)
    const q = cardQueue(cards, 5)
    const keys = Array.from({ length: 30 }, () => q.next().value!.key)
    for (let i = 1; i < keys.length; i++) expect(keys[i]).not.toBe(keys[i - 1])
    expect(new Set(keys).size).toBe(cards.length)
  })
  it('doubles points from a streak of 3', () => {
    expect([1, 2, 3, 9].map(speedPoints)).toEqual([1, 1, 2, 2])
  })
  it('collects pairs from match and short flash cards, hides with < 4', () => {
    const p = pairSources(set)
    expect(p).toHaveLength(5)
    expect(pairRounds(p, 3)).toHaveLength(1)
    expect(pairRounds(p.slice(0, 3), 3)).toEqual([])
  })
  it('makes up to 3 rounds of 6 pairs', () => {
    const many = Array.from({ length: 40 }, (_, i) => ({ a: `a${i}`, b: `b${i}` }))
    const rounds = pairRounds(many, 9)
    expect(rounds).toHaveLength(3)
    for (const r of rounds) {
      expect(r).toHaveLength(12)
      for (const t of r) expect(r.filter((x) => x.pair === t.pair)).toHaveLength(2)
    }
  })
  it('averages scores per item', () => {
    expect(itemScores([{ itemId: 'a', ok: true }, { itemId: 'a', ok: false }, { itemId: 'b', ok: true }])).toEqual({ a: 0.5, b: 1 })
  })
})
