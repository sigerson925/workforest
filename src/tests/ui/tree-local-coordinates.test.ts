import { describe, expect, it } from 'vitest'
import { calculateBezierPath } from '../../utils/bezier'
import { getTreeLocalScale, rectToTreeLocalPosition, type RectLike } from '../../utils/tree-local-coordinates'

function transformRect(rect: RectLike, origin: { left: number; top: number }, scale: number): RectLike {
  return {
    left: origin.left + rect.left * scale,
    top: origin.top + rect.top * scale,
    width: rect.width * scale,
    height: rect.height * scale,
  }
}

describe('tree local coordinate utilities', () => {
  it('derives camera scale from transformed and local bounds', () => {
    expect(
      getTreeLocalScale({
        transformedWidth: 480,
        transformedHeight: 300,
        localWidth: 960,
        localHeight: 600,
      }),
    ).toBe(0.5)
  })

  it('converts transformed screen rects back to tree-local node positions', () => {
    expect(
      rectToTreeLocalPosition({
        originRect: { left: 100, top: 50, width: 480, height: 300 },
        rect: { left: 220, top: 110, width: 160, height: 50 },
        scale: 0.5,
      }),
    ).toEqual({
      x: 240,
      y: 120,
      width: 320,
      height: 100,
    })
  })

  it('keeps connector paths stable under fit, zoom, and pan transforms', () => {
    const localSize = { width: 1000, height: 600 }
    const parentLocal = { left: 100, top: 40, width: 80, height: 50 }
    const childLocal = { left: 260, top: 72, width: 100, height: 40 }
    const expectedPath = 'M 180 65 C 211.2 65, 226.8 92, 258 92'

    const cameraStates = [
      { label: 'auto-fit', origin: { left: 42, top: 30 }, scale: 0.62 },
      { label: 'wheel zoom', origin: { left: -118, top: 76 }, scale: 1.34 },
      { label: 'pan', origin: { left: 240, top: -96 }, scale: 0.88 },
    ]

    cameraStates.forEach(({ origin, scale }) => {
      const originRect = {
        left: origin.left,
        top: origin.top,
        width: localSize.width * scale,
        height: localSize.height * scale,
      }
      const localScale = getTreeLocalScale({
        transformedWidth: originRect.width,
        transformedHeight: originRect.height,
        localWidth: localSize.width,
        localHeight: localSize.height,
      })
      const parentPos = rectToTreeLocalPosition({
        originRect,
        rect: transformRect(parentLocal, origin, scale),
        scale: localScale,
      })
      const childPos = rectToTreeLocalPosition({
        originRect,
        rect: transformRect(childLocal, origin, scale),
        scale: localScale,
      })

      expect(calculateBezierPath(parentPos, childPos)).toBe(expectedPath)
    })
  })

  it('falls back to scale 1 for unavailable layout measurements', () => {
    expect(
      rectToTreeLocalPosition({
        originRect: { left: 10, top: 20, width: 0, height: 0 },
        rect: { left: 30, top: 50, width: 80, height: 40 },
        scale: 0,
      }),
    ).toEqual({
      x: 20,
      y: 30,
      width: 80,
      height: 40,
    })
  })
})