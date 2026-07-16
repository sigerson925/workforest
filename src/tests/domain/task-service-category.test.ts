import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Task } from '../../domain/models'

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  createTaskRecord: vi.fn(),
  updateTaskRecord: vi.fn(),
  bulkUpdateTasks: vi.fn(),
  getTaskById: vi.fn(),
  getProjectById: vi.fn(),
  getChildren: vi.fn(),
  createEvent: vi.fn(),
  bulkCreateEvents: vi.fn(),
}))

vi.mock('../../persistence/db', () => ({
  db: {
    tasks: {},
    taskEvents: {},
    transaction: mocks.transaction,
  },
}))

vi.mock('../../persistence/repositories', () => ({
  TaskRepository: vi.fn(function TaskRepository() {
    return {
      create: mocks.createTaskRecord,
      update: mocks.updateTaskRecord,
      bulkUpdate: mocks.bulkUpdateTasks,
      getById: mocks.getTaskById,
      getChildren: mocks.getChildren,
      batchUpdateTaskFields: vi.fn(),
    }
  }),
  EventRepository: vi.fn(function EventRepository() {
    return {
      create: mocks.createEvent,
      bulkCreate: mocks.bulkCreateEvents,
    }
  }),
  ProjectRepository: vi.fn(function ProjectRepository() {
    return {
      getById: mocks.getProjectById,
    }
  }),
}))

import { createTask, deriveChildTasks, updateTask } from '../../domain/services/task-service'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    projectId: 'project-1',
    parentId: null,
    title: 'Task',
    status: 'in_progress',
    priority: 'P2',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('task service category support', () => {
  beforeEach(() => {
    mocks.transaction.mockReset()
    mocks.transaction.mockImplementation(async (...args: unknown[]) => {
      const callback = args.at(-1)
      if (typeof callback !== 'function') throw new Error('missing transaction callback')
      return callback()
    })
    mocks.createTaskRecord.mockReset()
    mocks.updateTaskRecord.mockReset()
    mocks.bulkUpdateTasks.mockReset()
    mocks.getTaskById.mockReset()
    mocks.getProjectById.mockReset()
    mocks.getChildren.mockReset()
    mocks.createEvent.mockReset()
    mocks.bulkCreateEvents.mockReset()
    mocks.createTaskRecord.mockImplementation(async (task) => task)
    mocks.updateTaskRecord.mockImplementation(async (task) => task)
    mocks.bulkUpdateTasks.mockImplementation(async (tasks) => tasks)
    mocks.createEvent.mockImplementation(async (event) => event)
    mocks.bulkCreateEvents.mockImplementation(async (events) => events)
    mocks.getProjectById.mockResolvedValue({
      id: 'project-1',
      name: 'Project One',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })
  })

  it('persists a valid category when creating a task', async () => {
    const task = await createTask({
      projectId: 'project-1',
      title: 'Fix active queue row',
      categoryId: 'bug',
      actor: { type: 'user' },
    })

    expect(task.categoryId).toBe('bug')
    expect(mocks.createTaskRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Fix active queue row',
        categoryId: 'bug',
      }),
    )
  })

  it('rejects invalid categories before creating a task', async () => {
    await expect(
      createTask({
        projectId: 'project-1',
        title: 'Invalid category task',
        categoryId: 'sales' as never,
        actor: { type: 'user' },
      }),
    ).rejects.toMatchObject({ code: 'INVALID_TASK_CATEGORY' })

    expect(mocks.createTaskRecord).not.toHaveBeenCalled()
    expect(mocks.createEvent).not.toHaveBeenCalled()
  })

  it('persists mixed child categories when splitting a task', async () => {
    mocks.getTaskById.mockResolvedValueOnce(makeTask({ id: 'parent' }))

    const result = await deriveChildTasks({
      parentId: 'parent',
      children: [
        { title: 'Implement queue', categoryId: 'feature' },
        { title: 'Write docs' },
      ],
      actor: { type: 'user' },
    })

    expect(result.childTasks.map((task) => task.categoryId)).toEqual(['feature', undefined])
    expect(mocks.bulkUpdateTasks).toHaveBeenCalledWith([
      expect.objectContaining({ title: 'Implement queue', categoryId: 'feature' }),
      expect.objectContaining({ title: 'Write docs', categoryId: undefined }),
    ])
  })

  it('fails split atomically when a child category is invalid', async () => {
    mocks.getTaskById.mockResolvedValueOnce(makeTask({ id: 'parent' }))

    await expect(
      deriveChildTasks({
        parentId: 'parent',
        children: [
          { title: 'Valid', categoryId: 'feature' },
          { title: 'Invalid', categoryId: 'sales' as never },
        ],
        actor: { type: 'user' },
      }),
    ).rejects.toMatchObject({ code: 'INVALID_TASK_CATEGORY' })

    expect(mocks.bulkUpdateTasks).not.toHaveBeenCalled()
    expect(mocks.bulkCreateEvents).not.toHaveBeenCalled()
  })

  it('updates, clears, and records category changes', async () => {
    mocks.getTaskById.mockResolvedValueOnce(makeTask({ categoryId: 'bug' }))

    const updated = await updateTask({
      taskId: 'task-1',
      categoryId: null,
      actor: { type: 'user' },
    })

    expect(updated.categoryId).toBeUndefined()
    expect(mocks.updateTaskRecord).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: undefined }),
    )
    expect(mocks.bulkCreateEvents).toHaveBeenCalledWith([
      expect.objectContaining({
        type: 'TASK_CATEGORY_CHANGED',
        payload: {
          fromCategoryId: 'bug',
          toCategoryId: undefined,
        },
      }),
    ])
  })
})
