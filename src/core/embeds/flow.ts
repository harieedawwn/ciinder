// `flow` embed — stub until its phase lands (docs/spec/embeds.md). Body is shown as a code block.
import { rawParse, type EmbedParse, type RawModel } from './types'

export type FlowModel = RawModel

export const parse: EmbedParse<FlowModel> = rawParse
