import type { ID, Project, Task } from '../models'

export function isWorktreeVisible(project: Project): boolean {
  return !project.hiddenAt
}

export function getVisibleWorktreeIds(projects: Project[]): Set<ID> {
  return new Set(projects.filter(isWorktreeVisible).map((project) => project.id))
}

export function isTaskInVisibleWorktree(task: Task, visibleWorktreeIds: Set<ID>): boolean {
  return visibleWorktreeIds.has(task.projectId)
}

export function filterTasksToVisibleWorktrees(tasks: Task[], projects: Project[]): Task[] {
  const visibleWorktreeIds = getVisibleWorktreeIds(projects)
  return tasks.filter((task) => isTaskInVisibleWorktree(task, visibleWorktreeIds))
}
