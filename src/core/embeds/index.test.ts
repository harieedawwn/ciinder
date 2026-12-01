import { describe, expect, it } from 'vitest'
import { hasErrors } from '../issues'
import { parse } from '../parse'
import type { McqItem, NoteItem } from '../types'
import { EMBEDS, findEmbeds, parseEmbed, resolveEmbed } from './index'
import type { MindmapModel } from './mindmap'

const codes = (src: string) => parse(src).issues.map((i) => [i.code, i.line])

describe('embed registry', () => {
  it('registers all 7 names with aliases, case-insensitive', () => {
    expect(EMBEDS.map((e) => e.name)).toEqual(['mindmap', 'geo', 'plot', 'bbt', 'chart', 'timeline', 'flow'])
    expect(resolveEmbed('So-Do-Tu-Duy')).toBe('mindmap')
    expect(resolveEmbed('bang-xet-dau')).toBe('bbt')
    expect(resolveEmbed('nien-bieu')).toBe('timeline')
    expect(resolveEmbed('python')).toBeNull()
  })
  it('unknown names keep the raw body; a bad body never throws', () => {
    expect(parseEmbed('python', ['y = x'], {}, 3)).toEqual({ model: { raw: 'y = x' }, issues: [] })
    for (const n of ['plot', 'bbt', 'chart', 'timeline', 'flow']) expect(() => parseEmbed(n, ['\u0000 ::: ->', '[[', '|||'], {}, 3)).not.toThrow()
  })
})

describe('embeds in documents', () => {
  const NOTE = ['## Sóng cơ', '--- note', 'Xem sơ đồ:', '::: mindmap', 'Bài 8', '- Sóng ngang: vuông góc', '  - chi tiết', ':::', 'Hết.'].join('\n')

  it('keeps embed text out of role parsing and stores the canonical form', () => {
    const { set, issues } = parse(NOTE)
    expect(issues).toEqual([])
    const note = set.items[0] as NoteItem
    expect(note.prompt).toBe('Xem sơ đồ:\n::: mindmap @5\nBài 8\n- Sóng ngang: vuông góc\n  - chi tiết\n:::\nHết.')
    const [sp] = findEmbeds(note.prompt)
    expect(sp).toMatchObject({ canonical: 'mindmap', line0: 5, closed: true })
    expect((parseEmbed('mindmap', sp.body, sp.attrs, sp.line0).model as MindmapModel).root.children[0].line).toBe(6)
  })

  it('mind map lines inside an mcq prompt are not options', () => {
    const src = '--- mcq\nDựa vào sơ đồ:\n::: mm\n- a\n- b\n:::\nChọn ý đúng.\n+ Đúng\n- Sai\n?? vì vậy'
    const { set, issues } = parse(src)
    expect(hasErrors(issues)).toBe(false)
    const q = set.items[0] as McqItem
    expect(q.options.map((o) => o.text)).toEqual(['Đúng', 'Sai'])
    expect(q.prompt).toContain('::: mindmap @4\n- a\n- b\n:::')
  })

  it('accepts an embed in the explanation (?? ::: name)', () => {
    const src = '--- mcq\nQ\n+ a\n- b\n?? Như hình:\n?? ::: geo\nA(0,0)\n- not an option\n:::'
    const q = parse(src).set.items[0] as McqItem
    expect(q.options).toHaveLength(2)
    expect(q.explain).toBe('Như hình:\n::: geo @7\nA(0,0)\n- not an option\n:::')
  })

  it('lenient: unclosed, fenced, unknown name, broken indent → warnings only', () => {
    const unclosed = '--- note\n::: mindmap\nR\n- a\n--- note\nx'
    expect(codes(unclosed)).toEqual([['W_EMBED_UNCLOSED', 2]])
    expect((parse(unclosed).set.items[0] as NoteItem).prompt).toBe('::: mindmap @3\nR\n- a\n:::')

    const fenced = '--- note\n```mindmap\nR\n- a\n```'
    expect(codes(fenced)).toEqual([['W_EMBED_FENCE', 2]])
    expect((parse(fenced).set.items[0] as NoteItem).prompt).toBe('::: mindmap @3\nR\n- a\n:::')

    expect(codes('--- note\n::: venn\nA ∩ B\n:::')).toEqual([['W_EMBED_UNKNOWN', 2]])
    expect(codes('--- note\n::: mindmap\nR\n- a\n      - b\n   - c\n:::')).toEqual([['W_EMBED_BODY', 6]])
  })

  it('outer fence stripping skips inner embed fences', () => {
    const src = 'Đây là kết quả:\n```text\n# Bộ\n--- note\n```mindmap\nR\n- a\n```\n--- flash\nTrước\n>>>\nSau\n```\nChúc học tốt'
    const { set, issues } = parse(src)
    expect(set.items.map((i) => i.kind)).toEqual(['note', 'flash'])
    expect(issues.map((i) => i.code)).toEqual(['W_FENCE_STRIPPED', 'W_EMBED_FENCE'])
  })

  it('a closed embed may hold ## headings without ending the block', () => {
    const src = '--- note\n::: mindmap\n# Gốc\n## Nhánh\n- lá\n:::\n--- flash\na\n>>>\nb'
    const { set } = parse(src)
    expect(set.items.map((i) => i.kind)).toEqual(['note', 'flash'])
    expect(set.sections).toEqual([])
  })

  it('--- mindmap is a note with a mind map body, rooted at the section title', () => {
    const src = '## Bài 8: Sóng\n--- so-do-tu-duy\n- Sóng ngang\n- Sóng dọc\n--- flash\na\n>>>\nb'
    const { set, issues } = parse(src)
    expect(issues.map((i) => i.code)).toEqual(['W_ALIAS'])
    const note = set.items[0] as NoteItem
    expect(note.kind).toBe('note')
    expect(note.prompt).toBe('::: mindmap @2\nBài 8: Sóng\n- Sóng ngang\n- Sóng dọc\n:::')
    expect(parse('--- mindmap\nR\n- a').issues).toEqual([])
  })

  it('embed body issues carry absolute line numbers into the report', () => {
    const src = '# T\n\n--- note\nx\n::: mindmap\nR\n- a\nstray\n:::'
    expect(codes(src)).toEqual([['W_EMBED_BODY', 8]])
  })
})
