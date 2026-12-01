import { describe, expect, it } from 'vitest'
import { groupTray, isAnswered, matchRights, orderStart, studyOrder } from './attempt'
import { gradeItem } from './grade'
import { cleanPart, parse } from './parse'
import type { GroupItem, MatchItem, OrderItem, SpotItem } from './types'

const SRC = `# T

--- match
Nối
A :: 1
B :: 2
:: 3

--- match shuffle=no
Nối
A :: 1
B :: 2

--- order
Xếp
- a
- b
- c

--- group
Nhóm
[X]
- x1
- x2
[Y]
- y1

--- flash
Mặt trước
>>>
Mặt sau
`
const items = parse(SRC).set.items
const [match, matchFixed, order, group] = items as [MatchItem, MatchItem, OrderItem, GroupItem]

describe('interactive kinds', () => {
  it('match rights include distractors and keep order with shuffle=no', () => {
    expect(matchRights(match, 7).slice().sort()).toEqual(['1', '2', '3'])
    expect(matchRights(match, 7)).toEqual(matchRights(match, 7))
    expect(matchRights(matchFixed, 7)).toEqual(['1', '2'])
  })

  it('order start is a non-identity permutation', () => {
    for (let seed = 0; seed < 50; seed++) {
      const seq = orderStart(order, seed)
      expect(seq.slice().sort()).toEqual([0, 1, 2])
      expect(seq).not.toEqual([0, 1, 2])
    }
  })

  it('group tray holds every item once', () => {
    const tray = groupTray(group, 3)
    expect(tray.map(([g, i]) => `${g}:${i}`).sort()).toEqual(['0:0', '0:1', '1:0'])
  })

  it('flash answers count as answered but are never scored', () => {
    const flash = items[4]
    expect(flash.kind).toBe('flash')
    expect(isAnswered({ kind: 'flash', rating: 'known' })).toBe(true)
    expect(gradeItem(flash, { kind: 'flash', rating: 'known' })).toBeNull()
  })
})

describe('study session', () => {
  const set = parse(`# S

--- essay
E1
>>>
Đáp án [[một]]

--- mcq
Q
+ a
- b

--- flash
F1
>>>
B1

--- essay
E2
>>>
Đáp án [[hai]]
`).set
  const [e1, , f1, e2] = set.items.map((it) => it.id)

  it('plays only essay + flash, not-yet-mastered first', () => {
    expect(studyOrder(set, {})).toEqual([e1, f1, e2])
    expect(studyOrder(set, { [e1]: 'known', [f1]: 'partial', [e2]: 'again' })).toEqual([e2, f1, e1])
    expect(studyOrder(set, { [e1]: 'again' })).toEqual([f1, e2, e1])
  })

  it('essay ratings count as answered, never scored', () => {
    expect(isAnswered({ kind: 'essay', rating: 'partial' })).toBe(true)
    expect(gradeItem(set.items[0], { kind: 'essay', rating: 'known' })).toBeNull()
  })
})

describe('spot', () => {
  const EN = `--- spot
Tìm phần **sai** trong câu sau.
My brother {has been} {!work => working} {for} this company {since} 2015.
?? Sau *has been* dùng V-ing.

--- spot
Lời giải sau sai ở bước nào?
{Bước 1: $x^2 - 5x + 6 = 0$}
{Bước 2: $\\Delta = 25 - 24 = 1$}
{!Bước 3: $x = \\dfrac{5 \\pm 1}{4}$ => $x = \\dfrac{5 \\pm 1}{2}$}
{Bước 4: Vậy $x = 2$ hoặc $x = 3$}
`
  const { set, issues } = parse(EN)
  const [a, b] = set.items as SpotItem[]

  it('parses inline segments with correction', () => {
    expect(issues.filter((i) => i.code.startsWith('E_'))).toEqual([])
    expect(a.segments.map((s) => s.text)).toEqual(['has been', 'work', 'for', 'since'])
    expect(a.segments[1]).toEqual({ text: 'work', wrong: true, fix: 'working' })
    expect(a.lines).toBe(false)
    expect(a.multi).toBe(false)
    expect(a.explain).toContain('V-ing')
  })

  it('parses line-mode segments and keeps math braces intact', () => {
    expect(b.lines).toBe(true)
    expect(b.segments).toHaveLength(4)
    expect(b.segments[2].wrong).toBe(true)
    expect(b.segments[2].text).toBe('Bước 3: $x = \\dfrac{5 \\pm 1}{4}$')
    expect(b.segments[2].fix).toBe('$x = \\dfrac{5 \\pm 1}{2}$')
  })

  it('grades single and multi', () => {
    expect(gradeItem(a, { kind: 'spot', picks: [1] })).toBe(1)
    expect(gradeItem(a, { kind: 'spot', picks: [0] })).toBe(0)
    expect(gradeItem(a, { kind: 'spot', picks: [0, 1] })).toBe(0)
    const m = parse('--- spot multi\nQ\n{!a} {!b} {c}\n').set.items[0] as SpotItem
    expect(m.multi).toBe(true)
    expect(gradeItem(m, { kind: 'spot', picks: [0] })).toBe(0.5)
    expect(gradeItem(m, { kind: 'spot', picks: [0, 1] })).toBe(1)
    expect(gradeItem(m, { kind: 'spot', picks: [0, 2] })).toBe(0)
    expect(isAnswered({ kind: 'spot', picks: [] })).toBe(false)
  })

  it('needs 2+ segments and one wrong', () => {
    expect(parse('--- spot\nQ {a} {b}\n').issues.map((i) => i.code)).toContain('E_SPOT_SEGMENTS')
    expect(parse('--- spot\nQ {!a}\n').issues.map((i) => i.code)).toContain('E_SPOT_SEGMENTS')
    expect(parse('--- tim-loi\nQ {!a} {b}\n').issues.map((i) => i.code)).not.toContain('E_SPOT_SEGMENTS')
  })
})

describe('multi-part paste', () => {
  const FULL = `# Bộ A
@desc: mô tả

## Phần 1

--- mcq
Q1
+ a
- b

--- mcq
Q2
+ a
- b

## Phần 2

--- mcq
Q3
+ a
- b
`
  const p1 = `# Bộ A
@desc: mô tả

## Phần 1

--- mcq
Q1
+ a
- b
`
  const p2 = `# Bộ A
@desc: mô tả

--- mcq
Q2
+ a
- b
`
  const p3 = `## Phần 2

--- mcq
Q3
+ a
- b
`
  it('three parts parse like the whole', () => {
    const whole = parse(FULL).set
    const r = parse([p1, p2, p3].map((p) => cleanPart(p)).join('\n\n'))
    expect(r.set.items.map((i) => i.prompt)).toEqual(whole.items.map((i) => i.prompt))
    expect(r.set.sections.map((s) => s.title)).toEqual(whole.sections.map((s) => s.title))
    expect(r.set.items.map((i) => i.sectionId)).toEqual(whole.items.map((i) => i.sectionId))
    expect(r.set.title).toBe('Bộ A')
    expect(r.issues.some((i) => i.code === 'W_DUP_TITLE')).toBe(true)
    expect(r.issues.some((i) => i.code.startsWith('E_'))).toBe(false)
  })

  it('a repeated title never leaks into the previous question', () => {
    const r = parse(FULL.replace('--- mcq\nQ2', '# Bộ A\n--- mcq\nQ2'))
    expect(r.set.items[0].prompt).toBe('Q1')
  })

  it('fenced continuation with chatter is cleaned', () => {
    expect(cleanPart('Đây là phần 2:\n```\n--- mcq\nQ\n+ a\n- b\n```\nHết')).toBe('--- mcq\nQ\n+ a\n- b')
  })
})
