// `timeline` embed parser (docs/spec/embeds.md §8): `date | text` events. Pure, never throws.
import { makeIssue, type Issue } from '../issues'
import { lineAt, type EmbedParse } from './types'

export interface TimelineEvent {
  date: string
  text: string
  /** `1945 – 1954`: drawn as a bracket instead of a dot. */
  range: boolean
  line: number
}
export interface TimelineModel {
  events: TimelineEvent[]
}

const D = String.raw`(?:(?:ngày\s+)?\d{1,2}\/){0,2}\d{1,4}`
const DATE = new RegExp(String.raw`^(?:tháng\s+\d{1,2}\/)?${D}(?:\s*(?:–|—|-|đến)\s*${D})?$`, 'iu')
const RANGE = /\d\s*(?:–|—|-|đến)\s*\d/

export const parse: EmbedParse<TimelineModel> = (lines, _attrs, line0) => {
  const issues: Issue[] = []
  const events: TimelineEvent[] = []
  lines.forEach((raw, i) => {
    const s = raw.trim().replace(/^[-*]\s+/, '')
    if (!s) return
    let date = ''
    let text = ''
    const bar = s.indexOf('|')
    if (bar > 0) {
      date = s.slice(0, bar).trim()
      text = s.slice(bar + 1).trim()
    } else {
      const c = /^([^:]{1,40}?)\s*:\s*(.+)$/.exec(s)
      if (c && DATE.test(c[1].trim())) {
        date = c[1].trim()
        text = c[2].trim()
      }
    }
    if (!date) {
      const last = events[events.length - 1]
      if (last) last.text += ' ' + s
      else issues.push(makeIssue('W_EMBED_BODY', lineAt(line0, i), 'Mỗi dòng cần dạng "thời gian | sự kiện".'))
      return
    }
    events.push({ date, text, range: RANGE.test(date), line: lineAt(line0, i) })
  })
  return { model: { events }, issues }
}
