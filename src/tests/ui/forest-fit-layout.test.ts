import { describe, expect, it } from 'vitest'
import {
  computeTreeFitTransform,
  resetForestCanvasScroll,
  shouldApplyNodeCenterAfterFit,
} from '../../utils/tree-layout'

describe('forest fit layout', () => {
  it('fits a single tree into the viewport with centered scale-down', () => {
    expect(
      computeTreeFitTransform({
        viewportWidth: 980,
        viewportHeight: 720,
        contentWidth: 1320,
        contentHeight: 640,
      }),
    ).toEqual({
      scale: 0.6818,
      offsetX: 40,
      offsetY: 141.82,
    })
  })

  it('caps fit scale at 1 so smaller trees are not blown up', () => {
    expect(
      computeTreeFitTransform({
        viewportWidth: 980,
        viewportHeight: 720,
        contentWidth: 520,
        contentHeight: 360,
      }),
    ).toEqual({
      scale: 1,
      offsetX: 230,
      offsetY: 180,
    })
  })

  it('handles multiple trees by fitting the full content bounds instead of a single root', () => {
    expect(
      computeTreeFitTransform({
        viewportWidth: 980,
        viewportHeight: 720,
        contentWidth: 2120,
        contentHeight: 860,
      }),
    ).toEqual({
      scale: 0.4245,
      offsetX: 40,
      offsetY: 177.45,
    })
  })

  it('clears hidden native scroll before camera-based tree actions', () => {
    const container = { scrollLeft: 280, scrollTop: 96 }

    resetForestCanvasScroll(container)

    expect(container).toEqual({ scrollLeft: 0, scrollTop: 0 })
  })

  it('ignores stale ordinary node-centering after a whole-tree fit', () => {
    expect(
      shouldApplyNodeCenterAfterFit({
        source: 'task-focus',
        requestedAt: 90,
        lastWholeTreeFitAt: 100,
        now: 120,
      }),
    ).toBe(false)
  })

  it('keeps explicit task and search centering after a whole-tree fit', () => {
    expect(
      shouldApplyNodeCenterAfterFit({
        source: 'search',
        requestedAt: 110,
        lastWholeTreeFitAt: 100,
        now: 120,
      }),
    ).toBe(true)
    expect(
      shouldApplyNodeCenterAfterFit({
        source: 'task-click',
        requestedAt: 110,
        lastWholeTreeFitAt: 100,
        now: 120,
      }),
    ).toBe(true)
  })
})
