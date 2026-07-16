import type { ClosedTaskArchiveNode, ClosedTaskArchiveView, ID } from '../domain/models'
import { ClosedTaskArchiveNodeVisual } from './DockCard'
import { ChevronDownIcon } from './icons/workforest-icons'

type ClosedTaskArchiveSectionProps = {
  archive: ClosedTaskArchiveView
  selectedTaskId: ID | null
  isOpen: boolean
  landingTitle?: string | null
  isPulseActive?: boolean
  onToggle: () => void
  onSelectTask: (node: ClosedTaskArchiveNode) => void
}

function renderArchiveNode(
  node: ClosedTaskArchiveNode,
  selectedTaskId: ID | null,
  onSelectTask: (node: ClosedTaskArchiveNode) => void,
  isLast: boolean,
) {
  return (
    <div key={node.taskId} className="closed-archive-node">
      <ClosedTaskArchiveNodeVisual
        node={node}
        isSelected={node.taskId === selectedTaskId}
        isLast={isLast}
        onClick={() => onSelectTask(node)}
      />
      {node.children.length > 0 ? (
        <div className="closed-archive-children">
          {node.children.map((child, index) =>
            renderArchiveNode(child, selectedTaskId, onSelectTask, index === node.children.length - 1),
          )}
        </div>
      ) : null}
    </div>
  )
}

export function ClosedTaskArchiveSection({
  archive,
  selectedTaskId,
  isOpen,
  landingTitle = null,
  isPulseActive = false,
  onToggle,
  onSelectTask,
}: ClosedTaskArchiveSectionProps) {
  return (
    <section
      className={`closed-archive${isOpen ? ' open' : ' collapsed'}${isPulseActive ? ' closed-archive--pulse' : ''}`}
      aria-label="Closed Tasks Archive"
    >
      <button
        type="button"
        className="closed-archive__header"
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span className="closed-archive__chevron" aria-hidden="true">
          <ChevronDownIcon />
        </span>
        <span className="closed-archive__title">Closed Tasks Archive</span>
        <span className="dock-count">{archive.closedCount}</span>
      </button>

      {isOpen ? (
        <div className="closed-archive__body">
          {landingTitle ? (
            <div className="closed-archive-landing-ghost" aria-hidden="true">
              <span className="closed-archive-checkbox" />
              <span className="closed-archive-title">{landingTitle}</span>
            </div>
          ) : null}
          {archive.roots.length === 0 ? (
            <p className="empty-state closed-archive__empty">No completed tasks yet.</p>
          ) : (
            archive.roots.map((node, index) =>
              renderArchiveNode(node, selectedTaskId, onSelectTask, index === archive.roots.length - 1),
            )
          )}
        </div>
      ) : null}
    </section>
  )
}
