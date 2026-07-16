import { DomainError } from '../errors'
import type { TaskStatus } from './task'

export type TaskDueDate = string
export type TaskDueDateTone = 'infinite' | 'due_today' | 'upcoming' | 'future' | 'overdue' | 'closed'

export type TaskDueDateDisplay = {
  label: string
  tone: TaskDueDateTone
}

export const TASK_DUE_DATE_UPCOMING_THRESHOLD_DAYS = 7

const dueDatePattern = /^\d{4}-\d{2}-\d{2}$/

function parseDateParts(date: string): { year: number; month: number; day: number } {
  const [year, month, day] = date.split('-').map(Number)
  return { year, month, day }
}

function isValidCalendarDate(date: string): boolean {
  if (!dueDatePattern.test(date)) return false

  const { year, month, day } = parseDateParts(date)
  const parsed = new Date(Date.UTC(year, month - 1, day))

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

function toUtcDay(date: string): number {
  const { year, month, day } = parseDateParts(date)
  return Date.UTC(year, month - 1, day)
}

function getTodayDate(): string {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function normalizeTaskDueDate(dueDate?: string | null): TaskDueDate | undefined {
  if (dueDate === undefined || dueDate === null || dueDate === '') return undefined

  if (!isValidCalendarDate(dueDate)) {
    throw new DomainError('INVALID_TASK_DUE_DATE', 'Invalid task due date', {
      dueDate,
    })
  }

  return dueDate
}

export function formatShortDueDate(dueDate: string): string {
  const { year, month, day } = parseDateParts(dueDate)

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)))
}

export function formatTaskDueDateLabel(
  dueDate: string | undefined,
  options: {
    today?: string
    status: TaskStatus
  },
): TaskDueDateDisplay {
  if (!dueDate) {
    return {
      label: 'Infinite',
      tone: 'infinite',
    }
  }

  const today = options.today ?? getTodayDate()

  if (options.status === 'closed') {
    return {
      label: formatShortDueDate(dueDate),
      tone: 'closed',
    }
  }

  const daysUntilDue = Math.round((toUtcDay(dueDate) - toUtcDay(today)) / 86_400_000)

  if (daysUntilDue < 0) {
    const overdueDays = Math.abs(daysUntilDue)
    return {
      label: `${overdueDays} day${overdueDays === 1 ? '' : 's'} overdue`,
      tone: 'overdue',
    }
  }

  if (daysUntilDue === 0) {
    return {
      label: 'Due today',
      tone: 'due_today',
    }
  }

  if (daysUntilDue <= TASK_DUE_DATE_UPCOMING_THRESHOLD_DAYS) {
    return {
      label: `${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'} left`,
      tone: 'upcoming',
    }
  }

  return {
    label: formatShortDueDate(dueDate),
    tone: 'future',
  }
}
