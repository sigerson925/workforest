import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Task } from '../../domain/models/task'
import {
  batchUpdateTaskPriorities,
  calculateTaskPriorities,
} from '../../domain/services/task-service'

const mocks = vi.hoisted(() => ({
  batchUpdateTaskFields: vi.fn(),
  bulkCreateEvents: vi.fn(),
  getTaskById: vi.fn(),
  transaction: vi.fn(),
}))

vi.mock('../../persistence/db', () => ({
  db: {
    tasks: 'tasks-table',
    taskEvents: 'task-events-table',
    transaction: mocks.transaction,
  },
}))

vi.mock('../../persistence/repositories', () => ({
  EventRepository: vi.fn(function EventRepository() {
    return {
      bulkCreate: mocks.bulkCreateEvents,
      create: vi.fn(),
    }
  }),
  TaskRepository: vi.fn(function TaskRepository() {
    return {
      batchUpdateTaskFields: mocks.batchUpdateTaskFields,
      getById: mocks.getTaskById,
    }
  }),
  ProjectRepository: vi.fn(function ProjectRepository() {
    return {
      getById: vi.fn(),
    }
  }),
}))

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

describe('task priority ordering', () => {
  beforeEach(() => {
    mocks.batchUpdateTaskFields.mockReset()
    mocks.bulkCreateEvents.mockReset()
    mocks.getTaskById.mockReset()
    mocks.transaction.mockReset()
    mocks.transaction.mockImplementation(
      async (_mode: string, _tasksTable: unknown, _eventsTable: unknown, callback: () => Promise<unknown>) =>
        callback(),
    )
  })

  it('maps ordered task ids to capped priorities', () => {
    const priorities = calculateTaskPriorities(['a', 'b', 'c', 'd', 'e', 'f'])

    expect([...priorities.entries()]).toEqual([
      ['a', 'P0'],
      ['b', 'P1'],
      ['c', 'P2'],
      ['d', 'P3'],
      ['e', 'P3'],
      ['f', 'P3'],
    ])
  })

  it('updates changed priorities in one transaction and records priority events', async () => {
    const tasks = new Map([
      ['a', makeTask({ id: 'a', priority: 'P3', projectId: 'project-a' })],
      ['b', makeTask({ id: 'b', priority: 'P1', projectId: 'project-b' })],
      ['c', makeTask({ id: 'c', priority: 'P0', projectId: 'project-a' })],
    ])

    mocks.getTaskById.mockImplementation(async (taskId: string) => tasks.get(taskId))

    await batchUpdateTaskPriorities([
      { taskId: 'a', priority: 'P0' },
      { taskId: 'b', priority: 'P1' },
      { taskId: 'c', priority: 'P2' },
    ])

    expect(mocks.transaction).toHaveBeenCalledTimes(1)
    expect(mocks.batchUpdateTaskFields).toHaveBeenCalledWith([
      {
        id: 'a',
        fields: expect.objectContaining({ priority: 'P0' }),
      },
      {
        id: 'c',
        fields: expect.objectContaining({ priority: 'P2' }),
      },
    ])
    expect(mocks.bulkCreateEvents).toHaveBeenCalledWith([
      expect.objectContaining({
        projectId: 'project-a',
        taskId: 'a',
        type: 'TASK_PRIORITY_CHANGED',
        payload: {
          fromPriority: 'P3',
          toPriority: 'P0',
        },
        createdBy: 'user',
      }),
      expect.objectContaining({
        projectId: 'project-a',
        taskId: 'c',
        type: 'TASK_PRIORITY_CHANGED',
        payload: {
          fromPriority: 'P0',
          toPriority: 'P2',
        },
        createdBy: 'user',
      }),
    ])
  })
})
