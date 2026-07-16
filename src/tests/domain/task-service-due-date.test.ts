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

describe('task service due date support', () => {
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

  it('persists a valid due date when creating a top-level task', async () => {
    const task = await createTask({
      projectId: 'project-1',
      title: 'Due task',
      dueDate: '2026-06-21',
      actor: { type: 'user' },
    })

    expect(task.dueDate).toBe('2026-06-21')
    expect(mocks.createTaskRecord).toHaveBeenCalledWith(expect.objectContaining({ dueDate: '2026-06-21' }))
  })

  it('inherits project due date for top-level task creation when due date is omitted', async () => {
    mocks.getProjectById.mockResolvedValueOnce({
      id: 'project-1',
      name: 'Project One',
      dueDate: '2026-06-30',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })

    const task = await createTask({
      projectId: 'project-1',
      title: 'Top-level task',
      actor: { type: 'user' },
    })

    expect(task.parentId).toBeNull()
    expect(task.dueDate).toBe('2026-06-30')
  })

  it('allows top-level task creation to clear inherited project due date', async () => {
    mocks.getProjectById.mockResolvedValueOnce({
      id: 'project-1',
      name: 'Project One',
      dueDate: '2026-06-30',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })

    const task = await createTask({
      projectId: 'project-1',
      title: 'Top-level task',
      dueDate: null,
      actor: { type: 'user' },
    })

    expect(task.dueDate).toBeUndefined()
  })

  it('inherits parent due date for child creation when due date is omitted', async () => {
    mocks.getTaskById.mockResolvedValueOnce(makeTask({ id: 'parent', dueDate: '2026-06-21' }))

    const task = await createTask({
      projectId: 'project-1',
      parentId: 'parent',
      title: 'Child task',
      actor: { type: 'user' },
    })

    expect(task.dueDate).toBe('2026-06-21')
  })

  it('allows child creation to override or clear inherited due date', async () => {
    mocks.getTaskById
      .mockResolvedValueOnce(makeTask({ id: 'parent', dueDate: '2026-06-21' }))
      .mockResolvedValueOnce(makeTask({ id: 'parent', dueDate: '2026-06-21' }))

    const overridden = await createTask({
      projectId: 'project-1',
      parentId: 'parent',
      title: 'Override child',
      dueDate: '2026-06-25',
      actor: { type: 'user' },
    })
    const cleared = await createTask({
      projectId: 'project-1',
      parentId: 'parent',
      title: 'Infinite child',
      dueDate: null,
      actor: { type: 'user' },
    })

    expect(overridden.dueDate).toBe('2026-06-25')
    expect(cleared.dueDate).toBeUndefined()
  })

  it('treats an omitted child due date in split task as inheritance rather than clearing it', async () => {
    mocks.getTaskById.mockResolvedValueOnce(makeTask({ id: 'parent', dueDate: '2026-06-21' }))

    const result = await deriveChildTasks({
      parentId: 'parent',
      children: [
        { title: 'Inherited from omitted field', dueDate: undefined },
      ],
      actor: { type: 'user' },
    })

    expect(result.childTasks).toHaveLength(1)
    expect(result.childTasks[0]?.dueDate).toBe('2026-06-21')
  })

  it('inherits, overrides, and clears due dates when splitting a task', async () => {
    mocks.getTaskById.mockResolvedValueOnce(makeTask({ id: 'parent', dueDate: '2026-06-21' }))

    const result = await deriveChildTasks({
      parentId: 'parent',
      children: [
        { title: 'Inherited' },
        { title: 'Overridden', dueDate: '2026-06-25' },
        { title: 'Infinite', dueDate: null },
      ],
      actor: { type: 'user' },
    })

    expect(result.childTasks.map((task) => task.dueDate)).toEqual(['2026-06-21', '2026-06-25', undefined])
  })

  it('rejects invalid due dates before mutating task records', async () => {
    await expect(
      createTask({
        projectId: 'project-1',
        title: 'Invalid due date task',
        dueDate: '2026-02-30',
        actor: { type: 'user' },
      }),
    ).rejects.toMatchObject({ code: 'INVALID_TASK_DUE_DATE' })

    expect(mocks.createTaskRecord).not.toHaveBeenCalled()
    expect(mocks.createEvent).not.toHaveBeenCalled()
  })

  it('updates, clears, and records due date changes', async () => {
    mocks.getTaskById.mockResolvedValueOnce(makeTask({ dueDate: '2026-06-21' }))

    const updated = await updateTask({
      taskId: 'task-1',
      dueDate: null,
      actor: { type: 'user' },
    })

    expect(updated.dueDate).toBeUndefined()
    expect(mocks.updateTaskRecord).toHaveBeenCalledWith(expect.objectContaining({ dueDate: undefined }))
    expect(mocks.bulkCreateEvents).toHaveBeenCalledWith([
      expect.objectContaining({
        type: 'TASK_DUE_DATE_CHANGED',
        payload: {
          fromDueDate: '2026-06-21',
          toDueDate: undefined,
        },
      }),
    ])
  })
})
