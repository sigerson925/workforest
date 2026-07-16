import { useCallback } from 'react'
import { useNodeRegistry } from '../node-refs'
import { getNodeAccentStyle, type NodeCategoryAccent } from './nodeAccent'

interface PillNodeProps {
  taskId: string
  taskName: string
  category?: NodeCategoryAccent
  isSelected?: boolean
  onClick: () => void
}

export function PillNode({
  taskId,
  taskName,
  category,
  isSelected = false,
  onClick,
}: PillNodeProps) {
  const { registerNode } = useNodeRegistry()
  const ref = useCallback(
    (element: HTMLButtonElement | null) => registerNode(taskId, element),
    [registerNode, taskId],
  )

  return (
    <button
      ref={ref}
      type="button"
      className={`pill-node branch-card${isSelected ? ' selected active' : ''}`}
      style={getNodeAccentStyle(category)}
      data-task-id={taskId}
      onClick={onClick}
      title={taskName}
    >
      <span className="node-icon">
        <span className="pill-dot" />
      </span>
      <span className="branch-content">
        <span className="branch-title truncate">{taskName}</span>
        <span className="branch-sub">Branch task</span>
      </span>
    </button>
  )
}
