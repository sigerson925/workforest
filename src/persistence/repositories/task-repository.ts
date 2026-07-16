import type { ID, Task } from '../../domain/models'
import { db } from '../db'

export type TaskFieldUpdate = {
  id: ID
  fields: Partial<Task>
}

export class TaskRepository {
  async create(task: Task): Promise<Task> {
    await db.tasks.add(task)
    return task
  }

  async update(task: Task): Promise<Task> {
    await db.tasks.put(task)
    return task
  }

  async bulkUpdate(tasks: Task[]): Promise<Task[]> {
    await db.tasks.bulkPut(tasks)
    return tasks
  }

  async batchUpdateTaskFields(updates: TaskFieldUpdate[]): Promise<void> {
    if (updates.length === 0) return

    await Promise.all(
      updates.map(async ({ id, fields }) => {
        const updatedCount = await db.tasks.update(id, fields)
        if (updatedCount === 0) {
          throw new Error(`Task not found: ${id}`)
        }
      }),
    )
  }

  async getById(taskId: ID): Promise<Task | undefined> {
    return db.tasks.get(taskId)
  }

  async getByProjectId(projectId: ID): Promise<Task[]> {
    return db.tasks.where('projectId').equals(projectId).toArray()
  }

  async getChildren(parentId: ID): Promise<Task[]> {
    return db.tasks.where('parentId').equals(parentId).toArray()
  }

  async getByOwnerId(ownerId: ID): Promise<Task[]> {
    return db.tasks.where('ownerId').equals(ownerId).toArray()
  }

  async delete(taskId: ID): Promise<void> {
    await db.tasks.delete(taskId)
  }

  async getAll(): Promise<Task[]> {
    return db.tasks.toArray()
  }

  async getRootTaskByProjectId(projectId: ID): Promise<Task | undefined> {
    return db.tasks
      .where('projectId')
      .equals(projectId)
      .and((task) => task.parentId === null)
      .first()
  }
}
