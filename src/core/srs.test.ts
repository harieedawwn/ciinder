import { describe, expect, it } from 'vitest'
import { applyScore, dueIds, dueOn, indexEntry, recordScores, type SrsMap } from './srs'

const D = 20_000

describe('applyScore', () => {
  it('right answers climb the boxes with growing intervals', () => {
    let e = applyScore(undefined, 1, D)
    expect(e).toEqual({ box: 1, due: D + 1, lapses: 0 })
    e = applyScore(e, 1, D + 1)
    expect(e).toEqual({ box: 2, due: D + 4, lapses: 0 })
    for (let i = 0; i < 6; i++) e = applyScore(e, 1, D + 10)
    expect(e.box).toBe(5)
    expect(e.due).toBe(D + 10 + 30)
  })

  it('wrong answer drops to box 1 and counts a lapse', () => {
    const e = applyScore({ box: 4, due: D, lapses: 1 }, 0, D)
    expect(e).toEqual({ box: 1, due: D + 1, lapses: 2 })
  })

  it('partial score keeps the box (min 1)', () => {
    expect(applyScore({ box: 3, due: D, lapses: 0 }, 0.5, D).box).toBe(3)
    expect(applyScore(undefined, 0.5, D).box).toBe(1)
  })

  it('wrong then right moves 1 → 2', () => {
    let e = applyScore(undefined, 0, D)
    expect(e.box).toBe(1)
    e = applyScore(e, 1, D + 1)
    expect(e).toEqual({ box: 2, due: D + 4, lapses: 1 })
  })
})

describe('due list and index', () => {
  const srs: SrsMap = {
    a: { box: 1, due: D - 2, lapses: 0 },
    b: { box: 2, due: D, lapses: 0 },
    c: { box: 3, due: D + 3, lapses: 0 },
    d: { box: 1, due: D - 5, lapses: 0 },
    gone: { box: 1, due: D - 9, lapses: 0 },
  }
  const known = new Set(['a', 'b', 'c', 'd'])

  it('lists oldest due first, skipping unknown ids and limiting', () => {
    expect(dueIds(srs, D, known)).toEqual(['d', 'a', 'b'])
    expect(dueIds(srs, D, known, 2)).toEqual(['d', 'a'])
  })

  it('index counts stay right as days pass', () => {
    const idx = indexEntry(srs, D, known)
    expect(idx).toMatchObject({ due: 3, next: D + 3, day: D })
    expect(dueOn(idx, D)).toBe(3)
    expect(dueOn(idx, D + 3)).toBe(4)
  })

  it('recordScores updates a copy', () => {
    const next = recordScores(srs, { a: 1, z: 0 }, D)
    expect(next.a.box).toBe(2)
    expect(next.z.box).toBe(1)
    expect(srs.a.box).toBe(1)
  })
})
