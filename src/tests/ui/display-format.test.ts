import { describe, expect, it, vi } from 'vitest'
import { mapRoundDisplay, mapStatusDisplay } from '../../utils/display-mappers'
import { formatRelativeTime, formatStatusLabel } from '../../utils/format'

describe('display formatting', () => {
  it('formats statuses using readable labels', () => {
    expect(mapStatusDisplay('in_progress')).toBe('In Progress')
    expect(mapStatusDisplay('closed')).toBe('Closed')
    expect(formatStatusLabel('in_progress')).toBe('In Progress')
    expect(formatStatusLabel('closed')).toBe('Closed')
  })

  it('formats progress rounds using readable labels', () => {
    expect(mapRoundDisplay(3)).toBe('Round 3')
  })

  it('formats relative timestamps using readable labels', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-10T12:00:00.000Z'))

    expect(formatRelativeTime('2026-06-10T11:59:00.000Z')).toBe('1m ago')
    expect(formatRelativeTime('2026-06-10T10:00:00.000Z')).toBe('2h ago')
    expect(formatRelativeTime('2026-06-08T12:00:00.000Z')).toBe('2d ago')

    vi.useRealTimers()
  })
})
