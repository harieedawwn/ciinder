// `timeline` embed — stub until its phase lands (docs/spec/embeds.md). Body is shown as a code block.
import { rawParse, type EmbedParse, type RawModel } from './types'

export type TimelineModel = RawModel

export const parse: EmbedParse<TimelineModel> = rawParse
