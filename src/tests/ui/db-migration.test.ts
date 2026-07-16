import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { TaskLabelTypePreference } from '../../domain/models'
import { db } from '../../persistence/db'
import { TaskLabelTypeRepository } from '../../persistence/repositories/task-label-type-repository'

const DATABASE_NAME = 'AgentWorkTreeDB'
const timestamp = '2026-07-16T00:00:00.000Z'

const versionSevenStores = {
  projects: 'id, name, updatedAt, hiddenAt',
  tasks: 'id, projectId, parentId, status, ownerId, priority, categoryId, dueDate, updatedAt, closedAt',
  progressEntries: 'id, taskId, roundIndex, createdAt',
  taskEvents: 'id, projectId, taskId, type, createdAt',
  agents: 'id, name, updatedAt',
}

describe.sequential('Dexie task label preference migration', () => {
  beforeEach(async () => {
    db.close()
    await Dexie.delete(DATABASE_NAME)
  })

  afterEach(async () => {
    db.close()
    await Dexie.delete(DATABASE_NAME)
  })

  it('upgrades version 7 data without changing existing records', async () => {
    const legacyDb = new Dexie(DATABASE_NAME)
    legacyDb.version(7).stores(versionSevenStores)
    await legacyDb.open()

    await Promise.all([
      legacyDb.table('projects').put({
        id: 'project-1',
        name: 'Existing Worktree',
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
      legacyDb.table('tasks').put({
        id: 'task-1',
        projectId: 'project-1',
        parentId: null,
        title: 'Existing Task',
        status: 'in_progress',
        priority: 'P1',
        categoryId: 'bug',
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
      legacyDb.table('progressEntries').put({
        id: 'progress-1',
        taskId: 'task-1',
        roundIndex: 1,
        content: 'Existing progress',
        actorType: 'user',
        createdAt: timestamp,
      }),
      legacyDb.table('taskEvents').put({
        id: 'event-1',
        projectId: 'project-1',
        taskId: 'task-1',
        type: 'TASK_CREATED',
        createdAt: timestamp,
      }),
      legacyDb.table('agents').put({
        id: 'agent-1',
        name: 'Existing Agent',
        wipLimit: 3,
        avatarColor: '#123456',
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
    ])
    legacyDb.close()

    await db.open()

    expect(db.verno).toBe(8)
    await expect(db.projects.get('project-1')).resolves.toMatchObject({ name: 'Existing Worktree' })
    await expect(db.tasks.get('task-1')).resolves.toMatchObject({ title: 'Existing Task', categoryId: 'bug' })
    await expect(db.progressEntries.get('progress-1')).resolves.toMatchObject({ content: 'Existing progress' })
    await expect(db.taskEvents.get('event-1')).resolves.toMatchObject({ type: 'TASK_CREATED' })
    await expect(db.agents.get('agent-1')).resolves.toMatchObject({ name: 'Existing Agent' })
    await expect(db.taskLabelTypePreferences.toArray()).resolves.toEqual([])
  })

  it('rolls back the clear when an atomic replacement cannot bulk-put every row', async () => {
    await db.open()
    const repository = new TaskLabelTypeRepository()
    const existing: TaskLabelTypePreference = {
      id: 'bug',
      label: 'Existing Defect',
      color: '#123456',
      updatedAt: timestamp,
    }
    await db.taskLabelTypePreferences.put(existing)

    const invalidPreferences = [
      {
        id: 'feature',
        label: 'Capability',
        color: '#654321',
        updatedAt: timestamp,
      },
      {
        label: 'Missing primary key',
        color: '#abcdef',
        updatedAt: timestamp,
      },
    ] as TaskLabelTypePreference[]

    await expect(repository.replaceAll(invalidPreferences)).rejects.toBeTruthy()
    await expect(db.taskLabelTypePreferences.toArray()).resolves.toEqual([existing])
  })
})
