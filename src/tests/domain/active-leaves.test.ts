import { describe, it, expect } from 'vitest'
import { getActiveLeafTasksFromList } from '../../domain/logic/active-leaves'
import type { Task } from '../../domain/models/task'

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

describe('Active Leaf Tasks', () => {
  it('returns tasks with no children and in_progress only', () => {
    const tasks: Task[] = [
      makeTask({ id: '1', title: 'Root', priority: 'P0' }),
      makeTask({ id: '2', parentId: '1', title: 'Child', priority: 'P1' }),
      makeTask({
        id: '3',
        parentId: '1',
        title: 'Child Closed',
        status: 'closed',
        priority: 'P1',
        closedAt: '2026-01-01T01:00:00.000Z',
      }),
      makeTask({ id: '4', title: 'Leaf', priority: 'P2' }),
    ]

    const leaves = getActiveLeafTasksFromList(tasks)
    expect(leaves.map((task) => task.id).sort()).toEqual(['2', '4'].sort())
  })

  it('does not include a closed task even when it has no children', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root' }),
      makeTask({
        id: 'leaf-closed',
        parentId: 'root',
        status: 'closed',
        closedAt: '2026-01-01T01:00:00.000Z',
      }),
    ]

    const leaves = getActiveLeafTasksFromList(tasks)
    expect(leaves.map((task) => task.id)).toEqual([])
  })

  it('removes a parent from active leaves once it has children', () => {
    const parent = makeTask({ id: 'parent', title: 'Parent' })
    const child = makeTask({ id: 'child', parentId: 'parent', title: 'Child' })

    const leaves = getActiveLeafTasksFromList([parent, child])
    expect(leaves.map((task) => task.id)).toEqual(['child'])
  })
})
