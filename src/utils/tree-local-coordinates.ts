import type { NodePosition } from './bezier'

export type RectLike = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

function roundTreeLocalValue(value: number): number {
  return Number(Math.round(value * 10000) / 10000)
}

export function getTreeLocalScale({
  transformedWidth,
  transformedHeight,
  localWidth,
  localHeight,
}: {
  transformedWidth: number
  transformedHeight: number
  localWidth: number
  localHeight: number
}): number {
  const scaleX = localWidth > 0 ? transformedWidth / localWidth : 0
  const scaleY = localHeight > 0 ? transformedHeight / localHeight : 0
  const scale = scaleX > 0 ? scaleX : scaleY

  return Number.isFinite(scale) && scale > 0 ? scale : 1
}

export function rectToTreeLocalPosition({
  rect,
  originRect,
  scale,
}: {
  rect: RectLike
  originRect: RectLike
  scale: number
}): NodePosition {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1

  return {
    x: roundTreeLocalValue((rect.left - originRect.left) / safeScale),
    y: roundTreeLocalValue((rect.top - originRect.top) / safeScale),
    width: roundTreeLocalValue(rect.width / safeScale),
    height: roundTreeLocalValue(rect.height / safeScale),
  }
}