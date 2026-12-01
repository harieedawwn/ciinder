import { describe, expect, it } from 'vitest'
import { availableModes } from './registry'

describe('mode registry', () => {
  it('hides unavailable modes', () => {
    expect(availableModes({ scored: 0, study: 0 }).map((m) => m.id)).toEqual(['read'])
    expect(availableModes({ scored: 5, study: 0 }).map((m) => m.id)).toEqual(['practice', 'test', 'read'])
    expect(availableModes({ scored: 5, study: 2 }).map((m) => m.id)).toEqual(['practice', 'test', 'cards', 'read'])
  })
})
