import { describe, expect, it } from 'vitest'
import { getNextSearchIndex, isSearchShortcut } from '../../utils/search-interactions'

describe('search interactions', () => {
  it('detects Ctrl+K and Cmd+K shortcuts', () => {
    expect(isSearchShortcut({ key: 'k', ctrlKey: true, metaKey: false })).toBe(true)
    expect(isSearchShortcut({ key: 'K', ctrlKey: false, metaKey: true })).toBe(true)
    expect(isSearchShortcut({ key: 'k', ctrlKey: false, metaKey: false })).toBe(false)
  })

  it('moves active result through the list with wrapping', () => {
    expect(getNextSearchIndex({ currentIndex: -1, resultCount: 3, direction: 1 })).toBe(0)
    expect(getNextSearchIndex({ currentIndex: 2, resultCount: 3, direction: 1 })).toBe(0)
    expect(getNextSearchIndex({ currentIndex: 0, resultCount: 3, direction: -1 })).toBe(2)
    expect(getNextSearchIndex({ currentIndex: 0, resultCount: 0, direction: 1 })).toBe(-1)
  })
})
