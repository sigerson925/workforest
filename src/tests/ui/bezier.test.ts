import { describe, expect, it } from 'vitest'
import { calculateBezierPath, getStrokeWidthByDepth } from '../../utils/bezier'

describe('bezier connector utilities', () => {
  it('ports the prototype curve formula with svg offsets', () => {
    const parent = { x: 100, y: 40, width: 50, height: 50 }
    const child = { x: 252, y: 80, width: 100, height: 30 }

    const path = calculateBezierPath(parent, child, { x: 10, y: 20 })

    expect(path).toBe('M 140 45 C 180 45, 200 75, 240 75')
  })

  it('uses a 20px minimum control point offset for nearby nodes', () => {
    const parent = { x: 100, y: 40, width: 50, height: 50 }
    const child = { x: 172, y: 80, width: 100, height: 30 }

    const path = calculateBezierPath(parent, child, { x: 10, y: 20 })

    expect(path).toBe('M 140 45 C 160 45, 140 75, 160 75')
  })

  it('uses prototype depth-based stroke widths', () => {
    expect(getStrokeWidthByDepth(0)).toBe(2)
    expect(getStrokeWidthByDepth(1)).toBe(1.5)
    expect(getStrokeWidthByDepth(2)).toBe(1)
    expect(getStrokeWidthByDepth(10)).toBe(1)
  })
})
