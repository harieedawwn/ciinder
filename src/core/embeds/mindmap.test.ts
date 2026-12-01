import { describe, expect, it } from 'vitest'
import { cardsFromMindmap, parse, type MindNode } from './mindmap'
import { layoutTree, type LayoutNode, type Size } from './mindmapLayout'

const SPEC = `Bài 8: Mô tả sóng
- Khái niệm và phân loại
  - Sóng ngang: phần tử dao động ==vuông góc== với phương truyền sóng
  - Sóng dọc: phần tử dao động trùng với phương truyền sóng
- Các đại lượng đặc trưng
  - Bước sóng $\\lambda$
    - Định nghĩa: quãng đường sóng truyền trong một chu kì
    - Công thức: $\\lambda = vT = \\dfrac{v}{f}$
  - Tần số $f$: $f = \\dfrac{1}{T}$, đơn vị Hz`.split('\n')

const shape = (n: MindNode): unknown => (n.children.length ? [n.label ?? n.text, n.children.map(shape)] : n.label ?? n.text)

describe('mindmap parse', () => {
  it('parses the spec example', () => {
    const { model, issues } = parse(SPEC, {}, 10)
    expect(issues).toEqual([])
    expect(model.count).toBe(9)
    expect(model.root.text).toBe('Bài 8: Mô tả sóng')
    expect(model.root.label).toBeUndefined()
    const [a, b] = model.root.children
    expect(a.children.map((c) => c.label)).toEqual(['Sóng ngang', 'Sóng dọc'])
    expect(b.children[0].text).toBe('Bước sóng $\\lambda$')
    expect(b.children[0].children[1]).toMatchObject({ label: 'Công thức', detail: '$\\lambda = vT = \\dfrac{v}{f}$', line: 17, depth: 3 })
    // `$` in the label → no split
    expect(b.children[1].label).toBeUndefined()
    expect(b.children[1].id).toBe('0.1.1')
  })

  it('accepts 4-space, tab, uneven indents and other markers', () => {
    const four = parse(['R', '* a', '    1. b', '\t\t• c', '+ d'], {}, 1).model
    expect(shape(four.root)).toEqual(['R', [['a', [['b', ['c']]]], 'd']])
    const uneven = parse(['R', '- a', '      - b', '   - c', '- d'], {}, 1)
    expect(shape(uneven.model.root)).toEqual(['R', [['a', ['b', 'c']], 'd']])
    expect(uneven.issues.map((i) => [i.code, i.line])).toEqual([['W_EMBED_BODY', 4]])
  })

  it('uses headings as depth 1–3 and a lone # as the root', () => {
    const m = parse(['# Gốc', '## A', '- a1', '### B', 'B text', '## C'], {}, 1).model
    expect(shape(m.root)).toEqual(['Gốc', [['A', ['a1', 'B B text']], 'C']])
  })

  it('no root line → default; wrapped lines continue the node; stray lines warn', () => {
    const { model, issues } = parse(['- a', '  still a', 'stray', '- b'], {}, 5)
    expect(model.root.text).toBe('Sơ đồ')
    expect(model.root.children.map((c) => c.text)).toEqual(['a still a', 'stray', 'b'])
    expect(issues[0]).toMatchObject({ code: 'W_EMBED_BODY', line: 7 })
  })

  it('never throws on junk', () => {
    for (const junk of [[], [''], ['- '], ['::', '-', '   -'], ['\t', '1)', '# ']]) expect(() => parse(junk, {}, 0)).not.toThrow()
  })

  it('makes cards from Label: detail nodes', () => {
    const cards = cardsFromMindmap(parse(SPEC, {}, 1).model)
    expect(cards.map((c) => c.front)).toEqual([
      'Bài 8: Mô tả sóng › Khái niệm và phân loại › Sóng ngang',
      'Bài 8: Mô tả sóng › Khái niệm và phân loại › Sóng dọc',
      'Bài 8: Mô tả sóng › Các đại lượng đặc trưng › Bước sóng $\\lambda$ › Định nghĩa',
      'Bài 8: Mô tả sóng › Các đại lượng đặc trưng › Bước sóng $\\lambda$ › Công thức',
    ])
    expect(cards[3].back).toBe('$\\lambda = vT = \\dfrac{v}{f}$')
  })

  it('does not split long labels', () => {
    const m = parse(['R', '- một hai ba bốn năm sáu bảy tám: chín'], {}, 1).model
    expect(m.root.children[0].label).toBeUndefined()
  })
})

describe('layoutTree', () => {
  const tree = (id: string, ...children: LayoutNode[]): LayoutNode => ({ id, children })
  it('stacks leaves and centres parents', () => {
    const t = tree('r', tree('a', tree('a1'), tree('a2')), tree('b'))
    const sizes = new Map<string, Size>([
      ['r', { w: 100, h: 40 }], ['a', { w: 80, h: 30 }], ['a1', { w: 50, h: 20 }], ['a2', { w: 50, h: 20 }], ['b', { w: 60, h: 30 }],
    ])
    const L = layoutTree(t, sizes, { colGap: 50, rowGap: 10 })
    const at = Object.fromEntries(L.nodes.map((n) => [n.id, n]))
    expect(at.a.x).toBe(150)
    expect(at.a1.x).toBe(280)
    expect([at.a1.y, at.a2.y]).toEqual([0, 30])
    expect(at.a.y + 15).toBe(25) // centred on a1/a2 centres (10, 40)
    expect(at.b.y).toBeGreaterThanOrEqual(at.a2.y + 20 + 10)
    expect(at.r.y + 20).toBeCloseTo((at.a.y + 15 + at.b.y + 15) / 2)
    expect(L.height).toBe(at.b.y + 30)
    expect(L.width).toBe(330)
    expect(L.edges).toHaveLength(4)
  })

  it('never overlaps nodes in a column, even with a tall parent', () => {
    const t = tree('r', tree('a', tree('x')), tree('b', tree('y')))
    const sizes = new Map<string, Size>([['a', { w: 50, h: 200 }], ['b', { w: 50, h: 200 }]])
    const L = layoutTree(t, sizes)
    const a = L.nodes.find((n) => n.id === 'a')!
    const b = L.nodes.find((n) => n.id === 'b')!
    expect(b.y).toBeGreaterThanOrEqual(a.y + a.h)
    expect(Math.min(...L.nodes.map((n) => n.y))).toBeGreaterThanOrEqual(0)
    expect(L.height).toBeGreaterThanOrEqual(b.y + b.h)
  })
})
