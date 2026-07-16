import { arrayMove } from '@dnd-kit/sortable'
import type { ID } from '../domain/models'

export function reorderTaskIds(
  taskIds: ID[],
  activeTaskId: ID,
  overTaskId: ID | null | undefined,
): ID[] {
  if (!overTaskId || activeTaskId === overTaskId) return taskIds

  const oldIndex = taskIds.indexOf(activeTaskId)
  const newIndex = taskIds.indexOf(overTaskId)

  if (oldIndex === -1 || newIndex === -1) return taskIds

  return arrayMove(taskIds, oldIndex, newIndex)
}
