import type { ID, TaskEvent } from '../models'
import { DomainError } from '../errors'
import { EventRepository, TaskRepository } from '../../persistence/repositories'

export type ListTaskEventsInput = {
  taskId: ID
  limit?: number
}

export type ListRecentEventsInput = {
  projectId: ID
  limit?: number
}

const eventRepository = new EventRepository()
const taskRepository = new TaskRepository()

export async function listTaskEvents(input: ListTaskEventsInput): Promise<TaskEvent[]> {
  const task = await taskRepository.getById(input.taskId)

  if (!task) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', {
      taskId: input.taskId,
    })
  }

  const events = await eventRepository.getByTaskId(input.taskId)
  return typeof input.limit === 'number' ? events.slice(0, input.limit) : events
}

export async function listRecentEvents(input: ListRecentEventsInput): Promise<TaskEvent[]> {
  return eventRepository.getRecent(input.projectId, input.limit ?? 20)
}
