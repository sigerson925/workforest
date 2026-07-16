import { describe, expect, it } from 'vitest'
import { getIslandPointerLeaveCollapseDelay } from '../../utils/island-hover'

describe('island hover timing', () => {
  it('collapses after the remaining stabilization window when the pointer leaves during hover expansion', () => {
    expect(
      getIslandPointerLeaveCollapseDelay({
        elapsedSinceExpandMs: 80,
        stabilizeMs: 260,
        collapseDelayMs: 160,
      }),
    ).toBe(340)
  })

  it('uses the normal collapse delay after the expansion stabilization window has elapsed', () => {
    expect(
      getIslandPointerLeaveCollapseDelay({
        elapsedSinceExpandMs: 320,
        stabilizeMs: 260,
        collapseDelayMs: 160,
      }),
    ).toBe(160)
  })
})
