import { useEffect, useMemo, useRef, useState } from 'react'
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type Modifier,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { TASK_CATEGORY_CATALOG, type TaskCategoryId, type TaskPriority } from '../domain/models'
import { useNodeRegistry } from './node-refs'
import { ActiveLeafQueueRow, ActiveLeafQueueRowVisual } from './DockCard'
import { ClosedTaskArchiveSection } from './ClosedTaskArchive'
import { FilterIcon, GroupIcon, SearchIcon, SortIcon, TargetIcon } from './icons/workforest-icons'
import { useTaskStore } from '../store/task-store'
import { useUIStore } from '../store/ui-store'
import { reorderTaskIds } from '../utils/active-leaf-order'
import { focusNode } from '../utils/focus-node'
import { focusTaskInTree } from '../utils/task-focus-flow'
import { getTaskProjectId } from '../utils/tree-paths'
import {
  getActiveLeafQueueRows,
  groupActiveLeafQueueRows,
  isQueueDragReorderEnabled,
  type ActiveLeafQueueGroupBy,
  type ActiveLeafQueueSort,
} from '../utils/active-leaf-queue'

const restrictToVerticalAxis: Modifier = ({ transform }) => ({
  ...transform,
  x: 0,
})

const dragModifiers = [restrictToVerticalAxis]
const priorityOptions: TaskPriority[] = ['P0', 'P1', 'P2', 'P3']
const sortOptions: ActiveLeafQueueSort['field'][] = ['manual', 'priority', 'updatedAt', 'category']

function nextSortField(current: ActiveLeafQueueSort['field']): ActiveLeafQueueSort['field'] {
  const currentIndex = sortOptions.indexOf(current)
  return sortOptions[(currentIndex + 1) % sortOptions.length]
}

export function ActiveLeafSidebar() {
  const activeLeafDockCards = useTaskStore((state) => state.activeLeafDockCards)
  const closedTaskArchive = useTaskStore((state) => state.closedTaskArchive)
  const tasks = useTaskStore((state) => state.tasks)
  const taskCategoryCatalog = useTaskStore((state) => state.taskCategoryCatalog) ?? TASK_CATEGORY_CATALOG
  const reorderActiveTasks = useTaskStore((state) => state.reorderActiveTasks)
  const selectTaskAndLoad = useTaskStore((state) => state.selectTaskAndLoad)
  const closeTask = useTaskStore((state) => state.closeTask)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)
  const expandProject = useUIStore((state) => state.expandProject)
  const pulseFocus = useUIStore((state) => state.pulseFocus)
  const closeDetailPanel = useUIStore((state) => state.closeDetailPanel)
  const setMeasuredQueueContentHeight = useUIStore((state) => state.setMeasuredQueueContentHeight)
  const { getNodeRefs } = useNodeRegistry()
  const panelRef = useRef<HTMLElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [activeDraggedTaskId, setActiveDraggedTaskId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<TaskCategoryId | 'uncategorized' | ''>('')
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('')
  const [groupBy, setGroupBy] = useState<ActiveLeafQueueGroupBy>('none')
  const [sort, setSort] = useState<ActiveLeafQueueSort>({ field: 'manual', direction: 'asc' })
  const [controlsOpen, setControlsOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(true)
  const [closingTaskId, setClosingTaskId] = useState<string | null>(null)
  const [landingTitle, setLandingTitle] = useState<string | null>(null)
  const [archivePulse, setArchivePulse] = useState(false)
  const suppressNextClickRef = useRef(false)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const queueRows = useMemo(
    () =>
      getActiveLeafQueueRows(activeLeafDockCards, {
        query: searchQuery,
        filter: {
          categoryId: categoryFilter || undefined,
          priority: priorityFilter || undefined,
        },
        sort,
      }),
    [activeLeafDockCards, categoryFilter, priorityFilter, searchQuery, sort],
  )
  const canDragRows =
    isQueueDragReorderEnabled({ groupBy, sort }) && !searchQuery.trim() && !categoryFilter && !priorityFilter
  const groups = useMemo(() => groupActiveLeafQueueRows(queueRows, groupBy), [groupBy, queueRows])
  const activeDraggedCard = activeDraggedTaskId
    ? activeLeafDockCards.find((card) => card.taskId === activeDraggedTaskId)
    : null

  const suppressNextClick = () => {
    suppressNextClickRef.current = true
    window.setTimeout(() => {
      suppressNextClickRef.current = false
    }, 0)
  }

  const handleFocusSelected = () => {
    if (!selectedTaskId) return

    const projectId = getTaskProjectId(tasks, selectedTaskId)
    if (projectId) {
      expandProject(projectId)
    }

    window.setTimeout(() => {
      if (focusNode(selectedTaskId, getNodeRefs(), { source: 'focus-button' })) {
        pulseFocus()
      }
    }, 0)
  }

  const handleCardClick = async (taskId: string, projectId: string) => {
    if (suppressNextClickRef.current) return

    await focusTaskInTree({
      taskId,
      projectId,
      expandProject,
      selectTaskAndLoad,
      focusTaskNode: (focusedTaskId) => focusNode(focusedTaskId, getNodeRefs(), { source: 'task-click' }),
      pulseFocus,
    })
  }

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDraggedTaskId(String(event.active.id))
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDraggedTaskId(null)
    suppressNextClick()
    if (!canDragRows) return

    const { active, over } = event
    const currentOrder = queueRows.map((card) => card.taskId)
    const nextOrder = reorderTaskIds(currentOrder, String(active.id), over ? String(over.id) : null)

    if (nextOrder === currentOrder) return

    void reorderActiveTasks(nextOrder).catch(() => undefined)
  }

  const handleDragCancel = () => {
    setActiveDraggedTaskId(null)
    suppressNextClick()
  }

  const animateQuickClose = (row: (typeof activeLeafDockCards)[number]) => {
    const source = panelRef.current?.querySelector<HTMLElement>(`[data-dock-id="${row.taskId}"]`)
    const target = archiveOpen
      ? panelRef.current?.querySelector<HTMLElement>('.closed-archive__body')
      : panelRef.current?.querySelector<HTMLElement>('.closed-archive__header')

    if (!source || !target) {
      return Promise.resolve()
    }

    const sourceRect = source.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const clone = source.cloneNode(true) as HTMLElement
    clone.classList.add('active-leaf-row--flight-clone')
    clone.style.position = 'fixed'
    clone.style.top = `${sourceRect.top}px`
    clone.style.left = `${sourceRect.left}px`
    clone.style.width = `${sourceRect.width}px`
    clone.style.height = `${sourceRect.height}px`
    clone.style.margin = '0'
    clone.style.pointerEvents = 'none'
    clone.style.zIndex = '340'
    document.body.appendChild(clone)

    const targetX = targetRect.left + Math.min(24, targetRect.width / 2) - sourceRect.left
    const targetY = targetRect.top + Math.min(32, targetRect.height / 2) - sourceRect.top

    const animation = clone.animate(
      [
        { opacity: 0.96, transform: 'translate3d(0, 0, 0) scale(1)' },
        { opacity: 0.2, transform: `translate3d(${targetX}px, ${targetY}px, 0) scale(0.72)` },
      ],
      {
        duration: 420,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      },
    )

    return animation.finished
      .catch(() => undefined)
      .finally(() => {
        clone.remove()
      })
  }

  const handleQuickClose = async (row: (typeof activeLeafDockCards)[number]) => {
    if (closingTaskId) return

    closeDetailPanel()
    setClosingTaskId(row.taskId)
    setLandingTitle(archiveOpen ? row.taskTitle : null)
    setArchivePulse(!archiveOpen)

    try {
      await animateQuickClose(row)
      await closeTask(row.taskId)
      suppressNextClick()
    } catch {
      useUIStore.getState().showToast('Failed to close task. Please try again.')
    } finally {
      setClosingTaskId(null)
      setLandingTitle(null)
      window.setTimeout(() => setArchivePulse(false), 180)
    }
  }

  const renderRow = (row: (typeof activeLeafDockCards)[number]) => (
    canDragRows ? (
      <ActiveLeafQueueRow
        key={row.taskId}
        row={row}
        isSelected={row.taskId === selectedTaskId}
        canDrag
        isClosing={closingTaskId === row.taskId}
        onClose={() => {
          void handleQuickClose(row)
        }}
        onClick={() => {
          void handleCardClick(row.taskId, row.projectId)
        }}
      />
    ) : (
      <ActiveLeafQueueRowVisual
        key={row.taskId}
        row={row}
        isSelected={row.taskId === selectedTaskId}
        canDrag={false}
        isClosing={closingTaskId === row.taskId}
        onClose={() => {
          void handleQuickClose(row)
        }}
        onClick={() => {
          void handleCardClick(row.taskId, row.projectId)
        }}
      />
    )
  )

  const hasActiveLeaves = activeLeafDockCards.length > 0
  const hasVisibleRows = queueRows.length > 0

  useEffect(() => {
    const panel = panelRef.current
    const content = contentRef.current
    if (!panel || !content || typeof ResizeObserver === 'undefined') return

    const measure = () => {
      const nextHeight = Math.ceil(panel.scrollHeight + 8)
      setMeasuredQueueContentHeight(nextHeight)
    }

    measure()

    const observer = new ResizeObserver(() => {
      measure()
    })

    observer.observe(panel)
    observer.observe(content)

    return () => observer.disconnect()
  }, [archiveOpen, groupBy, hasVisibleRows, hasActiveLeaves, queueRows.length, searchQuery, selectedTaskId, setMeasuredQueueContentHeight])

  return (
    <aside ref={panelRef} className="active-leaf-panel workforest-queue-panel">
      <header className="active-leaf-toolbar">
        <div className="active-leaf-toolbar__header">
          <div className="active-leaf-title">
            <span>Active Leaf Tasks</span>
            <span className="dock-count">{activeLeafDockCards.length}</span>
          </div>
          <div className="active-leaf-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setControlsOpen((open) => !open)}
              aria-label="Filter active leaf queue"
              title="Filter"
            >
              <FilterIcon />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setGroupBy((value) => (value === 'none' ? 'category' : 'none'))}
              aria-label="Group active leaf queue"
              title={`Group: ${groupBy}`}
            >
              <GroupIcon />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSort((value) => ({ ...value, field: nextSortField(value.field) }))}
              aria-label="Sort active leaf queue"
              title={`Sort: ${sort.field}`}
            >
              <SortIcon />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={handleFocusSelected}
              disabled={!selectedTaskId}
              aria-label="Focus selected task"
              title="Focus selected"
            >
              <TargetIcon />
            </button>
          </div>
        </div>

        <label className="active-leaf-search">
          <SearchIcon />
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search tasks or tags..."
            aria-label="Search active leaf tasks"
          />
        </label>

        {controlsOpen ? (
          <div className="active-leaf-control-strip">
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as TaskCategoryId | 'uncategorized' | '')}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {taskCategoryCatalog.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
              <option value="uncategorized">Uncategorized</option>
            </select>
            <select
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value as TaskPriority | '')}
              aria-label="Filter by priority"
            >
              <option value="">All priorities</option>
              {priorityOptions.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
            <select
              value={sort.field}
              onChange={(event) =>
                setSort((value) => ({ ...value, field: event.target.value as ActiveLeafQueueSort['field'] }))
              }
              aria-label="Sort field"
            >
              <option value="manual">Manual</option>
              <option value="priority">Priority</option>
              <option value="updatedAt">Updated</option>
              <option value="category">Category</option>
            </select>
            <select
              value={sort.direction}
              onChange={(event) =>
                setSort((value) => ({ ...value, direction: event.target.value as ActiveLeafQueueSort['direction'] }))
              }
              aria-label="Sort direction"
            >
              <option value="asc">Asc</option>
              <option value="desc">Desc</option>
            </select>
          </div>
        ) : null}
      </header>

      <div ref={contentRef} className="active-leaf-list">
        <div className="active-leaf-list__content">
          {!hasActiveLeaves ? <p className="empty-state">No active leaf tasks.</p> : null}
          {hasActiveLeaves && !hasVisibleRows ? <p className="empty-state">No matching active leaf tasks.</p> : null}
          {hasVisibleRows && canDragRows ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              modifiers={dragModifiers}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
            >
              <SortableContext items={queueRows.map((card) => card.taskId)} strategy={verticalListSortingStrategy}>
                {queueRows.map(renderRow)}
              </SortableContext>
              <DragOverlay adjustScale={false} modifiers={dragModifiers}>
                {activeDraggedCard ? (
                  <ActiveLeafQueueRowVisual
                    row={activeDraggedCard}
                    isSelected={activeDraggedCard.taskId === selectedTaskId}
                    canDrag
                    isDragging
                    isOverlay
                  />
                ) : null}
              </DragOverlay>
            </DndContext>
          ) : null}
          {hasVisibleRows && !canDragRows
            ? groups.map((group) => (
                <div key={group.key} className="active-leaf-group">
                  {groupBy !== 'none' ? <div className="active-leaf-group__divider">{group.label}</div> : null}
                  {group.rows.map(renderRow)}
                </div>
              ))
            : null}
        </div>
        <ClosedTaskArchiveSection
          archive={closedTaskArchive}
          selectedTaskId={selectedTaskId}
        isOpen={archiveOpen}
        landingTitle={landingTitle}
        isPulseActive={archivePulse}
        onToggle={() => setArchiveOpen((open) => !open)}
          onSelectTask={(node) => {
            void handleCardClick(node.taskId, node.projectId)
          }}
        />
      </div>
    </aside>
  )
}
