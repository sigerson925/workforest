import type { ID, ISODateTime, Project } from '../../domain/models'
import { db } from '../db'

function isVisibleProject(project: Project): boolean {
  return !project.hiddenAt
}

export class ProjectRepository {
  async create(project: Project): Promise<Project> {
    await db.projects.add(project)
    return project
  }

  async update(project: Project): Promise<Project> {
    await db.projects.put(project)
    return project
  }

  async getById(projectId: ID): Promise<Project | undefined> {
    return db.projects.get(projectId)
  }

  async list(): Promise<Project[]> {
    return db.projects.orderBy('updatedAt').reverse().toArray()
  }

  async listVisible(): Promise<Project[]> {
    const projects = await this.list()
    return projects.filter(isVisibleProject)
  }

  async setHiddenAt(projectId: ID, hiddenAt: ISODateTime | undefined, updatedAt: ISODateTime): Promise<Project | undefined> {
    const project = await this.getById(projectId)
    if (!project) return undefined

    const updated: Project = {
      ...project,
      hiddenAt,
      updatedAt,
    }

    return this.update(updated)
  }

  async delete(projectId: ID): Promise<void> {
    await db.projects.delete(projectId)
  }

  async deleteWorktreeData(projectId: ID): Promise<void> {
    await db.transaction('rw', db.projects, db.tasks, db.progressEntries, db.taskEvents, async () => {
      const projectTasks = await db.tasks.where('projectId').equals(projectId).toArray()
      const taskIds = projectTasks.map((task) => task.id)

      if (taskIds.length > 0) {
        await db.progressEntries.where('taskId').anyOf(taskIds).delete()
      }

      await db.taskEvents.where('projectId').equals(projectId).delete()
      await db.tasks.where('projectId').equals(projectId).delete()
      await db.projects.delete(projectId)
    })
  }

  async getAll(): Promise<Project[]> {
    return db.projects.toArray()
  }
}
