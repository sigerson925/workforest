import type { ID, Task } from '../domain/models'
import { getTaskPath } from '../domain/logic/task-tree'

export function getActiveConnectorIds(tasks: Task[], selectedTaskId: ID | null): Set<string> {
  if (!selectedTaskId) return new Set()

  const path = getTaskPath(selectedTaskId, tasks)
  const connectorIds = new Set<string>()

  for (let index = 1; index < path.length; index += 1) {
    connectorIds.add(`${path[index - 1].id}-${path[index].id}`)
  }

  return connectorIds
}

export function getTaskProjectId(tasks: Task[], taskId: ID | null): ID | null {
  if (!taskId) return null

  return tasks.find((task) => task.id === taskId)?.projectId ?? null
}
