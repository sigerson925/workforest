import type { CSSProperties } from 'react'

export type NodeCategoryAccent = {
  label?: string
  color?: string
  textColor?: string
  backgroundColor?: string
  borderColor?: string
}

export function getNodeAccentStyle(category?: NodeCategoryAccent): CSSProperties | undefined {
  if (!category) return undefined

  const accent = category.textColor ?? category.color ?? category.borderColor
  if (!accent) return undefined

  return {
    '--node-accent': accent,
    '--node-accent-deep': accent,
    '--node-accent-soft': category.backgroundColor ?? 'rgba(13, 138, 106, 0.10)',
    '--node-border': accent,
  } as CSSProperties
}
