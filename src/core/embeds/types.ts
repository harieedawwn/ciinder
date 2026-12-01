// Shared embed types (docs/spec/embeds.md §2). Every embed parser is pure and never throws.
import type { Issue } from '../issues'

/** `key=value` and bare flags from the opener line (`::: plot x=-3..3 grid`). */
export type EmbedAttrs = Record<string, string | true>

export interface EmbedResult<M = unknown> {
  model: M
  issues: Issue[]
}

/**
 * Parses an embed body. `lines` excludes the opener and closer; `line0` is the absolute source line of `lines[0]`
 * (0 when unknown), so an issue for `lines[i]` uses `line0 + i` (or 0 when line0 is 0).
 */
export type EmbedParse<M = unknown> = (lines: string[], attrs: EmbedAttrs, line0: number) => EmbedResult<M>

export interface EmbedDef {
  name: string
  aliases: string[]
  parse: EmbedParse
}

/** Stub model used until a phase replaces an embed's parser. */
export interface RawModel {
  raw: string
}

export const rawParse: EmbedParse<RawModel> = (lines) => ({ model: { raw: lines.join('\n') }, issues: [] })

/** Absolute line for body line `i` (0 stays "whole document" when the source line is unknown). */
export const lineAt = (line0: number, i: number): number => (line0 > 0 ? line0 + i : 0)
