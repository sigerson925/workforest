type IslandPointerLeaveCollapseDelayInput = {
  elapsedSinceExpandMs: number
  stabilizeMs: number
  collapseDelayMs: number
}

export function getIslandPointerLeaveCollapseDelay({
  elapsedSinceExpandMs,
  stabilizeMs,
  collapseDelayMs,
}: IslandPointerLeaveCollapseDelayInput): number {
  const remainingStabilizeMs = Math.max(0, stabilizeMs - elapsedSinceExpandMs)
  return remainingStabilizeMs + collapseDelayMs
}
