import { describe, expect, it } from 'vitest'
import { studyOrder } from './attempt'
import { isMindCard, mindCards, withMindCards } from './mindcards'
import { parse } from './parse'

const SRC = `# T

## Sinh học

--- mindmap
Tế bào
- Nhân: chứa DNA
- Ti thể: sản xuất ATP
  - Màng trong: gấp nếp thành mào
- Không có chi tiết

--- flash
Mặt trước
>>>
Mặt sau
`

describe('mind cards', () => {
  const { set } = parse(SRC)
  it('builds a card per Label: detail node with breadcrumb front', () => {
    const cards = mindCards(set)
    expect(cards.map((c) => c.prompt)).toEqual(['Tế bào › Nhân', 'Tế bào › Ti thể', 'Tế bào › Ti thể › Màng trong'])
    expect(cards[0].back).toBe('chứa DNA')
    expect(cards.every((c) => isMindCard(c.id))).toBe(true)
  })
  it('ids are stable and joinable to study order', () => {
    const a = mindCards(set).map((c) => c.id)
    expect(mindCards(parse(SRC).set).map((c) => c.id)).toEqual(a)
    const aug = withMindCards(set)
    expect(studyOrder(aug, {}).length).toBe(4)
  })
})
