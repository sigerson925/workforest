import type { ID } from '../models/types'
import type { Task } from '../models/task'

export type ChildrenProgress = {
  total: number
  closed: number
}

export function buildTaskMap(tasks: Task[]): Map<ID, Task> {
  return new Map(tasks.map((task) => [task.id, task]))
}

export function buildChildrenMap(tasks: Task[]): Map<ID, Task[]> {
  const childrenMap = new Map<ID, Task[]>()

  for (const task of tasks) {
    if (!task.parentId) continue

    const siblings = childrenMap.get(task.parentId) ?? []
    siblings.push(task)
    childrenMap.set(task.parentId, siblings)
  }

  return childrenMap
}

export function isLeafTask(task: Task, childrenMap: Map<ID, Task[]>): boolean {
  const children = childrenMap.get(task.id) ?? []
  return task.status === 'in_progress' && children.length === 0
}

export function getTaskPath(taskId: ID, tasks: Task[]): Task[] {
  const taskMap = buildTaskMap(tasks)
  const path: Task[] = []

  let current = taskMap.get(taskId)

  while (current) {
    path.unshift(current)
    current = current.parentId ? taskMap.get(current.parentId) : undefined
  }

  return path
}

export function getAncestors(taskId: ID, tasks: Task[]): Task[] {
  const taskMap = buildTaskMap(tasks)
  const ancestors: Task[] = []

  let current = taskMap.get(taskId)

  while (current?.parentId) {
    const parent = taskMap.get(current.parentId)
    if (!parent) break

    ancestors.unshift(parent)
    current = parent
  }

  return ancestors
}

export function getDescendants(taskId: ID, childrenMap: Map<ID, Task[]>): Task[]
export function getDescendants(taskId: ID, tasks: Task[]): Task[]
export function getDescendants(
  taskId: ID,
  tasksOrMap: Task[] | Map<ID, Task[]>
): Task[] {
  const childrenMap =
    tasksOrMap instanceof Map ? tasksOrMap : buildChildrenMap(tasksOrMap)

  const descendants: Task[] = []
  const stack = [...(childrenMap.get(taskId) ?? [])]

  while (stack.length > 0) {
    const current = stack.pop()
    if (!current) continue

    descendants.push(current)

    const children = childrenMap.get(current.id) ?? []
    stack.push(...children)
  }

  return descendants
}

export function getChildrenProgress(taskId: ID, tasks: Task[]): ChildrenProgress {
  const children = tasks.filter((task) => task.parentId === taskId)

  return {
    total: children.length,
    closed: children.filter((task) => task.status === 'closed').length,
  }
}

export function hasOpenChildren(taskId: ID, childrenMap: Map<ID, Task[]>): boolean {
  const children = childrenMap.get(taskId) ?? []
  return children.some((task) => task.status === 'in_progress')
}

export function canCloseTask(taskId: ID, tasks: Task[]): boolean {
  const taskMap = buildTaskMap(tasks)
  const childrenMap = buildChildrenMap(tasks)
  const task = taskMap.get(taskId)

  if (!task) return false
  if (task.status !== 'in_progress') return false

  return !hasOpenChildren(taskId, childrenMap)
}
