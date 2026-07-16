import type { ActiveLeafDockCard, TaskCategoryId, TaskPriority } from '../domain/models'

export type ActiveLeafQueueFilter = {
  categoryId?: TaskCategoryId | 'uncategorized'
  priority?: TaskPriority
}

export type ActiveLeafQueueGroupBy = 'none' | 'category'
export type ActiveLeafQueueSortField = 'manual' | 'priority' | 'updatedAt' | 'category'
export type ActiveLeafQueueSort = {
  field: ActiveLeafQueueSortField
  direction: 'asc' | 'desc'
}

export type ActiveLeafQueueGroup = {
  key: string
  label: string
  rows: ActiveLeafDockCard[]
}

const priorityRank: Record<TaskPriority, number> = {
  P0: 0,
  P1: 1,
  P2: 2,
  P3: 3,
}

export function searchActiveLeafQueueRows(
  rows: ActiveLeafDockCard[],
  query: string,
): ActiveLeafDockCard[] {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) return rows

  return rows.filter((row) => row.searchableText.includes(normalizedQuery))
}

export function filterActiveLeafQueueRows(
  rows: ActiveLeafDockCard[],
  filter: ActiveLeafQueueFilter,
): ActiveLeafDockCard[] {
  return rows.filter((row) => {
    if (filter.categoryId) {
      if (filter.categoryId === 'uncategorized') {
        if (row.category) return false
      } else if (row.category?.id !== filter.categoryId) {
        return false
      }
    }

    if (filter.priority && row.priority !== filter.priority) return false

    return true
  })
}

export function sortActiveLeafQueueRows(
  rows: ActiveLeafDockCard[],
  sort: ActiveLeafQueueSort,
): ActiveLeafDockCard[] {
  if (sort.field === 'manual') return rows

  const directionMultiplier = sort.direction === 'desc' ? -1 : 1

  return [...rows].sort((a, b) => {
    let result = 0

    if (sort.field === 'priority') {
      result = priorityRank[a.priority] - priorityRank[b.priority]
    } else if (sort.field === 'updatedAt') {
      result = a.updatedAt.localeCompare(b.updatedAt)
    } else if (sort.field === 'category') {
      result = (a.category?.label ?? 'Uncategorized').localeCompare(b.category?.label ?? 'Uncategorized')
    }

    return result === 0 ? rows.indexOf(a) - rows.indexOf(b) : result * directionMultiplier
  })
}

export function groupActiveLeafQueueRows(
  rows: ActiveLeafDockCard[],
  groupBy: ActiveLeafQueueGroupBy,
): ActiveLeafQueueGroup[] {
  if (groupBy === 'none') {
    return [{ key: 'all', label: 'All', rows }]
  }

  const groups = new Map<string, ActiveLeafQueueGroup>()

  rows.forEach((row) => {
    const key = row.category?.id ?? 'uncategorized'
    const label = row.category?.label ?? 'Uncategorized'
    const group = groups.get(key) ?? { key, label, rows: [] }
    group.rows.push(row)
    groups.set(key, group)
  })

  return [...groups.values()].sort((a, b) => {
    if (a.key === 'uncategorized') return 1
    if (b.key === 'uncategorized') return -1
    return a.label.localeCompare(b.label)
  })
}

export function getActiveLeafQueueRows(
  rows: ActiveLeafDockCard[],
  options: {
    query: string
    filter: ActiveLeafQueueFilter
    sort: ActiveLeafQueueSort
  },
): ActiveLeafDockCard[] {
  return sortActiveLeafQueueRows(
    filterActiveLeafQueueRows(searchActiveLeafQueueRows(rows, options.query), options.filter),
    options.sort,
  )
}

export function isQueueDragReorderEnabled(options: {
  groupBy: ActiveLeafQueueGroupBy
  sort: ActiveLeafQueueSort
}): boolean {
  return options.groupBy === 'none' && options.sort.field === 'manual'
}
