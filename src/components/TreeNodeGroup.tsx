import { memo } from 'react'
import type { EnhancedTaskTreeNodeView } from '../domain/models'
import { ClosedPill } from './nodes/ClosedPill'
import { FocalCard } from './nodes/FocalCard'
import { PillNode } from './nodes/PillNode'

interface TreeNodeGroupProps {
  node: EnhancedTaskTreeNodeView
  selectedTaskId: string | null
  onTaskClick: (taskId: string) => void
}

export const TreeNodeGroup = memo(function TreeNodeGroup({ node, selectedTaskId, onTaskClick }: TreeNodeGroupProps) {
  const taskId = node.task.id
  const isSelected = taskId === selectedTaskId

  return (
    <div className="htree-group">
      {node.nodeType === 'closed' ? (
        <ClosedPill
          taskId={taskId}
          taskName={node.task.title}
          category={node.category}
          isSelected={isSelected}
          onClick={() => onTaskClick(taskId)}
        />
      ) : node.nodeType === 'active_leaf' ? (
        <FocalCard
          taskId={taskId}
          taskName={node.task.title}
          priority={node.task.priority}
          latestProgressSummary={node.latestProgressSummary}
          progressEntryCount={node.progressEntryCount}
          category={node.category}
          isSelected={isSelected}
          onClick={() => onTaskClick(taskId)}
        />
      ) : (
        <PillNode
          taskId={taskId}
          taskName={node.task.title}
          category={node.category}
          isSelected={isSelected}
          onClick={() => onTaskClick(taskId)}
        />
      )}

      {node.children.length > 0 ? (
        <div className="htree-children">
          {node.children.map((child) => (
            <TreeNodeGroup
              key={child.task.id}
              node={child}
              selectedTaskId={selectedTaskId}
              onTaskClick={onTaskClick}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
})
