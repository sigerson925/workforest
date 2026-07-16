type SearchShortcutLike = {
  key: string
  ctrlKey?: boolean
  metaKey?: boolean
}

export function isSearchShortcut(event: SearchShortcutLike): boolean {
  return event.key.toLowerCase() === 'k' && Boolean(event.ctrlKey || event.metaKey)
}

export function getNextSearchIndex({
  currentIndex,
  resultCount,
  direction,
}: {
  currentIndex: number
  resultCount: number
  direction: 1 | -1
}): number {
  if (resultCount <= 0) return -1

  const nextIndex = currentIndex + direction
  if (nextIndex < 0) return resultCount - 1
  if (nextIndex >= resultCount) return 0
  return nextIndex
}
