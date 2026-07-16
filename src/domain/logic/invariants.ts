import type { ID } from '../models/types'
import type { Task } from '../models/task'
import { buildChildrenMap, getDescendants } from './task-tree'

export type InvariantViolationType =
  | 'CLOSED_TASK_HAS_OPEN_DESCENDANT'
  | 'CLOSED_TASK_MISSING_CLOSED_AT'
  | 'IN_PROGRESS_TASK_HAS_CLOSED_AT'

export type InvariantViolation = {
  type: InvariantViolationType
  taskId: ID
  relatedTaskIds?: ID[]
}

export function validateTaskTreeInvariants(tasks: Task[]): InvariantViolation[] {
  const childrenMap = buildChildrenMap(tasks)
  const violations: InvariantViolation[] = []

  for (const task of tasks) {
    if (task.status === 'closed' && !task.closedAt) {
      violations.push({
        type: 'CLOSED_TASK_MISSING_CLOSED_AT',
        taskId: task.id,
      })
    }

    if (task.status === 'in_progress' && task.closedAt) {
      violations.push({
        type: 'IN_PROGRESS_TASK_HAS_CLOSED_AT',
        taskId: task.id,
      })
    }

    if (task.status !== 'closed') continue

    const descendants = getDescendants(task.id, childrenMap)
    const openDescendants = descendants.filter(
      (descendant) => descendant.status === 'in_progress',
    )

    if (openDescendants.length > 0) {
      violations.push({
        type: 'CLOSED_TASK_HAS_OPEN_DESCENDANT',
        taskId: task.id,
        relatedTaskIds: openDescendants.map((descendant) => descendant.id),
      })
    }
  }

  return violations
}
