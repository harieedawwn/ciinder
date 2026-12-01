// "Thẻ từ sơ đồ": virtual flash items built from `Label: detail` nodes of mind maps (docs/spec/modes.md §4).
import { scanEmbeds } from './embeds/index'
import { cardsFromMindmap, parse as parseMindmap, type MindmapModel } from './embeds/mindmap'
import type { FlashItem, Item, QuizSet } from './types'

export const MIND_PREFIX = 'mc-'
export const isMindCard = (id: string): boolean => id.startsWith(MIND_PREFIX)

function hash(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

/** Cards of every mind map in the set's notes, in reading order. Ids are stable for the same front text. */
export function mindCards(set: QuizSet): FlashItem[] {
  const out: FlashItem[] = []
  const used = new Set<string>()
  for (const it of set.items) {
    if (it.kind !== 'note') continue
    for (const sp of scanEmbeds(it.prompt.split('\n'))) {
      if (sp.canonical !== 'mindmap') continue
      const model = parseMindmap(sp.body, sp.attrs, 0).model as MindmapModel
      for (const c of cardsFromMindmap(model)) {
        const h = MIND_PREFIX + hash(c.front + '\u0000' + c.back)
        let id = h
        for (let k = 2; used.has(id); k++) id = `${h}-${k}`
        used.add(id)
        out.push({ kind: 'flash', id, prompt: c.front, back: c.back, points: 1, line: it.line, sectionId: it.sectionId })
      }
    }
  }
  return out
}

/** The set with mind-map cards appended (for study attempts and spaced review). */
export function withMindCards(set: QuizSet): QuizSet {
  const cards = mindCards(set)
  return cards.length ? { ...set, items: [...set.items, ...cards] as Item[] } : set
}
