import { useCallback } from 'react'
import type { TaskPriority } from '../../domain/models/task'
import { useNodeRegistry } from '../node-refs'
import { getNodeAccentStyle, type NodeCategoryAccent } from './nodeAccent'

interface FocalCardProps {
  taskId: string
  taskName: string
  priority: TaskPriority
  latestProgressSummary: string | null
  progressEntryCount: number
  category?: NodeCategoryAccent
  isSelected?: boolean
  onClick: () => void
}

export function FocalCard({
  taskId,
  taskName,
  priority,
  latestProgressSummary,
  progressEntryCount,
  category,
  isSelected = false,
  onClick,
}: FocalCardProps) {
  const { registerNode } = useNodeRegistry()
  const ref = useCallback(
    (element: HTMLButtonElement | null) => registerNode(taskId, element),
    [registerNode, taskId],
  )

  return (
    <button
      ref={ref}
      type="button"
      className={`focal-card leaf-card${isSelected ? ' selected' : ''}`}
      style={getNodeAccentStyle(category)}
      data-task-id={taskId}
      onClick={onClick}
      title={taskName}
    >
      <span className="focal-header">
        <span className="focal-title truncate">{taskName}</span>
        <span className={`priority-badge ${priority.toLowerCase()}`}>{priority}</span>
      </span>
      <span
        className="dock-progress dock-progress--activity"
        aria-label={`${progressEntryCount} progress ${progressEntryCount === 1 ? 'update' : 'updates'}`}
      >
        <span>{progressEntryCount} {progressEntryCount === 1 ? 'update' : 'updates'}</span>
      </span>
      {latestProgressSummary ? (
        <span className="focal-log truncate" title={latestProgressSummary}>
          {latestProgressSummary}
        </span>
      ) : null}
    </button>
  )
}
