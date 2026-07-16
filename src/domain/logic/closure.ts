import type { ID } from '../models/types'
import type { Task } from '../models/task'
import { buildTaskMap } from './task-tree'

export type ClosureCandidate = {
  taskId: ID
  parentId: ID | null
}

function allDirectChildrenClosed(parentId: ID, tasks: Task[]): boolean {
  const children = tasks.filter((task) => task.parentId === parentId)

  if (children.length === 0) return false

  return children.every((child) => child.status === 'closed')
}

export function getAutoClosableAncestorChain(
  parentId: ID | null,
  tasks: Task[],
): ClosureCandidate[] {
  const taskMap = buildTaskMap(tasks)
  const closable: ClosureCandidate[] = []

  let currentParentId = parentId

  while (currentParentId) {
    const parent = taskMap.get(currentParentId)

    if (!parent) break
    if (parent.status === 'closed') break

    if (!allDirectChildrenClosed(parent.id, tasks)) break

    closable.push({
      taskId: parent.id,
      parentId: parent.parentId,
    })

    currentParentId = parent.parentId
  }

  return closable
}
