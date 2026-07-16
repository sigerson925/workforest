import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  buildWorldConnectorPaths,
  centerTreeCameraOnWorldBounds,
  clampTreeScale,
  panTreeCamera,
  treeConnectorPathsEqual,
  zoomTreeCameraAtPoint,
} from '../../utils/tree-layout'

describe('tree world layout and camera', () => {
  it('clamps zoom between the current fit scale and the interaction maximum', () => {
    expect(clampTreeScale(0.2, 0.6)).toBe(0.6)
    expect(clampTreeScale(1.25, 0.6)).toBe(1.25)
    expect(clampTreeScale(4, 0.6)).toBe(2)
  })

  it('keeps the world point under the cursor stationary while zooming', () => {
    expect(
      zoomTreeCameraAtPoint({
        camera: { scale: 1, offsetX: 20, offsetY: 10 },
        pointerX: 100,
        pointerY: 50,
        zoomFactor: 1.5,
        fitScale: 0.5,
      }),
    ).toEqual({ scale: 1.5, offsetX: -20, offsetY: -10 })
  })

  it('pans and centers using the same world coordinate system', () => {
    expect(panTreeCamera({ scale: 0.75, offsetX: 10, offsetY: 20 }, 30, -5)).toEqual({
      scale: 0.75,
      offsetX: 40,
      offsetY: 15,
    })
    expect(
      centerTreeCameraOnWorldBounds({
        camera: { scale: 0.75, offsetX: 0, offsetY: 0 },
        bounds: { x: 200, y: 100, width: 100, height: 40 },
        viewportWidth: 800,
        viewportHeight: 600,
      }),
    ).toEqual({ scale: 0.75, offsetX: 212.5, offsetY: 210 })
  })

  it('builds stable connector geometry directly from world-space node bounds', () => {
    const paths = buildWorldConnectorPaths({
      nodeBounds: new Map([
        ['parent', { x: 100, y: 40, width: 80, height: 50 }],
        ['child', { x: 260, y: 72, width: 100, height: 40 }],
      ]),
      parentChildMap: new Map([['parent', ['child']]]),
      depthMap: new Map([['parent', 1]]),
      activePathIds: new Set(['parent-child']),
      closedTaskIds: new Set(['child']),
    })

    expect(paths).toEqual([
      {
        id: 'parent-child',
        d: 'M 180 65 C 211.2 65, 226.8 92, 258 92',
        depth: 1,
        strokeWidth: 1.5,
        isActive: true,
        isClosed: true,
      },
    ])
    expect(treeConnectorPathsEqual(paths, paths.map((path) => ({ ...path })))).toBe(true)
    expect(treeConnectorPathsEqual(paths, paths.map((path) => ({ ...path, isClosed: false })))).toBe(false)
  })

  it('does not use transformed screen rectangles for connector measurement', () => {
    const source = readFileSync('src/components/TreeConnectorLayer.tsx', 'utf8')

    expect(source).toContain('measureTreeNodeBounds')
    expect(source).not.toContain('getBoundingClientRect')
    expect(source).not.toContain('450')
  })
})
