// Thử thách (docs/spec/modes.md §5): pure helpers for the three games. Views only draw and time.
import { mindCards } from './mindcards'
import { seedFrom, shuffle } from './shuffle'
import type { QuizSet } from './types'

/** A one-tap card: question text, 2+ options, one correct index. */
export interface QuickCard {
  /** Unique per card (a tf statement card is `<item id>#<n>`). */
  key: string
  /** Item the answer is credited to (SRS). */
  itemId: string
  kind: 'mcq' | 'tf' | 'spot'
  /** Markdown. */
  prompt: string
  options: string[]
  correct: number
  explain?: string
}

const TF_OPTIONS = ['Đúng', 'Sai']

/** Every item that can be answered with a single tap: single-answer mcq, tf statements one by one, spot with one wrong part. */
export function quickCards(set: QuizSet, seed: number): QuickCard[] {
  const out: QuickCard[] = []
  for (const it of set.items) {
    if (it.kind === 'mcq' && !it.multi && it.options.filter((o) => o.correct).length === 1 && it.options.length >= 2) {
      const order = shuffle(it.options, seedFrom(`${seed}:${it.id}`))
      out.push({ key: it.id, itemId: it.id, kind: 'mcq', prompt: it.prompt, options: order.map((o) => o.text), correct: order.findIndex((o) => o.correct), explain: it.explain })
    } else if (it.kind === 'tf') {
      it.statements.forEach((s, i) => out.push({ key: `${it.id}#${i}`, itemId: it.id, kind: 'tf', prompt: `${it.prompt}\n\n${s.text}`, options: TF_OPTIONS, correct: s.correct ? 0 : 1, explain: it.explain }))
    } else if (it.kind === 'spot' && !it.multi && it.segments.filter((s) => s.wrong).length === 1 && it.segments.length >= 2) {
      out.push({ key: it.id, itemId: it.id, kind: 'spot', prompt: `Tìm chỗ sai trong đoạn sau.\n\n${it.prompt}`, options: it.segments.map((s) => s.text), correct: it.segments.findIndex((s) => s.wrong), explain: it.explain })
    }
  }
  return out
}

/** Endless queue: reshuffled each pass, never the same card twice in a row across passes. */
export function* cardQueue(cards: readonly QuickCard[], seed: number): Generator<QuickCard> {
  if (!cards.length) return
  let last = ''
  for (let pass = 0; ; pass++) {
    const round = shuffle(cards, seed + pass * 7919)
    if (round.length > 1 && round[0].key === last) round.push(round.shift()!)
    for (const c of round) yield c
    last = round[round.length - 1].key
  }
}

/** Points for a correct Tốc độ answer: streak (including this answer) ≥ 3 doubles it. */
export const speedPoints = (streakAfter: number): number => (streakAfter >= 3 ? 2 : 1)

export interface PairSource {
  a: string
  b: string
}

const SHORT = 80

/** Pairs from match items, short flash cards and mind-map `Label: detail` nodes (deduplicated by both sides). */
export function pairSources(set: QuizSet): PairSource[] {
  const seen = new Set<string>()
  const out: PairSource[] = []
  const add = (a: string, b: string) => {
    a = a.trim()
    b = b.trim()
    const k = `${a}\u0000${b}`
    if (!a || !b || a === b || seen.has(k)) return
    seen.add(k)
    out.push({ a, b })
  }
  for (const it of set.items) {
    if (it.kind === 'match') for (const p of it.pairs) add(p.left, p.right)
    else if (it.kind === 'flash' && it.prompt.length <= SHORT && it.back.length <= SHORT) add(it.prompt, it.back)
  }
  for (const c of mindCards(set)) if (c.prompt.length <= SHORT && c.back.length <= SHORT) add(c.prompt, c.back)
  return out
}

export const MIN_PAIRS = 4
export const PAIRS_PER_ROUND = 6
export const MAX_ROUNDS = 3

export interface Tile {
  /** Tiles with the same pair id match. */
  pair: number
  text: string
}

/** Up to 3 rounds of up to 6 pairs; each round's tiles are shuffled. Fewer than 4 pairs → no rounds. */
export function pairRounds(pairs: readonly PairSource[], seed: number): Tile[][] {
  if (pairs.length < MIN_PAIRS) return []
  const pool = shuffle(pairs, seed)
  const n = Math.min(MAX_ROUNDS, Math.max(1, Math.floor(pool.length / PAIRS_PER_ROUND)))
  const rounds: Tile[][] = []
  for (let r = 0; r < n; r++) {
    // The last round takes the remainder so no pair is left over beyond 18 (cap) and none is ever < 4.
    const slice = pool.slice(r * PAIRS_PER_ROUND, r === n - 1 && n === 1 ? PAIRS_PER_ROUND : (r + 1) * PAIRS_PER_ROUND)
    const tiles = slice.flatMap((p, i) => [{ pair: i, text: p.a }, { pair: i, text: p.b }])
    rounds.push(shuffle(tiles, seed + r + 1))
  }
  return rounds
}

/** Mean score per item over every answer given in a game (a tf item with 4 statements answered 4 times counts once). */
export function itemScores(answers: readonly { itemId: string; ok: boolean }[]): Record<string, number> {
  const sum: Record<string, [number, number]> = {}
  for (const a of answers) {
    const s = (sum[a.itemId] ??= [0, 0])
    s[0] += a.ok ? 1 : 0
    s[1]++
  }
  return Object.fromEntries(Object.entries(sum).map(([k, [g, n]]) => [k, g / n]))
}
