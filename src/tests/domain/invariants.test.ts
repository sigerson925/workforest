import { describe, expect, it } from 'vitest'
import type { Task } from '../../domain/models/task'
import { validateTaskTreeInvariants } from '../../domain/logic/invariants'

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

describe('task tree invariants', () => {
  it('reports violation when closed task has open descendant', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root', status: 'closed', closedAt: '2026-01-01T01:00:00.000Z' }),
      makeTask({ id: 'child', parentId: 'root', status: 'in_progress' }),
    ]

    const violations = validateTaskTreeInvariants(tasks)

    expect(violations).toHaveLength(1)
    expect(violations[0]).toEqual({
      type: 'CLOSED_TASK_HAS_OPEN_DESCENDANT',
      taskId: 'root',
      relatedTaskIds: ['child'],
    })
  })

  it('reports missing closedAt for closed task', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root', status: 'closed' }),
    ]

    const violations = validateTaskTreeInvariants(tasks)

    expect(violations).toEqual([
      {
        type: 'CLOSED_TASK_MISSING_CLOSED_AT',
        taskId: 'root',
      },
    ])
  })

  it('reports invalid closedAt on in-progress task', () => {
    const tasks: Task[] = [
      makeTask({ id: 'task', status: 'in_progress', closedAt: '2026-01-01T01:00:00.000Z' }),
    ]

    const violations = validateTaskTreeInvariants(tasks)

    expect(violations).toEqual([
      {
        type: 'IN_PROGRESS_TASK_HAS_CLOSED_AT',
        taskId: 'task',
      },
    ])
  })

  it('returns no violations for valid task tree', () => {
    const tasks: Task[] = [
      makeTask({ id: 'root', status: 'in_progress' }),
      makeTask({ id: 'a', parentId: 'root', status: 'closed', closedAt: '2026-01-01T01:00:00.000Z' }),
      makeTask({ id: 'b', parentId: 'root', status: 'in_progress' }),
    ]

    const violations = validateTaskTreeInvariants(tasks)
    expect(violations).toEqual([])
  })
})
