import { useCallback } from 'react'
import { useNodeRegistry } from '../node-refs'
import { WorktreeMapIcon } from '../icons/workforest-icons'
import { getNodeAccentStyle, type NodeCategoryAccent } from './nodeAccent'

interface TrunkPillProps {
  projectId: string
  projectName: string
  summary: string
  category?: NodeCategoryAccent
  isHighlighted?: boolean
  onClick: () => void
}

export function TrunkPill({
  projectId,
  projectName,
  summary,
  category,
  isHighlighted = false,
  onClick,
}: TrunkPillProps) {
  const { registerNode } = useNodeRegistry()
  const ref = useCallback(
    (element: HTMLDivElement | null) => registerNode(projectId, element),
    [projectId, registerNode],
  )

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      className={`trunk-pill root-card${isHighlighted ? ' project-highlight' : ''}`}
      style={getNodeAccentStyle(category)}
      data-project-id={projectId}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        onClick()
      }}
      title={projectName}
    >
      <span className="root-card__top">
        <span className="root-card__icon" aria-hidden="true">
          <WorktreeMapIcon />
        </span>
        <span className="root-card__title truncate">{projectName}</span>
      </span>
      <span className="root-progress">
        <span className="truncate">{summary}</span>
        <span className="root-bar">
          <span />
        </span>
      </span>
    </div>
  )
}
