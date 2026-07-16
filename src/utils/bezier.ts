/**
 * Calculate Bézier curve path for horizontal tree connectors
 * Connects parent node (right edge) to child node (left edge)
 */

export interface NodePosition {
  x: number
  y: number
  width: number
  height: number
}

export type SvgOffset = {
  x: number
  y: number
}

export function calculateBezierPath(
  parent: NodePosition,
  child: NodePosition,
  svgOffset: SvgOffset = { x: 0, y: 0 },
): string {
  const startX = parent.x + parent.width - svgOffset.x
  const startY = parent.y + parent.height / 2 - svgOffset.y
  const endX = child.x - svgOffset.x - 2
  const endY = child.y + child.height / 2 - svgOffset.y

  const controlPointOffset = Math.max(20, (endX - startX) * 0.4)

  const cp1X = startX + controlPointOffset
  const cp1Y = startY
  const cp2X = endX - controlPointOffset
  const cp2Y = endY

  return `M ${startX} ${startY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${endX} ${endY}`
}

export function getStrokeWidthByDepth(depth: number): number {
  if (depth === 0) return 2
  if (depth === 1) return 1.5
  return 1
}
