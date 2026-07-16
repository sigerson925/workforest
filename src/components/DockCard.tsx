import type { CSSProperties, KeyboardEvent, SyntheticEvent } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ActiveLeafDockCard, ClosedTaskArchiveNode } from '../domain/models'
import { CalendarIcon, CheckIcon, DragHandleIcon, ProgressLogIcon, ProjectIcon } from './icons/workforest-icons'

type ListenerMap = Partial<Record<string, (event: SyntheticEvent) => void>>

interface ActiveLeafQueueRowProps {
  row: ActiveLeafDockCard
  isSelected: boolean
  canDrag: boolean
  isClosing?: boolean
  onClick: () => void
  onClose: () => void
}

interface ActiveLeafQueueRowVisualProps {
  row: ActiveLeafDockCard
  isSelected: boolean
  canDrag: boolean
  isDragging?: boolean
  isOverlay?: boolean
  isClosing?: boolean
  onClick?: () => void
  onClose?: () => void
  dragHandleListeners?: ListenerMap
}

interface ClosedTaskArchiveNodeVisualProps {
  node: ClosedTaskArchiveNode
  isSelected: boolean
  isLast?: boolean
  onClick?: () => void
}

function progressLogLabel(count: number): string {
  if (count === 0) return '0'
  return `${count} Log${count === 1 ? '' : 's'}`
}

export function ActiveLeafQueueRowVisual({
  row,
  isSelected,
  canDrag,
  isDragging = false,
  isOverlay = false,
  isClosing = false,
  onClick,
  onClose,
  dragHandleListeners,
}: ActiveLeafQueueRowVisualProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isClosing || !onClick || event.target !== event.currentTarget) return
    if (event.key !== 'Enter' && event.key !== ' ') return

    event.preventDefault()
    onClick()
  }

  return (
    <div
      className={`active-leaf-row${isSelected ? ' selected' : ''}${isDragging ? ' dragging' : ''}${isOverlay ? ' overlay' : ''}${isClosing ? ' closing' : ''}`}
      style={
        row.category
          ? ({
              '--row-accent': row.category.textColor ?? row.category.color ?? row.category.borderColor,
            } as CSSProperties)
          : undefined
      }
      data-dock-id={row.taskId}
      role={isOverlay ? undefined : 'button'}
      tabIndex={isOverlay ? undefined : 0}
      aria-disabled={isClosing || undefined}
      aria-hidden={isOverlay ? true : undefined}
      onClick={isClosing ? undefined : onClick}
      onKeyDown={handleKeyDown}
      title={row.taskTitle}
    >
      <button
        type="button"
        className="active-leaf-row__drag-handle"
        disabled={!canDrag || isClosing}
        aria-label={`Drag ${row.taskTitle}`}
        onClick={(event) => event.stopPropagation()}
        {...(canDrag ? dragHandleListeners : undefined)}
      >
        <DragHandleIcon />
      </button>

      <button
        type="button"
        className="active-leaf-row__checkbox"
        aria-label={`Close ${row.taskTitle}`}
        disabled={isClosing}
        onClick={(event) => {
          event.stopPropagation()
          if (isClosing) return
          onClose?.()
        }}
      />

      <span className="active-leaf-row__content">
        <span className="active-leaf-row__header">
          <span className="active-leaf-row__title">{row.taskTitle}</span>
          {row.category ? (
            <span
              className={`task-category ${row.category.className}`}
              style={{
                color: row.category.textColor,
                backgroundColor: row.category.backgroundColor,
                borderColor: row.category.borderColor,
              }}
              title={row.category.label}
            >
              {row.category.label}
            </span>
          ) : null}
        </span>

        <span className="active-leaf-row__meta">
          <span className="active-leaf-row__meta-item" title={row.projectName}>
            <ProjectIcon />
            <span className="truncate">{row.projectName}</span>
          </span>
          <span className="active-leaf-row__meta-item">
            <CalendarIcon />
            <span className={`due-date due-date--${row.dueDateTone}`}>{row.dueDateLabel}</span>
          </span>
          <span
            className={`active-leaf-row__meta-item active-leaf-row__progress${row.progressEntryCount === 0 ? ' muted' : ''}`}
            title={row.latestProgressSummary ?? 'No progress logs'}
          >
            <ProgressLogIcon />
            {progressLogLabel(row.progressEntryCount)}
          </span>
        </span>
      </span>

      <span className="active-leaf-row__aside">
        <span className={`priority-badge ${row.priority.toLowerCase()}`}>{row.priority}</span>
      </span>
    </div>
  )
}

export function ClosedTaskArchiveNodeVisual({
  node,
  isSelected,
  isLast = false,
  onClick,
}: ClosedTaskArchiveNodeVisualProps) {
  const archiveStyle: CSSProperties & {
    '--archive-depth': number
    '--closed-checkbox-fill'?: string
    '--closed-checkbox-check'?: string
  } = { '--archive-depth': node.depth }

  if (node.category) {
    const checkboxFill = node.category.textColor ?? node.category.color ?? node.category.borderColor
    if (checkboxFill) archiveStyle['--closed-checkbox-fill'] = checkboxFill
    archiveStyle['--closed-checkbox-check'] = node.category.onAccentColor ?? '#ffffff'
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onClick || event.target !== event.currentTarget) return
    if (event.key !== 'Enter' && event.key !== ' ') return

    event.preventDefault()
    onClick()
  }

  return (
    <div
      className={`closed-archive-tree-node closed-archive-tree-node--depth-${Math.min(node.depth, 2)}${isLast ? ' closed-archive-tree-node--last' : ''}${isSelected ? ' selected' : ''}`}
      style={archiveStyle}
      data-dock-id={node.taskId}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      title={node.taskTitle}
    >
      <span className="closed-archive-checkbox" aria-hidden="true">
        <CheckIcon />
      </span>

      <span className="closed-archive-content">
        <span className="closed-archive-title-row">
          <span className="closed-archive-title">{node.taskTitle}</span>
          {node.category ? (
            <span
              className={`task-category ${node.category.className}`}
              style={{
                color: node.category.textColor,
                backgroundColor: node.category.backgroundColor,
                borderColor: node.category.borderColor,
              }}
              title={node.category.label}
            >
              {node.category.label}
            </span>
          ) : null}
        </span>
        <span className="closed-archive-meta">
          <span className={`due-date due-date--${node.dueDateTone}`}>{node.dueDateLabel}</span>
          <span>{progressLogLabel(node.progressEntryCount)}</span>
          <span>Closed {node.closedAtLabel}</span>
        </span>
      </span>
    </div>
  )
}

export function ActiveLeafQueueRow({ row, isSelected, canDrag, isClosing = false, onClick, onClose }: ActiveLeafQueueRowProps) {
  const {
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: row.taskId, disabled: !canDrag })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      className={`dock-sortable-item${isDragging ? ' dragging' : ''}${isOver ? ' over' : ''}`}
      style={style}
    >
      <ActiveLeafQueueRowVisual
        row={row}
        isSelected={isSelected}
        canDrag={canDrag}
        isDragging={isDragging}
        isClosing={isClosing}
        onClick={onClick}
        onClose={onClose}
        dragHandleListeners={listeners as ListenerMap | undefined}
      />
    </div>
  )
}

export const DockCardVisual = ActiveLeafQueueRowVisual
export const DockCard = ActiveLeafQueueRow
