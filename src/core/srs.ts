// Leitner spaced review (docs/spec/modes.md §3). Pure: callers pass the day, nothing here reads the clock.
import type { Mastery } from './grade'

export interface SrsEntry {
  /** 1–5 once seen. */
  box: number
  /** Epoch day (UTC) the item is due. */
  due: number
  lapses: number
}

export type SrsMap = Record<string, SrsEntry>

/** Days until the next review for boxes 0–5. */
export const INTERVALS = [0, 1, 3, 7, 14, 30] as const
export const MAX_BOX = INTERVALS.length - 1
export const REVIEW_MAX = 30

const DAY = 86_400_000
/** Epoch day number of a timestamp. */
export const epochDay = (ms: number): number => Math.floor(ms / DAY)

export const masteryScore = (m: Mastery): number => (m === 'known' ? 1 : m === 'partial' ? 0.5 : 0)

/** Moves one item after an answer scored 0..1. */
export function applyScore(prev: SrsEntry | undefined, score: number, today: number): SrsEntry {
  const box0 = prev?.box ?? 0
  const lapses = prev?.lapses ?? 0
  let box: number
  let lapsed = lapses
  if (score >= 1) box = Math.min(MAX_BOX, box0 + 1)
  else if (score > 0) box = Math.max(1, box0)
  else {
    box = 1
    lapsed = lapses + 1
  }
  return { box, due: today + INTERVALS[box], lapses: lapsed }
}

/** Records scores (only items answered at least once) into a copy of the map. */
export function recordScores(srs: SrsMap, scores: Record<string, number>, today: number): SrsMap {
  const next = { ...srs }
  for (const [id, s] of Object.entries(scores)) next[id] = applyScore(next[id], s, today)
  return next
}

/** Due item ids, oldest due first (ties: lowest box first), limited to `known` ids when given. */
export function dueIds(srs: SrsMap, today: number, known?: ReadonlySet<string>, max = REVIEW_MAX): string[] {
  return Object.entries(srs)
    .filter(([id, e]) => e.due <= today && (!known || known.has(id)))
    .sort((a, b) => a[1].due - b[1].due || a[1].box - b[1].box || (a[0] < b[0] ? -1 : 1))
    .slice(0, max)
    .map(([id]) => id)
}

/** Small per-set summary kept in `srs:index` so Home never loads progress or parses sets. */
export interface SrsIndexEntry {
  /** Items due on `day`. */
  due: number
  /** Earliest future due day, or 0. */
  next: number
  /** Number of items due on each later day, so the count stays right as days pass. */
  later: Record<number, number>
  day: number
}

export function indexEntry(srs: SrsMap, today: number, known?: ReadonlySet<string>): SrsIndexEntry {
  let due = 0
  let next = 0
  const later: Record<number, number> = {}
  for (const [id, e] of Object.entries(srs)) {
    if (known && !known.has(id)) continue
    if (e.due <= today) due++
    else {
      later[e.due] = (later[e.due] ?? 0) + 1
      if (!next || e.due < next) next = e.due
    }
  }
  return { due, next, later, day: today }
}

/** Due count of an index entry on a given day (never more than 99 shown by callers). */
export function dueOn(e: SrsIndexEntry, today: number): number {
  let n = e.due
  for (const [d, c] of Object.entries(e.later)) if (+d <= today) n += c
  return n
}
