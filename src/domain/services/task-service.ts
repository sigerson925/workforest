import type {
  ActorType,
  ID,
  OwnerType,
  Task,
  TaskCategoryId,
  TaskEvent,
  TaskPriority,
} from '../models'
import { DomainError } from '../errors'
import { db } from '../../persistence/db'
import { EventRepository, ProjectRepository, TaskRepository } from '../../persistence/repositories'
import { normalizeTaskCategoryId } from '../models/task-category'
import { normalizeTaskDueDate } from '../models/task-due-date'

export type CreateTaskInput = {
  projectId: ID
  parentId?: ID | null
  title: string
  description?: string
  categoryId?: TaskCategoryId | null
  dueDate?: string | null
  ownerType?: OwnerType
  ownerId?: ID
  ownerName?: string
  priority?: TaskPriority
  actor: {
    type: ActorType
    name?: string
  }
}

export type DeriveChildTasksInput = {
  parentId: ID
  children: Array<{
    title: string
    description?: string
    categoryId?: TaskCategoryId | null
    dueDate?: string | null
    ownerType?: OwnerType
    ownerId?: ID
    ownerName?: string
    priority?: TaskPriority
  }>
  actor: {
    type: ActorType
    name?: string
  }
}

export type DeriveChildTasksResult = {
  parentTask: Task
  childTasks: Task[]
}

export type UpdateTaskInput = {
  taskId: ID
  title?: string
  description?: string
  categoryId?: TaskCategoryId | null
  dueDate?: string | null
  ownerType?: OwnerType | null
  ownerId?: ID | null
  ownerName?: string | null
  priority?: TaskPriority
  actor: {
    type: ActorType
    name?: string
  }
}

export type CloseTaskInput = {
  taskId: ID
  actor: {
    type: 'user'
    name?: string
  }
}

export type CloseTaskResult = {
  closedTask: Task
  autoClosedAncestors: Task[]
  events: TaskEvent[]
}

export type ReopenTaskInput = {
  taskId: ID
  actor: {
    type: 'user'
    name?: string
  }
}

export type BatchTaskPriorityUpdate = {
  taskId: ID
  priority: TaskPriority
}

const taskRepository = new TaskRepository()
const eventRepository = new EventRepository()
const projectRepository = new ProjectRepository()

function now(): string {
  return new Date().toISOString()
}

function ensureTitle(title: string): string {
  const normalized = title.trim()

  if (!normalized) {
    throw new DomainError('EMPTY_TASK_TITLE', 'Task title is required')
  }

  return normalized
}

function ensurePriority(priority?: TaskPriority): TaskPriority {
  const normalized = priority ?? 'P2'

  if (!['P0', 'P1', 'P2', 'P3'].includes(normalized)) {
    throw new DomainError('INVALID_TASK_PRIORITY', 'Invalid task priority', {
      priority,
    })
  }

  return normalized
}

function hasOwnInput<K extends PropertyKey>(input: object, key: K): input is object & Record<K, unknown> {
  return Object.prototype.hasOwnProperty.call(input, key)
}

function resolveDueDateForNewTask(
  input: { dueDate?: string | null },
  parentTask?: Task,
): string | undefined {
  if (hasOwnInput(input, 'dueDate') && input.dueDate !== undefined) {
    return normalizeTaskDueDate(input.dueDate as string | null)
  }

  return parentTask?.dueDate
}

export function calculateTaskPriorities(orderedTaskIds: ID[]): Map<ID, TaskPriority> {
  const priorityByTaskId = new Map<ID, TaskPriority>()
  const priorities: TaskPriority[] = ['P0', 'P1', 'P2', 'P3']

  orderedTaskIds.forEach((taskId, index) => {
    priorityByTaskId.set(taskId, priorities[index] ?? 'P3')
  })

  return priorityByTaskId
}

async function appendEvent(event: TaskEvent): Promise<void> {
  await eventRepository.create(event)
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const title = ensureTitle(input.title)
  const priority = ensurePriority(input.priority)
  const categoryId = normalizeTaskCategoryId(input.categoryId)
  const timestamp = now()

  let parentTask: Task | undefined
  const project = await projectRepository.getById(input.projectId)

  if (!project) {
    throw new DomainError('PROJECT_NOT_FOUND', 'Project not found', {
      projectId: input.projectId,
    })
  }

  if (input.parentId) {
    parentTask = await taskRepository.getById(input.parentId)

    if (!parentTask) {
      throw new DomainError('TASK_NOT_FOUND', 'Parent task not found', {
        parentId: input.parentId,
      })
    }

    if (parentTask.isProjectRoot) {
      throw new DomainError('TASK_NOT_FOUND', 'Parent task not found', {
        parentId: input.parentId,
      })
    }

    if (parentTask.status === 'closed') {
      throw new DomainError('PARENT_TASK_CLOSED', 'Closed parent cannot add child', {
        parentId: input.parentId,
      })
    }
  }

  const dueDate =
    parentTask || hasOwnInput(input, 'dueDate')
      ? resolveDueDateForNewTask(input, parentTask)
      : project.dueDate

  const task: Task = {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    parentId: input.parentId ?? null,
    title,
    description: input.description,
    categoryId,
    dueDate,
    status: 'in_progress',
    ownerType: input.ownerType,
    ownerId: input.ownerId,
    ownerName: input.ownerName,
    priority,
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  return db.transaction('rw', db.tasks, db.taskEvents, async () => {
    await taskRepository.create(task)

    await appendEvent({
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'TASK_CREATED',
      payload: parentTask
        ? {
            parentTaskId: parentTask.id,
          }
        : undefined,
      createdBy: input.actor.type,
      createdAt: timestamp,
    })

    if (parentTask) {
      await appendEvent({
        id: crypto.randomUUID(),
        projectId: parentTask.projectId,
        taskId: parentTask.id,
        type: 'TASK_DERIVED_CHILD',
        payload: {
          parentTaskId: parentTask.id,
          childTaskIds: [task.id],
        },
        createdBy: input.actor.type,
        createdAt: timestamp,
      })
    }

    return task
  })
}

export async function deriveChildTasks(
  input: DeriveChildTasksInput,
): Promise<DeriveChildTasksResult> {
  if (input.children.length === 0) {
    throw new DomainError('EMPTY_TASK_TITLE', 'At least one child task is required')
  }

  const parentTask = await taskRepository.getById(input.parentId)

  if (!parentTask) {
    throw new DomainError('TASK_NOT_FOUND', 'Parent task not found', {
      parentId: input.parentId,
    })
  }

  if (parentTask.isProjectRoot) {
    throw new DomainError('TASK_NOT_FOUND', 'Parent task not found', {
      parentId: input.parentId,
    })
  }

  if (parentTask.status === 'closed') {
    throw new DomainError('PARENT_TASK_CLOSED', 'Closed parent cannot add child', {
      parentId: input.parentId,
    })
  }

  const timestamp = now()

  const childTasks: Task[] = input.children.map((child) => ({
    id: crypto.randomUUID(),
    projectId: parentTask.projectId,
    parentId: parentTask.id,
    title: ensureTitle(child.title),
    description: child.description,
    categoryId: normalizeTaskCategoryId(child.categoryId),
    dueDate: resolveDueDateForNewTask(child, parentTask),
    status: 'in_progress',
    ownerType: child.ownerType,
    ownerId: child.ownerId,
    ownerName: child.ownerName,
    priority: ensurePriority(child.priority),
    createdAt: timestamp,
    updatedAt: timestamp,
  }))

  return db.transaction('rw', db.tasks, db.taskEvents, async () => {
    await taskRepository.bulkUpdate(childTasks)

    const childEvents: TaskEvent[] = childTasks.map((task) => ({
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'TASK_CREATED',
      payload: {
        parentTaskId: parentTask.id,
      },
      createdBy: input.actor.type,
      createdAt: timestamp,
    }))

    await eventRepository.bulkCreate(childEvents)

    await appendEvent({
      id: crypto.randomUUID(),
      projectId: parentTask.projectId,
      taskId: parentTask.id,
      type: 'TASK_DERIVED_CHILD',
      payload: {
        parentTaskId: parentTask.id,
        childTaskIds: childTasks.map((task) => task.id),
      },
      createdBy: input.actor.type,
      createdAt: timestamp,
    })

    return {
      parentTask,
      childTasks,
    }
  })
}

export async function updateTask(input: UpdateTaskInput): Promise<Task> {
  const task = await taskRepository.getById(input.taskId)

  if (!task) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId: input.taskId })
  }

  const nextTitle = input.title === undefined ? task.title : ensureTitle(input.title)
  const nextPriority = input.priority === undefined ? task.priority : ensurePriority(input.priority)
  const hasCategoryId = Object.prototype.hasOwnProperty.call(input, 'categoryId')
  const nextCategoryId = hasCategoryId ? normalizeTaskCategoryId(input.categoryId) : task.categoryId
  const hasDueDate = Object.prototype.hasOwnProperty.call(input, 'dueDate')
  const nextDueDate = hasDueDate ? normalizeTaskDueDate(input.dueDate) : task.dueDate
  const hasOwnerType = Object.prototype.hasOwnProperty.call(input, 'ownerType')
  const hasOwnerId = Object.prototype.hasOwnProperty.call(input, 'ownerId')
  const hasOwnerName = Object.prototype.hasOwnProperty.call(input, 'ownerName')
  const timestamp = now()

  const updatedTask: Task = {
    ...task,
    title: nextTitle,
    description: input.description ?? task.description,
    categoryId: nextCategoryId,
    dueDate: nextDueDate,
    ownerType: hasOwnerType ? input.ownerType ?? undefined : task.ownerType,
    ownerId: hasOwnerId ? input.ownerId ?? undefined : task.ownerId,
    ownerName: hasOwnerName ? input.ownerName ?? undefined : task.ownerName,
    priority: nextPriority,
    updatedAt: timestamp,
  }

  const events: TaskEvent[] = []

  if (task.ownerId !== updatedTask.ownerId) {
    events.push({
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'TASK_OWNER_CHANGED',
      payload: {
        fromOwnerId: task.ownerId,
        toOwnerId: updatedTask.ownerId,
      },
      createdBy: input.actor.type,
      createdAt: timestamp,
    })
  }

  if (task.priority !== updatedTask.priority) {
    events.push({
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'TASK_PRIORITY_CHANGED',
      payload: {
        fromPriority: task.priority,
        toPriority: updatedTask.priority,
      },
      createdBy: input.actor.type,
      createdAt: timestamp,
    })
  }

  if (task.categoryId !== updatedTask.categoryId) {
    events.push({
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'TASK_CATEGORY_CHANGED',
      payload: {
        fromCategoryId: task.categoryId,
        toCategoryId: updatedTask.categoryId,
      },
      createdBy: input.actor.type,
      createdAt: timestamp,
    })
  }

  if (task.dueDate !== updatedTask.dueDate) {
    events.push({
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'TASK_DUE_DATE_CHANGED',
      payload: {
        fromDueDate: task.dueDate,
        toDueDate: updatedTask.dueDate,
      },
      createdBy: input.actor.type,
      createdAt: timestamp,
    })
  }

  if (task.title !== updatedTask.title) {
    events.push({
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'TASK_TITLE_CHANGED',
      payload: {
        fromTitle: task.title,
        toTitle: updatedTask.title,
      },
      createdBy: input.actor.type,
      createdAt: timestamp,
    })
  }

  if ((task.description ?? '') !== (updatedTask.description ?? '')) {
    events.push({
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'TASK_DESCRIPTION_CHANGED',
      payload: {
        fromDescription: task.description,
        toDescription: updatedTask.description,
      },
      createdBy: input.actor.type,
      createdAt: timestamp,
    })
  }

  return db.transaction('rw', db.tasks, db.taskEvents, async () => {
    await taskRepository.update(updatedTask)
    if (events.length > 0) {
      await eventRepository.bulkCreate(events)
    }

    return updatedTask
  })
}

export async function batchUpdateTaskPriorities(
  updates: BatchTaskPriorityUpdate[],
  actor: { type: ActorType; name?: string } = { type: 'user' },
): Promise<void> {
  if (updates.length === 0) return

  const normalizedUpdates = updates.map((update) => ({
    taskId: update.taskId,
    priority: ensurePriority(update.priority),
  }))
  const timestamp = now()

  await db.transaction('rw', db.tasks, db.taskEvents, async () => {
    const existingTasks = await Promise.all(
      normalizedUpdates.map((update) => taskRepository.getById(update.taskId)),
    )

    const changedUpdates: Array<{ task: Task; priority: TaskPriority }> = []

    normalizedUpdates.forEach((update, index) => {
      const task = existingTasks[index]

      if (!task) {
        throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId: update.taskId })
      }

      if (task.priority !== update.priority) {
        changedUpdates.push({ task, priority: update.priority })
      }
    })

    if (changedUpdates.length === 0) return

    await taskRepository.batchUpdateTaskFields(
      changedUpdates.map(({ task, priority }) => ({
        id: task.id,
        fields: {
          priority,
          updatedAt: timestamp,
        },
      })),
    )

    await eventRepository.bulkCreate(
      changedUpdates.map(({ task, priority }) => ({
        id: crypto.randomUUID(),
        projectId: task.projectId,
        taskId: task.id,
        type: 'TASK_PRIORITY_CHANGED',
        payload: {
          fromPriority: task.priority,
          toPriority: priority,
        },
        createdBy: actor.type,
        createdAt: timestamp,
      })),
    )
  })
}

export async function closeTask(input: CloseTaskInput): Promise<CloseTaskResult> {
  const task = await taskRepository.getById(input.taskId)

  if (!task) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId: input.taskId })
  }

  if (task.status === 'closed') {
    return {
      closedTask: task,
      autoClosedAncestors: [],
      events: [],
    }
  }

  return db.transaction('rw', db.tasks, db.taskEvents, async () => {
    const timestamp = now()
    const directChildren = await taskRepository.getChildren(task.id)

    if (directChildren.some((child) => child.status === 'in_progress')) {
      throw new DomainError(
        'TASK_HAS_OPEN_CHILDREN',
        'Task has in-progress children and cannot be closed',
        {
          taskId: task.id,
          openChildTaskIds: directChildren
            .filter((child) => child.status === 'in_progress')
            .map((child) => child.id),
        },
      )
    }

    const closedTask: Task = {
      ...task,
      status: 'closed',
      closedAt: timestamp,
      updatedAt: timestamp,
    }

    await taskRepository.update(closedTask)

    const events: TaskEvent[] = [
      {
        id: crypto.randomUUID(),
        projectId: closedTask.projectId,
        taskId: closedTask.id,
        type: 'TASK_CLOSED',
        payload: {},
        createdBy: input.actor.type,
        createdAt: timestamp,
      },
    ]

    const autoClosedAncestors: Task[] = []
    let currentParentId = task.parentId

    while (currentParentId) {
      const parent = await taskRepository.getById(currentParentId)
      if (!parent || parent.status === 'closed') break

      const parentChildren = await taskRepository.getChildren(parent.id)
      if (parentChildren.length === 0) break

      const allClosed = parentChildren.every((child) => child.status === 'closed')
      if (!allClosed) break

      const closedParent: Task = {
        ...parent,
        status: 'closed',
        closedAt: timestamp,
        updatedAt: timestamp,
      }

      await taskRepository.update(closedParent)

      autoClosedAncestors.push(closedParent)
      events.push({
        id: crypto.randomUUID(),
        projectId: parent.projectId,
        taskId: parent.id,
        type: 'TASK_AUTO_CLOSED_BY_CHILDREN',
        payload: {
          reason: 'all_children_closed',
          childTaskIds: parentChildren.map((child) => child.id),
        },
        createdBy: 'system',
        createdAt: timestamp,
      })

      currentParentId = parent.parentId
    }

    await eventRepository.bulkCreate(events)

    return {
      closedTask,
      autoClosedAncestors,
      events,
    }
  })
}

export async function reopenTask(input: ReopenTaskInput): Promise<Task> {
  const task = await taskRepository.getById(input.taskId)

  if (!task) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId: input.taskId })
  }

  if (task.status === 'in_progress') {
    return task
  }

  return db.transaction('rw', db.tasks, db.taskEvents, async () => {
    const timestamp = now()
    const taskChainToOpen: Task[] = []

    let current: Task | undefined = task

    while (current) {
      if (current.status === 'closed') {
        taskChainToOpen.push(current)
      }

      current = current.parentId ? await taskRepository.getById(current.parentId) : undefined
    }

    const reopenedTasks: Task[] = taskChainToOpen.map((item) => ({
      ...item,
      status: 'in_progress',
      closedAt: undefined,
      updatedAt: timestamp,
    }))

    await taskRepository.bulkUpdate(reopenedTasks)

    await eventRepository.create({
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'TASK_REOPENED',
      payload: {
        reopenedTaskIds: reopenedTasks.map((item) => item.id),
      },
      createdBy: input.actor.type,
      createdAt: timestamp,
    })

    return reopenedTasks[0]
  })
}
