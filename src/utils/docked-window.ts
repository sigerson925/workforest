import shellLayout from '../shared/shell-layout.json'

export type ActivePage = 'queue' | 'tree'
export type WindowMode = 'expanded' | 'island'
export type IslandDockEdge = 'left' | 'right'

export type DesktopShellState = {
  activePage: ActivePage
  windowMode: WindowMode
}

export type ShellPreferences = {
  sharedExpandedHeight: number
  treeExpandedWidth: number
  lastExpandedPage: ActivePage
  activeProjectId?: string | null
  alwaysOnTop: boolean
  islandDockEdge?: IslandDockEdge
  islandDockOffsetY?: number | null
}

export type WorkArea = {
  x: number
  y: number
  width: number
  height: number
}

export type WindowLayout = {
  x: number
  y: number
  width: number
  height: number
}

export const QUEUE_WINDOW_WIDTH = shellLayout.queueWindowWidth
export const DEFAULT_TREE_WINDOW_WIDTH = shellLayout.defaultTreeWindowWidth
export const TREE_WINDOW_WIDTH = DEFAULT_TREE_WINDOW_WIDTH
export const MIN_TREE_WINDOW_WIDTH = shellLayout.minTreeWindowWidth
export const DETAIL_DRAWER_WIDTH = shellLayout.detailDrawerWidth
export const EVENTS_DRAWER_WIDTH = shellLayout.eventsDrawerWidth
export const WORKTREES_DRAWER_WIDTH = shellLayout.worktreesDrawerWidth
export const ISLAND_WIDTH = shellLayout.islandWidth
export const ISLAND_HEIGHT = shellLayout.islandHeight
export const ISLAND_COLLAPSED_WIDTH = shellLayout.islandCollapsedWidth
export const ISLAND_COLLAPSED_VISIBLE_WIDTH = shellLayout.islandCollapsedVisibleWidth
export const ISLAND_COLLAPSED_HEIGHT = shellLayout.islandCollapsedHeight
export const ISLAND_PREVIEW_WIDTH = shellLayout.islandPreviewWidth
export const ISLAND_PREVIEW_HEIGHT = shellLayout.islandPreviewHeight
export const DEFAULT_EXPANDED_HEIGHT = shellLayout.defaultExpandedHeight
export const MIN_EXPANDED_HEIGHT = shellLayout.minExpandedHeight
export const WINDOW_WIDTH_MARGIN = shellLayout.windowWidthMargin
export const WINDOW_HEIGHT_MARGIN = shellLayout.windowHeightMargin
export const SNAP_THRESHOLD = shellLayout.snapThreshold

export function getDefaultIslandDockOffsetY(workArea: WorkArea): number {
  return Math.round(workArea.height / 2)
}

export function clampIslandDockOffsetY(workArea: WorkArea, islandHeight: number, preferredOffsetY?: number | null): number {
  const safeHeight = Math.min(islandHeight, workArea.height)
  const minCenter = safeHeight / 2
  const maxCenter = Math.max(minCenter, workArea.height - safeHeight / 2)
  const offsetY = preferredOffsetY ?? getDefaultIslandDockOffsetY(workArea)

  return Math.max(minCenter, Math.min(offsetY, maxCenter))
}

export function clampTreeWidth(workAreaWidth: number, preferredWidth: number): number {
  const maxWidth = Math.max(1, workAreaWidth - WINDOW_WIDTH_MARGIN)
  const minWidth = Math.min(MIN_TREE_WINDOW_WIDTH, maxWidth)
  return Math.max(minWidth, Math.min(preferredWidth, maxWidth))
}

export function clampExpandedHeight(workAreaHeight: number, preferredHeight: number): number {
  const maxExpandedHeight = Math.max(1, workAreaHeight - WINDOW_HEIGHT_MARGIN)
  const safeMinHeight = Math.min(MIN_EXPANDED_HEIGHT, maxExpandedHeight)
  return Math.max(safeMinHeight, Math.min(preferredHeight, maxExpandedHeight))
}

export function getPageWindowWidth(activePage: ActivePage, treeWidth = DEFAULT_TREE_WINDOW_WIDTH): number {
  return activePage === 'tree' ? treeWidth : QUEUE_WINDOW_WIDTH
}

export function getExpandedWindowLayout(
  workArea: WorkArea,
  options: { activePage: ActivePage; height?: number; treeWidth?: number },
): WindowLayout {
  const width =
    options.activePage === 'tree'
      ? clampTreeWidth(workArea.width, options.treeWidth ?? DEFAULT_TREE_WINDOW_WIDTH)
      : Math.min(QUEUE_WINDOW_WIDTH, workArea.width)
  const height = clampExpandedHeight(workArea.height, options.height ?? DEFAULT_EXPANDED_HEIGHT)

  return {
    x: workArea.x + workArea.width - width,
    y: workArea.y + Math.round((workArea.height - height) / 2),
    width,
    height,
  }
}

export function getCollapsedIslandWindowLayout(
  workArea: WorkArea,
  options: { dockEdge?: IslandDockEdge; offsetY?: number | null } = {},
): WindowLayout {
  const width = Math.min(ISLAND_COLLAPSED_WIDTH, workArea.width)
  const height = Math.min(ISLAND_COLLAPSED_HEIGHT, workArea.height)
  const visibleWidth = Math.min(ISLAND_COLLAPSED_VISIBLE_WIDTH, width)
  const dockEdge = options.dockEdge ?? 'right'
  const centerY = clampIslandDockOffsetY(workArea, height, options.offsetY)

  return {
    x: dockEdge === 'left' ? workArea.x - (width - visibleWidth) : workArea.x + workArea.width - visibleWidth,
    y: workArea.y + Math.round(centerY - height / 2),
    width,
    height,
  }
}

export function getExpandedIslandPreviewWindowLayout(
  workArea: WorkArea,
  options: { dockEdge?: IslandDockEdge; offsetY?: number | null } = {},
): WindowLayout {
  const width = Math.min(ISLAND_PREVIEW_WIDTH, workArea.width)
  const height = Math.min(ISLAND_PREVIEW_HEIGHT, workArea.height)
  const dockEdge = options.dockEdge ?? 'right'
  const centerY = clampIslandDockOffsetY(workArea, height, options.offsetY)

  return {
    x: dockEdge === 'left' ? workArea.x : workArea.x + workArea.width - width,
    y: workArea.y + Math.round(centerY - height / 2),
    width,
    height,
  }
}

export function getIslandWindowLayout(workArea: WorkArea): WindowLayout {
  return getCollapsedIslandWindowLayout(workArea)
}

export function shouldSnapToRightEdge({
  windowRight,
  workAreaRight,
  threshold = SNAP_THRESHOLD,
}: {
  windowRight: number
  workAreaRight: number
  threshold?: number
}): boolean {
  return Math.abs(workAreaRight - windowRight) <= threshold
}

export function toPhysicalWindowLayout(layout: WindowLayout, scaleFactor: number): WindowLayout {
  return {
    x: Math.round(layout.x * scaleFactor),
    y: Math.round(layout.y * scaleFactor),
    width: Math.round(layout.width * scaleFactor),
    height: Math.round(layout.height * scaleFactor),
  }
}
