import { describe, expect, it } from 'vitest'
import {
  DEFAULT_EXPANDED_HEIGHT,
  ISLAND_COLLAPSED_HEIGHT,
  ISLAND_COLLAPSED_VISIBLE_WIDTH,
  ISLAND_COLLAPSED_WIDTH,
  ISLAND_PREVIEW_HEIGHT,
  ISLAND_PREVIEW_WIDTH,
  MIN_TREE_WINDOW_WIDTH,
  QUEUE_WINDOW_WIDTH,
  TREE_WINDOW_WIDTH,
  clampIslandDockOffsetY,
  clampTreeWidth,
  getCollapsedIslandWindowLayout,
  getExpandedWindowLayout,
  getExpandedIslandPreviewWindowLayout,
  getIslandWindowLayout,
  getPageWindowWidth,
  shouldSnapToRightEdge,
  toPhysicalWindowLayout,
} from '../../utils/docked-window'

describe('docked window geometry', () => {
  const workArea = { x: 0, y: 0, width: 1920, height: 1040 }

  it('uses page-specific expanded widths', () => {
    expect(getPageWindowWidth('queue')).toBe(QUEUE_WINDOW_WIDTH)
    expect(getPageWindowWidth('tree')).toBe(TREE_WINDOW_WIDTH)
  })

  it('anchors queue and tree windows to the right edge with centered startup height', () => {
    expect(getExpandedWindowLayout(workArea, { activePage: 'queue', height: DEFAULT_EXPANDED_HEIGHT })).toEqual({
      x: workArea.width - QUEUE_WINDOW_WIDTH,
      y: 140,
      width: QUEUE_WINDOW_WIDTH,
      height: 760,
    })
    expect(getExpandedWindowLayout(workArea, { activePage: 'tree', height: DEFAULT_EXPANDED_HEIGHT })).toEqual({
      x: 960,
      y: 140,
      width: 960,
      height: 760,
    })
  })

  it('protects the tree page topbar width until the screen itself is smaller', () => {
    expect(MIN_TREE_WINDOW_WIDTH).toBe(840)
    expect(clampTreeWidth(1920, 300)).toBe(840)
    expect(clampTreeWidth(800, 300)).toBe(776)
  })

  it('places collapsed island mode as a half-hidden edge progress rail', () => {
    expect(ISLAND_COLLAPSED_HEIGHT).toBe(96)
    expect(ISLAND_COLLAPSED_VISIBLE_WIDTH).toBe(12)

    const expected = {
      x: workArea.width - ISLAND_COLLAPSED_VISIBLE_WIDTH,
      y: Math.round((workArea.height - ISLAND_COLLAPSED_HEIGHT) / 2),
      width: ISLAND_COLLAPSED_WIDTH,
      height: ISLAND_COLLAPSED_HEIGHT,
    }

    expect(getCollapsedIslandWindowLayout(workArea)).toEqual(expected)
    expect(getIslandWindowLayout(workArea)).toEqual(expected)
    expect(getCollapsedIslandWindowLayout(workArea, { dockEdge: 'left' })).toEqual({
      x: -(ISLAND_COLLAPSED_WIDTH - ISLAND_COLLAPSED_VISIBLE_WIDTH),
      y: Math.round((workArea.height - ISLAND_COLLAPSED_HEIGHT) / 2),
      width: ISLAND_COLLAPSED_WIDTH,
      height: ISLAND_COLLAPSED_HEIGHT,
    })
  })

  it('places expanded island preview inward from the docked edge', () => {
    expect(ISLAND_PREVIEW_WIDTH).toBe(244)
    expect(ISLAND_PREVIEW_HEIGHT).toBe(96)

    expect(getExpandedIslandPreviewWindowLayout(workArea)).toEqual({
      x: workArea.width - ISLAND_PREVIEW_WIDTH,
      y: Math.round((workArea.height - ISLAND_PREVIEW_HEIGHT) / 2),
      width: ISLAND_PREVIEW_WIDTH,
      height: ISLAND_PREVIEW_HEIGHT,
    })
    expect(getExpandedIslandPreviewWindowLayout(workArea, { dockEdge: 'left' })).toEqual({
      x: 0,
      y: Math.round((workArea.height - ISLAND_PREVIEW_HEIGHT) / 2),
      width: ISLAND_PREVIEW_WIDTH,
      height: ISLAND_PREVIEW_HEIGHT,
    })
  })

  it('uses a persisted vertical island center offset and clamps it to the work area', () => {
    expect(getCollapsedIslandWindowLayout(workArea, { offsetY: 200 })).toMatchObject({
      y: 200 - ISLAND_COLLAPSED_HEIGHT / 2,
    })
    expect(clampIslandDockOffsetY(workArea, ISLAND_COLLAPSED_HEIGHT, 9999)).toBe(
      workArea.height - ISLAND_COLLAPSED_HEIGHT / 2,
    )
    expect(clampIslandDockOffsetY(workArea, ISLAND_PREVIEW_HEIGHT, 9999)).toBe(
      workArea.height - ISLAND_PREVIEW_HEIGHT / 2,
    )
    expect(getExpandedIslandPreviewWindowLayout(workArea, { dockEdge: 'left', offsetY: 9999 })).toEqual({
      x: 0,
      y: workArea.height - ISLAND_PREVIEW_HEIGHT,
      width: ISLAND_PREVIEW_WIDTH,
      height: ISLAND_PREVIEW_HEIGHT,
    })
  })

  it('clamps expanded layouts for small work areas', () => {
    const smallWorkArea = { x: 10, y: 20, width: 700, height: 720 }

    expect(getExpandedWindowLayout(smallWorkArea, { activePage: 'tree', height: 900 })).toEqual({
      x: 34,
      y: 44,
      width: 676,
      height: 672,
    })
    expect(getCollapsedIslandWindowLayout({ x: 0, y: 0, width: 10, height: 80 })).toEqual({
      x: 0,
      y: 0,
      width: 10,
      height: 80,
    })
  })

  it('detects when dragging is close enough to the right edge to snap', () => {
    expect(shouldSnapToRightEdge({ windowRight: 1904, workAreaRight: 1920 })).toBe(true)
    expect(shouldSnapToRightEdge({ windowRight: 1830, workAreaRight: 1920 })).toBe(false)
  })

  it('converts css layout sizes to physical pixels using scale factor', () => {
    expect(toPhysicalWindowLayout(getExpandedWindowLayout(workArea, { activePage: 'queue', height: DEFAULT_EXPANDED_HEIGHT }), 1)).toEqual({
      x: workArea.width - QUEUE_WINDOW_WIDTH,
      y: 140,
      width: QUEUE_WINDOW_WIDTH,
      height: 760,
    })
    expect(toPhysicalWindowLayout(getExpandedWindowLayout(workArea, { activePage: 'queue', height: DEFAULT_EXPANDED_HEIGHT }), 1.5)).toEqual({
      x: Math.round((workArea.width - QUEUE_WINDOW_WIDTH) * 1.5),
      y: 210,
      width: Math.round(QUEUE_WINDOW_WIDTH * 1.5),
      height: 1140,
    })
  })
})
