import { describe, expect, it } from 'vitest'
import type { ActiveLeafDockCard } from '../../domain/models'
import {
  filterActiveLeafQueueRows,
  groupActiveLeafQueueRows,
  isQueueDragReorderEnabled,
  searchActiveLeafQueueRows,
  sortActiveLeafQueueRows,
} from '../../utils/active-leaf-queue'

function makeRow(overrides: Partial<ActiveLeafDockCard>): ActiveLeafDockCard {
  return {
    taskId: 'task-1',
    projectId: 'project-1',
    projectName: 'WorkForest Demo',
    taskTitle: 'Queue row',
    category: undefined,
    priority: 'P2',
    latestProgressSummary: null,
    progressEntryCount: 0,
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedAtLabel: 'Jan 1',
    updatedAtRelative: '1d ago',
    searchableText: 'queue row workforest demo',
    ...overrides,
    dueDate: overrides.dueDate,
    dueDateLabel: overrides.dueDateLabel ?? 'Infinite',
    dueDateTone: overrides.dueDateTone ?? 'infinite',
  }
}

describe('active leaf queue utilities', () => {
  const rows = [
    makeRow({
      taskId: 'bug-row',
      taskTitle: 'Fix parser crash',
      priority: 'P0',
      category: { id: 'bug', label: 'Bug', className: 'task-category--bug' },
      updatedAt: '2026-01-03T00:00:00.000Z',
      searchableText: 'fix parser crash bug platform',
    }),
    makeRow({
      taskId: 'feature-row',
      taskTitle: 'Build queue toolbar',
      priority: 'P1',
      category: { id: 'feature', label: 'Feature', className: 'task-category--feature' },
      updatedAt: '2026-01-02T00:00:00.000Z',
      searchableText: 'build queue toolbar feature ui',
    }),
    makeRow({
      taskId: 'uncategorized-row',
      taskTitle: 'Triage backlog',
      priority: 'P3',
      category: undefined,
      updatedAt: '2026-01-01T00:00:00.000Z',
      searchableText: 'triage backlog',
    }),
  ]

  it('searches title and category text case-insensitively without hidden display codes', () => {
    expect(searchActiveLeafQueueRows(rows, 'parser').map((row) => row.taskId)).toEqual(['bug-row'])
    expect(searchActiveLeafQueueRows(rows, 'agt-feat').map((row) => row.taskId)).toEqual([])
    expect(searchActiveLeafQueueRows(rows, 'BUG').map((row) => row.taskId)).toEqual(['bug-row'])
  })

  it('filters by category and priority', () => {
    expect(filterActiveLeafQueueRows(rows, { categoryId: 'feature' }).map((row) => row.taskId)).toEqual([
      'feature-row',
    ])
    expect(filterActiveLeafQueueRows(rows, { priority: 'P0' }).map((row) => row.taskId)).toEqual([
      'bug-row',
    ])
  })

  it('groups rows by category with uncategorized rows last', () => {
    const groups = groupActiveLeafQueueRows(rows, 'category')

    expect(groups.map((group) => [group.key, group.label, group.rows.map((row) => row.taskId)])).toEqual([
      ['bug', 'Bug', ['bug-row']],
      ['feature', 'Feature', ['feature-row']],
      ['uncategorized', 'Uncategorized', ['uncategorized-row']],
    ])
  })

  it('sorts by priority and updated time', () => {
    expect(sortActiveLeafQueueRows([...rows].reverse(), { field: 'priority', direction: 'asc' }).map((row) => row.taskId)).toEqual([
      'bug-row',
      'feature-row',
      'uncategorized-row',
    ])
    expect(sortActiveLeafQueueRows(rows, { field: 'updatedAt', direction: 'asc' }).map((row) => row.taskId)).toEqual([
      'uncategorized-row',
      'feature-row',
      'bug-row',
    ])
  })

  it('only enables drag reorder in the ungrouped manual priority view', () => {
    expect(isQueueDragReorderEnabled({ groupBy: 'none', sort: { field: 'manual', direction: 'asc' } })).toBe(true)
    expect(isQueueDragReorderEnabled({ groupBy: 'category', sort: { field: 'manual', direction: 'asc' } })).toBe(false)
    expect(isQueueDragReorderEnabled({ groupBy: 'none', sort: { field: 'updatedAt', direction: 'desc' } })).toBe(false)
  })
})
