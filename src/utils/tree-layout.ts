import { calculateBezierPath, getStrokeWidthByDepth, type NodePosition } from './bezier'

export const TREE_FIT_PADDING_X = 40
export const TREE_FIT_PADDING_Y = 32
export const MAX_TREE_SCALE = 2
const WHOLE_TREE_FIT_CENTER_SUPPRESSION_MS = 180

export type TreeNodeCenterSource = 'task-focus' | 'task-click' | 'search' | 'focus-button'

export type ForestScrollContainer = {
  scrollLeft: number
  scrollTop: number
}

export type TreeCamera = {
  scale: number
  offsetX: number
  offsetY: number
}

export type TreeConnectorPath = {
  id: string
  d: string
  depth: number
  strokeWidth: number
  isActive: boolean
  isClosed: boolean
}

export function shouldApplyNodeCenterAfterFit({
  source,
  requestedAt,
  lastWholeTreeFitAt,
  now,
}: {
  source?: TreeNodeCenterSource
  requestedAt?: number
  lastWholeTreeFitAt: number
  now: number
}): boolean {
  if (lastWholeTreeFitAt <= 0) return true
  if (requestedAt !== undefined && requestedAt < lastWholeTreeFitAt) return false
  if (source === 'search' || source === 'task-click' || source === 'focus-button') return true
  return now - lastWholeTreeFitAt > WHOLE_TREE_FIT_CENTER_SUPPRESSION_MS
}

export function resetForestCanvasScroll(container: ForestScrollContainer | null) {
  if (!container) return
  container.scrollLeft = 0
  container.scrollTop = 0
}

export function computeTreeFitTransform({
  viewportWidth,
  viewportHeight,
  contentWidth,
  contentHeight,
}: {
  viewportWidth: number
  viewportHeight: number
  contentWidth: number
  contentHeight: number
}): TreeCamera {
  if (viewportWidth <= 0 || viewportHeight <= 0 || contentWidth <= 0 || contentHeight <= 0) {
    return { scale: 1, offsetX: 0, offsetY: 0 }
  }

  const availableWidth = Math.max(1, viewportWidth - TREE_FIT_PADDING_X * 2)
  const availableHeight = Math.max(1, viewportHeight - TREE_FIT_PADDING_Y * 2)
  const scale = Math.min(1, availableWidth / contentWidth, availableHeight / contentHeight)
  const roundedScale = Number(scale.toFixed(4))
  const scaledWidth = contentWidth * scale
  const scaledHeight = contentHeight * scale

  return {
    scale: roundedScale,
    offsetX: Number(Math.round(((viewportWidth - scaledWidth) / 2) * 100) / 100),
    offsetY: Number(Math.round(((viewportHeight - scaledHeight) / 2) * 100) / 100),
  }
}

export function clampTreeScale(scale: number, fitScale: number): number {
  return Math.max(fitScale, Math.min(MAX_TREE_SCALE, scale))
}

export function zoomTreeCameraAtPoint({
  camera,
  pointerX,
  pointerY,
  zoomFactor,
  fitScale,
}: {
  camera: TreeCamera
  pointerX: number
  pointerY: number
  zoomFactor: number
  fitScale: number
}): TreeCamera {
  const scale = clampTreeScale(camera.scale * zoomFactor, fitScale)
  const scaleRatio = scale / camera.scale

  return {
    scale,
    offsetX: pointerX - (pointerX - camera.offsetX) * scaleRatio,
    offsetY: pointerY - (pointerY - camera.offsetY) * scaleRatio,
  }
}

export function panTreeCamera(camera: TreeCamera, deltaX: number, deltaY: number): TreeCamera {
  return {
    ...camera,
    offsetX: camera.offsetX + deltaX,
    offsetY: camera.offsetY + deltaY,
  }
}

export function centerTreeCameraOnWorldBounds({
  camera,
  bounds,
  viewportWidth,
  viewportHeight,
}: {
  camera: TreeCamera
  bounds: NodePosition
  viewportWidth: number
  viewportHeight: number
}): TreeCamera {
  const worldCenterX = bounds.x + bounds.width / 2
  const worldCenterY = bounds.y + bounds.height / 2

  return {
    ...camera,
    offsetX: viewportWidth / 2 - worldCenterX * camera.scale,
    offsetY: viewportHeight / 2 - worldCenterY * camera.scale,
  }
}

export function measureNodeWorldBounds(element: HTMLElement, worldRoot: HTMLElement): NodePosition | null {
  let x = 0
  let y = 0
  let current: HTMLElement | null = element

  while (current && current !== worldRoot) {
    x += current.offsetLeft
    y += current.offsetTop
    current = current.offsetParent instanceof HTMLElement ? current.offsetParent : null
  }

  if (current !== worldRoot) return null

  return {
    x,
    y,
    width: element.offsetWidth,
    height: element.offsetHeight,
  }
}

export function measureTreeNodeBounds(
  nodeRefs: Map<string, HTMLElement>,
  worldRoot: HTMLElement,
): Map<string, NodePosition> {
  const bounds = new Map<string, NodePosition>()
  nodeRefs.forEach((element, taskId) => {
    const position = measureNodeWorldBounds(element, worldRoot)
    if (position) bounds.set(taskId, position)
  })
  return bounds
}

export function buildWorldConnectorPaths({
  nodeBounds,
  parentChildMap,
  depthMap,
  activePathIds,
  closedTaskIds,
}: {
  nodeBounds: Map<string, NodePosition>
  parentChildMap: Map<string, string[]>
  depthMap: Map<string, number>
  activePathIds: Set<string>
  closedTaskIds: Set<string>
}): TreeConnectorPath[] {
  const paths: TreeConnectorPath[] = []

  parentChildMap.forEach((childIds, parentId) => {
    const parent = nodeBounds.get(parentId)
    if (!parent) return
    const depth = depthMap.get(parentId) ?? 0

    childIds.forEach((childId) => {
      const child = nodeBounds.get(childId)
      if (!child) return
      const id = `${parentId}-${childId}`
      paths.push({
        id,
        d: calculateBezierPath(parent, child),
        depth,
        strokeWidth: getStrokeWidthByDepth(depth),
        isActive: activePathIds.has(id),
        isClosed: closedTaskIds.has(childId),
      })
    })
  })

  return paths
}

export function treeConnectorPathsEqual(left: TreeConnectorPath[], right: TreeConnectorPath[]): boolean {
  return (
    left.length === right.length &&
    left.every((path, index) => {
      const candidate = right[index]
      return (
        path.id === candidate.id &&
        path.d === candidate.d &&
        path.depth === candidate.depth &&
        path.strokeWidth === candidate.strokeWidth &&
        path.isActive === candidate.isActive &&
        path.isClosed === candidate.isClosed
      )
    })
  )
}
