import { useCallback } from 'react'
import { useNodeRegistry } from '../node-refs'
import { CheckIcon } from '../icons/workforest-icons'
import { getNodeAccentStyle, type NodeCategoryAccent } from './nodeAccent'

interface ClosedPillProps {
  taskId: string
  taskName: string
  category?: NodeCategoryAccent
  isSelected?: boolean
  onClick: () => void
}

export function ClosedPill({ taskId, taskName, category, isSelected = false, onClick }: ClosedPillProps) {
  const { registerNode } = useNodeRegistry()
  const ref = useCallback(
    (element: HTMLButtonElement | null) => registerNode(taskId, element),
    [registerNode, taskId],
  )

  return (
    <button
      ref={ref}
      type="button"
      className={`pill-node branch-card closed${isSelected ? ' selected' : ''}`}
      style={getNodeAccentStyle(category)}
      data-task-id={taskId}
      onClick={onClick}
      title={taskName}
    >
      <span className="node-icon">
        <CheckIcon />
      </span>
      <span className="branch-title truncate">{taskName}</span>
    </button>
  )
}
