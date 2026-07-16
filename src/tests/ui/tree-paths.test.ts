import { describe, expect, it } from 'vitest'
import type { Task } from '../../domain/models/task'
import { getActiveConnectorIds, getTaskProjectId } from '../../utils/tree-paths'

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

describe('tree path utilities', () => {
  it('returns connector ids from root to the selected task', () => {
    const tasks = [
      makeTask({ id: 'root' }),
      makeTask({ id: 'a', parentId: 'root' }),
      makeTask({ id: 'b', parentId: 'a' }),
      makeTask({ id: 'sibling', parentId: 'root' }),
    ]

    expect([...getActiveConnectorIds(tasks, 'b')]).toEqual(['root-a', 'a-b'])
  })

  it('returns an empty active path when selection is cleared', () => {
    const tasks = [makeTask({ id: 'root' })]

    expect([...getActiveConnectorIds(tasks, null)]).toEqual([])
  })

  it('finds the project that owns a task', () => {
    const tasks = [
      makeTask({ id: 'first', projectId: 'project-a' }),
      makeTask({ id: 'second', projectId: 'project-b' }),
    ]

    expect(getTaskProjectId(tasks, 'second')).toBe('project-b')
    expect(getTaskProjectId(tasks, 'missing')).toBeNull()
  })
})
