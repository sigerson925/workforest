import { useEffect, useMemo, useRef, useState } from 'react'
import type { TaskCategoryId, TaskPriority } from '../domain/models'
import { TASK_CATEGORY_CATALOG } from '../domain/models'
import { useTaskStore } from '../store/task-store'
import { useUIStore } from '../store/ui-store'
import { formatRelativeTime } from '../utils/format'
import { mapRoundDisplay, mapStatusDisplay } from '../utils/display-mappers'
import { openChildTaskFromDetail, openProgressFollowUpFromDetail } from './task-detail-actions'
import { CloseIcon } from './icons/workforest-icons'

type Tab = 'details' | 'log' | 'subtasks' | 'events'

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'details', label: 'Details' },
  { id: 'log', label: 'Progress' },
  { id: 'subtasks', label: 'Subtasks' },
  { id: 'events', label: 'Activity' },
]

type TaskDetailDrawerProps = {
  initialTab?: Tab
}

const priorityOptions: TaskPriority[] = ['P0', 'P1', 'P2', 'P3']

function eventLabel(type: string): string {
  const labels: Record<string, string> = {
    TASK_CREATED: 'Task created',
    TASK_DERIVED_CHILD: 'Child task created',
    TASK_CLOSED: 'Task closed',
    TASK_AUTO_CLOSED_BY_CHILDREN: 'Auto-closed by children',
    TASK_REOPENED: 'Task reopened',
    TASK_OWNER_CHANGED: 'Owner changed',
    TASK_PRIORITY_CHANGED: 'Priority changed',
    TASK_CATEGORY_CHANGED: 'Category changed',
    TASK_DUE_DATE_CHANGED: 'Due date changed',
    TASK_TITLE_CHANGED: 'Title changed',
    TASK_DESCRIPTION_CHANGED: 'Description changed',
    PROGRESS_ADDED: 'Progress added',
    TASK_SPLIT: 'Task split',
  }

  return labels[type] ?? 'Task event'
}

function calculateProgressPercent(total: number, closed: number, isClosed: boolean): number | null {
  if (isClosed) return 100
  if (total > 0) return Math.round((closed / total) * 100)
  return null
}

export function TaskDetailDrawer({ initialTab = 'details' }: TaskDetailDrawerProps = {}) {
  const detailPanelOpen = useUIStore((state) => state.detailPanelOpen)
  const closeDetailPanel = useUIStore((state) => state.closeDetailPanel)
  const openDetailPanel = useUIStore((state) => state.openDetailPanel)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)
  const activeProjectId = useUIStore((state) => state.activeProjectId)
  const openModal = useUIStore((state) => state.openModal)
  const selectedTask = useTaskStore((state) => state.selectedTaskDetail)
  const projects = useTaskStore((state) => state.projects)
  const forestViews = useTaskStore((state) => state.forestViews)
  const selectTaskAndLoad = useTaskStore((state) => state.selectTaskAndLoad)
  const updateTaskMeta = useTaskStore((state) => state.updateTaskMeta)
  const updateProjectMeta = useTaskStore((state) => state.updateProjectMeta)
  const taskCategoryCatalog = useTaskStore((state) => state.taskCategoryCatalog) ?? TASK_CATEGORY_CATALOG
  const reopenTask = useTaskStore((state) => state.reopenTask)
  const [activeTab, setActiveTab] = useState<Tab>(initialTab)
  const drawerRef = useRef<HTMLElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (selectedTaskId) {
      openDetailPanel()
    }
  }, [openDetailPanel, selectedTaskId])

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && detailPanelOpen) {
        closeDetailPanel()
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [closeDetailPanel, detailPanelOpen])

  useEffect(() => {
    if (!detailPanelOpen) return
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const frame = window.requestAnimationFrame(() => {
      drawerRef.current?.querySelector<HTMLElement>('button[aria-label^="Close"]')?.focus()
    })

    return () => {
      window.cancelAnimationFrame(frame)
      const previousFocus = previousFocusRef.current
      previousFocusRef.current = null
      if (previousFocus?.isConnected) {
        previousFocus.focus()
      }
    }
  }, [detailPanelOpen])

  const projectName = useMemo(() => {
    if (!selectedTask) return ''
    return projects.find((project) => project.id === selectedTask.task.projectId)?.name ?? selectedTask.task.projectId
  }, [projects, selectedTask])

  const selectedProjectView = useMemo(
    () => forestViews.find((view) => view.project.id === activeProjectId) ?? null,
    [activeProjectId, forestViews],
  )

  if (!selectedTask) {
    if (selectedProjectView) {
      const { project, statistics, children } = selectedProjectView

      return (
        <div className="detail-drawer-surface">
          <aside ref={drawerRef} className="detail-drawer" aria-label="Worktree details">
            <header className="detail-header">
            <div className="detail-toolbar">
              <div className="small-nav">
                <span>Worktree Details</span>
              </div>
              <button type="button" className="subtle-icon" onClick={closeDetailPanel} aria-label="Close worktree details">
                <CloseIcon />
              </button>
            </div>

            <div className="task-eyebrow">Worktree Root</div>
            <h1 className="detail-title">{project.name}</h1>
            <p className="description">{project.description || 'No description has been added yet.'}</p>

            <div className="meta-list">
              <div className="meta-row">
                <div className="meta-label">Status</div>
                <div>
                  <span className={`status ${statistics.isSettled ? 'closed' : ''}`}>
                    {statistics.isSettled ? 'Complete' : 'In Progress'}
                  </span>
                </div>
              </div>
              <div className="meta-row">
                <div className="meta-label">Priority</div>
                <div>
                  <select
                    className={`meta-select priority-select ${(project.priority ?? 'P2').toLowerCase()}`}
                    value={project.priority ?? 'P2'}
                    onChange={(event) => {
                      void updateProjectMeta({
                        projectId: project.id,
                        priority: event.target.value as TaskPriority,
                      })
                    }}
                    aria-label="Edit worktree priority"
                  >
                    {priorityOptions.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="meta-row">
                <div className="meta-label">Category</div>
                <div>
                  <select
                    className="meta-select"
                    value={project.categoryId ?? ''}
                    onChange={(event) => {
                      void updateProjectMeta({
                        projectId: project.id,
                        categoryId: (event.target.value || null) as TaskCategoryId | null,
                      })
                    }}
                    aria-label="Edit worktree category"
                  >
                    <option value="">No category</option>
                    {taskCategoryCatalog.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="meta-row">
                <div className="meta-label">Due date</div>
                <div>
                  <input
                    className="meta-select due-date-select"
                    type="date"
                    value={project.dueDate ?? ''}
                    onChange={(event) => {
                      void updateProjectMeta({
                        projectId: project.id,
                        dueDate: event.target.value || null,
                      })
                    }}
                    aria-label="Edit worktree due date"
                  />
                </div>
              </div>
            </div>

            <div className="progress-block">
              <div className="progress-top">
                <span>Tasks</span>
                <span>{statistics.summaryStr}</span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${statistics.totalCount === 0 ? 0 : Math.round((statistics.closedCount / statistics.totalCount) * 100)}%`,
                  }}
                />
              </div>
            </div>
            </header>

            <div className="detail-content">
              <div className="tab-pane active">
                <h2 className="section-title">Top-Level Tasks</h2>
                {children.length === 0 ? (
                  <div className="empty-state">No tasks.</div>
                ) : (
                  children.map((child) => (
                    <button
                      key={child.task.id}
                      type="button"
                      className="subtask-item subtask-item--action"
                      data-task-id={child.task.id}
                      aria-label={`Open task ${child.task.title}`}
                      onClick={() => {
                        void openChildTaskFromDetail(selectTaskAndLoad, child.task.id)
                      }}
                    >
                      <span className="title truncate" title={child.task.title}>
                        {child.task.title}
                      </span>
                      <span className={`status ${child.task.status === 'closed' ? 'closed' : ''}`}>
                        {mapStatusDisplay(child.task.status)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      )
    }

    return (
      <div className="detail-drawer-surface">
        <aside ref={drawerRef} className="detail-drawer" aria-label="Task details">
          <div className="details-empty">
            <span className="task-eyebrow">No Selection</span>
            <h2>Select a task</h2>
            <p>Choose a node or active leaf card to inspect task context.</p>
          </div>
        </aside>
      </div>
    )
  }

  const progressPercent = calculateProgressPercent(
    selectedTask.childrenProgress.total,
    selectedTask.childrenProgress.closed,
    selectedTask.task.status === 'closed',
  )

  return (
    <div className="detail-drawer-surface">
      <aside ref={drawerRef} className="detail-drawer" aria-label="Task details">
        <header className="detail-header">
        <div className="detail-toolbar">
          <div className="small-nav">
            <span>Worktree Details</span>
          </div>
          <button type="button" className="subtle-icon" onClick={closeDetailPanel} aria-label="Close task details">
            <CloseIcon />
          </button>
        </div>

        <div className="task-eyebrow">{selectedTask.isActiveLeaf ? 'Active Leaf Task' : 'Task Context'}</div>
        <h1 className="detail-title">{selectedTask.task.title}</h1>
        <p className="description">{selectedTask.task.description || 'No description has been added yet.'}</p>

        <div className="meta-list">
          <div className="meta-row">
            <div className="meta-label">Status</div>
            <div>
              <span className={`status ${selectedTask.task.status === 'closed' ? 'closed' : ''}`}>
                {mapStatusDisplay(selectedTask.task.status)}
              </span>
            </div>
          </div>
          <div className="meta-row">
            <div className="meta-label">Priority</div>
            <div>
              <select
                className={`meta-select priority-select ${selectedTask.task.priority.toLowerCase()}`}
                value={selectedTask.task.priority}
                onChange={(event) => {
                  void updateTaskMeta({
                    taskId: selectedTask.task.id,
                    priority: event.target.value as TaskPriority,
                  })
                }}
                disabled={!selectedTask.permissions.canEdit}
                aria-label="Edit priority"
              >
                {priorityOptions.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="meta-row">
            <div className="meta-label">Category</div>
            <div>
              <select
                className="meta-select"
                value={selectedTask.task.categoryId ?? ''}
                onChange={(event) => {
                  void updateTaskMeta({
                    taskId: selectedTask.task.id,
                    categoryId: (event.target.value || null) as TaskCategoryId | null,
                  })
                }}
                disabled={!selectedTask.permissions.canEdit}
                aria-label="Edit category"
              >
                <option value="">No category</option>
                {taskCategoryCatalog.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="meta-row">
            <div className="meta-label">Due date</div>
            <div>
              <input
                className="meta-select due-date-select"
                type="date"
                value={selectedTask.task.dueDate ?? ''}
                onChange={(event) => {
                  void updateTaskMeta({
                    taskId: selectedTask.task.id,
                    dueDate: event.target.value || null,
                  })
                }}
                disabled={!selectedTask.permissions.canEdit}
                aria-label="Edit due date"
              />
            </div>
          </div>
          <div className="meta-row">
            <div className="meta-label">Project</div>
            <div className="meta-value truncate" title={projectName}>
              {projectName}
            </div>
          </div>
        </div>

        {progressPercent === null ? (
          <div className="progress-block progress-block--activity">
            <div className="progress-top">
              <span>Activity</span>
              <span>
                {selectedTask.progressEntries.length}{' '}
                {selectedTask.progressEntries.length === 1 ? 'update' : 'updates'}
              </span>
            </div>
          </div>
        ) : (
          <div className="progress-block">
            <div className="progress-top">
              <span>Progress</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        )}
        </header>

        <nav className="detail-tabs" aria-label="Task detail sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tab${activeTab === tab.id ? ' active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="detail-content">
          {activeTab === 'details' ? (
            <div className="tab-pane active">
              <h2 className="section-title">Description</h2>
              <p className="copy">{selectedTask.task.description || 'No description has been added yet.'}</p>
              <div className="criteria">
                <div className="check-row">
                  <span className={`check-dot${selectedTask.progressEntries.length > 0 ? ' done' : ''}`} />
                  Progress log has {selectedTask.progressEntries.length} entries
                </div>
                <div className="check-row">
                  <span className={`check-dot${selectedTask.childrenProgress.total > 0 ? ' done' : ''}`} />
                  {selectedTask.childrenProgress.closed}/{selectedTask.childrenProgress.total} subtasks closed
                </div>
              </div>
            </div>
          ) : null}

        {activeTab === 'log' ? (
          <div className="tab-pane active">
            {selectedTask.progressEntries.length === 0 ? (
              <div className="empty-state">No progress entries yet.</div>
            ) : (
              [...selectedTask.progressEntries].reverse().map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="log-item log-item--action"
                  data-progress-entry-id={entry.id}
                  aria-label={`Add follow-up progress for ${mapRoundDisplay(entry.roundIndex)}`}
                  onClick={() => openProgressFollowUpFromDetail(openModal)}
                >
                  <header className="log-header">
                    <span className="log-round">{mapRoundDisplay(entry.roundIndex)}</span>
                    <span className="log-time">{formatRelativeTime(entry.createdAt)}</span>
                  </header>
                  <p className="log-text">{entry.summary || entry.content}</p>
                </button>
              ))
            )}
          </div>
        ) : null}

        {activeTab === 'subtasks' ? (
          <div className="tab-pane active">
            {selectedTask.children.length === 0 ? (
              <div className="empty-state">No subtasks.</div>
            ) : (
              selectedTask.children.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  className="subtask-item subtask-item--action"
                  data-task-id={child.id}
                  aria-label={`Open child task ${child.title}`}
                  onClick={() => {
                    void openChildTaskFromDetail(selectTaskAndLoad, child.id)
                  }}
                >
                  <span className="title truncate" title={child.title}>
                    {child.title}
                  </span>
                  <span className={`status ${child.status === 'closed' ? 'closed' : ''}`}>
                    {mapStatusDisplay(child.status)}
                  </span>
                </button>
              ))
            )}
          </div>
        ) : null}

        {activeTab === 'events' ? (
          <div className="tab-pane active">
            {selectedTask.events.length === 0 ? (
              <div className="empty-state">No events yet.</div>
            ) : (
              selectedTask.events.map((event) => (
                <article key={event.id} className="log-item">
                  <div className="flex justify-between items-center" style={{ gap: 12 }}>
                    <span className="event-title">{eventLabel(event.type)}</span>
                    <span className="event-meta">{formatRelativeTime(event.createdAt)}</span>
                  </div>
                </article>
              ))
            )}
          </div>
        ) : null}
        </div>

        <footer className="detail-footer">
          <div className="action-row">
            <button
              type="button"
              className="btn-full primary"
              onClick={() => {
                if (selectedTask.permissions.canAddProgress) {
                  openModal('add_progress')
                }
              }}
              disabled={!selectedTask.permissions.canAddProgress}
            >
              Add Progress
            </button>
          </div>
          <div className="action-row">
            {selectedTask.permissions.canReopen ? (
              <button
                type="button"
                className="btn-full outline"
                onClick={() => {
                  void reopenTask(selectedTask.task.id)
                }}
              >
                Reopen Task
              </button>
            ) : (
              <button
                type="button"
                className="btn-full outline"
                onClick={() => {
                  if (selectedTask.permissions.canCreateChild) {
                    openModal('split_task')
                  }
                }}
                disabled={!selectedTask.permissions.canCreateChild}
              >
                Split Task
              </button>
            )}
            <button
              type="button"
              className="btn-full outline"
              onClick={() => {
                if (selectedTask.permissions.canClose) {
                  openModal('close_task')
                }
              }}
              disabled={!selectedTask.permissions.canClose}
            >
              Close Task
            </button>
          </div>
        </footer>
      </aside>
    </div>
  )
}
