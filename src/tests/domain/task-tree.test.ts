import { describe, expect, it } from 'vitest'
import type { Task } from '../../domain/models/task'
import {
  buildChildrenMap,
  canCloseTask,
  getAncestors,
  getChildrenProgress,
  getDescendants,
  getTaskPath,
  isLeafTask,
} from '../../domain/logic/task-tree'

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 'task-id',
    projectId: 'project-id',
    parentId: null,
    title: 'Task',
    status: 'in_progress',
    priority: 'P2',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('task-tree logic', () => {
  it('builds task path from root to current task', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root', title: 'Root' }),
      makeTask({ id: 'a', parentId: 'root', title: 'A' }),
      makeTask({ id: 'b', parentId: 'a', title: 'B' }),
    ]

    const path = getTaskPath('b', tasks)
    expect(path.map((task) => task.id)).toEqual(['root', 'a', 'b'])
  })

  it('returns ancestors without the current task', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root' }),
      makeTask({ id: 'a', parentId: 'root' }),
      makeTask({ id: 'b', parentId: 'a' }),
    ]

    const ancestors = getAncestors('b', tasks)
    expect(ancestors.map((task) => task.id)).toEqual(['root', 'a'])
  })

  it('returns descendants across multiple levels', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root' }),
      makeTask({ id: 'a', parentId: 'root' }),
      makeTask({ id: 'b', parentId: 'root' }),
      makeTask({ id: 'c', parentId: 'a' }),
    ]

    const childrenMap = buildChildrenMap(tasks)
    const descendants = getDescendants('root', childrenMap)
    expect(descendants.map((task) => task.id).sort()).toEqual(['a', 'b', 'c'])
  })

  it('calculates direct children progress correctly', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root' }),
      makeTask({ id: 'a', parentId: 'root', status: 'closed', closedAt: '2026-01-01T01:00:00.000Z' }),
      makeTask({ id: 'b', parentId: 'root', status: 'in_progress' }),
      makeTask({ id: 'c', parentId: 'a', status: 'closed', closedAt: '2026-01-01T02:00:00.000Z' }),
    ]

    const progress = getChildrenProgress('root', tasks)
    expect(progress).toEqual({ total: 2, closed: 1 })
  })

  it('identifies active leaf tasks by status and children', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root' }),
      makeTask({ id: 'child', parentId: 'root' }),
    ]

    const childrenMap = buildChildrenMap(tasks)

    const root = tasks.find((task) => task.id === 'root')
    const child = tasks.find((task) => task.id === 'child')

    expect(root).toBeDefined()
    expect(child).toBeDefined()

    expect(isLeafTask(root as Task, childrenMap)).toBe(false)
    expect(isLeafTask(child as Task, childrenMap)).toBe(true)
  })

  it('prevents closing task when it has in-progress direct child', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root' }),
      makeTask({ id: 'child-open', parentId: 'root', status: 'in_progress' }),
      makeTask({ id: 'child-closed', parentId: 'root', status: 'closed', closedAt: '2026-01-01T01:00:00.000Z' }),
    ]

    expect(canCloseTask('root', tasks)).toBe(false)
  })

  it('allows closing task when all direct children are closed', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root' }),
      makeTask({ id: 'child-a', parentId: 'root', status: 'closed', closedAt: '2026-01-01T01:00:00.000Z' }),
      makeTask({ id: 'child-b', parentId: 'root', status: 'closed', closedAt: '2026-01-01T02:00:00.000Z' }),
    ]

    expect(canCloseTask('root', tasks)).toBe(true)
  })
})
