import type { ID, TaskEvent } from '../../domain/models'
import { db } from '../db'

export class EventRepository {
  async getAll(): Promise<TaskEvent[]> {
    return db.taskEvents.toArray()
  }

  async create(event: TaskEvent): Promise<TaskEvent> {
    await db.taskEvents.add(event)
    return event
  }

  async bulkCreate(events: TaskEvent[]): Promise<TaskEvent[]> {
    await db.taskEvents.bulkAdd(events)
    return events
  }

  async getByTaskId(taskId: ID): Promise<TaskEvent[]> {
    return db.taskEvents.where('taskId').equals(taskId).reverse().sortBy('createdAt')
  }

  async getRecent(projectId: ID, limit: number): Promise<TaskEvent[]> {
    const items = await db.taskEvents
      .where('projectId')
      .equals(projectId)
      .reverse()
      .sortBy('createdAt')

    return items.slice(0, limit)
  }

  async getRecentAcrossProjects(limit = 50): Promise<TaskEvent[]> {
    return db.taskEvents.orderBy('createdAt').reverse().limit(limit).toArray()
  }
}
