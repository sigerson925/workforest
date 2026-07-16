import type { Task } from '../models/task'

export function getActiveLeafTasksFromList(tasks: Task[]): Task[] {
  const visibleTasks = tasks.filter((task) => !task.isProjectRoot)
  const childrenCountMap = new Map<string, number>()

  for (const task of visibleTasks) {
    if (!task.parentId) continue

    childrenCountMap.set(
      task.parentId,
      (childrenCountMap.get(task.parentId) ?? 0) + 1,
    )
  }

  return visibleTasks.filter((task) => {
    const hasChildren = (childrenCountMap.get(task.id) ?? 0) > 0
    return task.status === 'in_progress' && !hasChildren
  })
}
