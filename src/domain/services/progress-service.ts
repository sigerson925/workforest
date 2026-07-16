import type {
  ActorType,
  EvidenceRef,
  ID,
  ProgressEntry,
  SortDirection,
  TaskEvent,
} from '../models'
import { DomainError } from '../errors'
import { EventRepository, ProgressRepository, TaskRepository } from '../../persistence/repositories'
import { db } from '../../persistence/db'

export type AddProgressInput = {
  taskId: ID
  actorType: ActorType
  actorName?: string
  content: string
  summary?: string
  evidence?: EvidenceRef[]
}

export type ListProgressByTaskInput = {
  taskId: ID
  sort?: {
    field: 'roundIndex' | 'createdAt'
    direction: SortDirection
  }
}

const taskRepository = new TaskRepository()
const progressRepository = new ProgressRepository()
const eventRepository = new EventRepository()

function now(): string {
  return new Date().toISOString()
}

function sortProgress(
  items: ProgressEntry[],
  sort: ListProgressByTaskInput['sort'],
): ProgressEntry[] {
  if (!sort) return items

  const sorted = [...items].sort((a, b) => {
    if (sort.field === 'roundIndex') {
      return a.roundIndex - b.roundIndex
    }

    return a.createdAt.localeCompare(b.createdAt)
  })

  return sort.direction === 'desc' ? sorted.reverse() : sorted
}

export async function addProgress(input: AddProgressInput): Promise<ProgressEntry> {
  const content = input.content.trim()

  if (!content) {
    throw new DomainError('EMPTY_PROGRESS_CONTENT', 'Progress content is required')
  }

  const task = await taskRepository.getById(input.taskId)

  if (!task) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId: input.taskId })
  }

  if (task.status === 'closed') {
    throw new DomainError(
      'CLOSED_TASK_CANNOT_ADD_PROGRESS',
      'Closed task cannot add progress',
      { taskId: input.taskId },
    )
  }

  const timestamp = now()

  return db.transaction('rw', db.progressEntries, db.taskEvents, async () => {
    const maxRoundIndex = await progressRepository.getMaxRoundIndex(task.id)

    const entry: ProgressEntry = {
      id: crypto.randomUUID(),
      taskId: task.id,
      roundIndex: maxRoundIndex + 1,
      actorType: input.actorType,
      actorName: input.actorName,
      content,
      summary: input.summary,
      evidence: input.evidence,
      createdAt: timestamp,
    }

    const event: TaskEvent = {
      id: crypto.randomUUID(),
      projectId: task.projectId,
      taskId: task.id,
      type: 'PROGRESS_ADDED',
      payload: {
        progressEntryId: entry.id,
        roundIndex: entry.roundIndex,
      },
      createdBy: input.actorType,
      createdAt: timestamp,
    }

    await progressRepository.create(entry)
    await eventRepository.create(event)

    return entry
  })
}

export async function listProgressByTask(
  input: ListProgressByTaskInput,
): Promise<ProgressEntry[]> {
  const task = await taskRepository.getById(input.taskId)

  if (!task) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId: input.taskId })
  }

  const items = await progressRepository.getByTaskId(input.taskId)
  return sortProgress(items, input.sort)
}

export async function getLatestProgressByTask(
  taskId: ID,
): Promise<ProgressEntry | undefined> {
  return progressRepository.getLatestByTaskId(taskId)
}
