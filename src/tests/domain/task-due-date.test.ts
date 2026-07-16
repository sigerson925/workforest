import { describe, expect, it } from 'vitest'
import {
  formatTaskDueDateLabel,
  normalizeTaskDueDate,
  TASK_DUE_DATE_UPCOMING_THRESHOLD_DAYS,
} from '../../domain/models/task-due-date'

describe('task due dates', () => {
  it('normalizes optional and cleared due dates to infinite', () => {
    expect(normalizeTaskDueDate(undefined)).toBeUndefined()
    expect(normalizeTaskDueDate(null)).toBeUndefined()
    expect(normalizeTaskDueDate('')).toBeUndefined()
  })

  it('accepts valid YYYY-MM-DD calendar dates', () => {
    expect(normalizeTaskDueDate('2026-06-21')).toBe('2026-06-21')
    expect(normalizeTaskDueDate('2024-02-29')).toBe('2024-02-29')
  })

  it('rejects invalid formats and impossible calendar dates', () => {
    expect(() => normalizeTaskDueDate('2026-6-21')).toThrowError(
      expect.objectContaining({ code: 'INVALID_TASK_DUE_DATE' }),
    )
    expect(() => normalizeTaskDueDate('2026-02-30')).toThrowError(
      expect.objectContaining({ code: 'INVALID_TASK_DUE_DATE' }),
    )
  })

  it('formats active due date labels with a seven day upcoming threshold', () => {
    const today = '2026-06-15'

    expect(TASK_DUE_DATE_UPCOMING_THRESHOLD_DAYS).toBe(7)
    expect(formatTaskDueDateLabel(undefined, { today, status: 'in_progress' })).toMatchObject({
      label: 'Infinite',
      tone: 'infinite',
    })
    expect(formatTaskDueDateLabel('2026-06-15', { today, status: 'in_progress' })).toMatchObject({
      label: 'Due today',
      tone: 'due_today',
    })
    expect(formatTaskDueDateLabel('2026-06-16', { today, status: 'in_progress' })).toMatchObject({
      label: '1 day left',
      tone: 'upcoming',
    })
    expect(formatTaskDueDateLabel('2026-06-22', { today, status: 'in_progress' })).toMatchObject({
      label: '7 days left',
      tone: 'upcoming',
    })
    expect(formatTaskDueDateLabel('2026-06-23', { today, status: 'in_progress' })).toMatchObject({
      label: 'Jun 23',
      tone: 'future',
    })
    expect(formatTaskDueDateLabel('2026-06-14', { today, status: 'in_progress' })).toMatchObject({
      label: '1 day overdue',
      tone: 'overdue',
    })
  })

  it('formats closed tasks without active overdue warning semantics', () => {
    expect(formatTaskDueDateLabel('2026-06-14', { today: '2026-06-15', status: 'closed' })).toMatchObject({
      label: 'Jun 14',
      tone: 'closed',
    })
  })
})
