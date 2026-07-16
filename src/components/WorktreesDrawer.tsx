import { useEffect, useRef, useState, type MouseEvent } from 'react'
import type { WorktreeListItemView } from '../domain/models'
import { useTaskStore } from '../store/task-store'
import { useUIStore } from '../store/ui-store'
import { CloseIcon, EyeIcon, EyeOffIcon, TrashIcon } from './icons/workforest-icons'


export function WorktreesDrawer() {
  const worktreesDrawerOpen = useUIStore((state) => state.worktreesDrawerOpen)
  const closeWorktreesDrawer = useUIStore((state) => state.closeWorktreesDrawer)
  const switchActiveProject = useUIStore((state) => state.switchActiveProject)
  const activeProjectId = useUIStore((state) => state.activeProjectId)
  const worktreeListItems = useTaskStore((state) => state.worktreeListItems)
  const loadWorktreeListItems = useTaskStore((state) => state.loadWorktreeListItems)
  const hideWorktree = useTaskStore((state) => state.hideWorktree)
  const unhideWorktree = useTaskStore((state) => state.unhideWorktree)
  const deleteWorktree = useTaskStore((state) => state.deleteWorktree)
  const firstItemRef = useRef<HTMLButtonElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const [deleteCandidate, setDeleteCandidate] = useState<WorktreeListItemView | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!worktreesDrawerOpen) return
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    void loadWorktreeListItems()
    const frame = window.requestAnimationFrame(() => firstItemRef.current?.focus())
    return () => {
      window.cancelAnimationFrame(frame)
      const previousFocus = previousFocusRef.current
      previousFocusRef.current = null
      if (previousFocus?.isConnected) {
        previousFocus.focus()
      }
    }
  }, [loadWorktreeListItems, worktreesDrawerOpen])

  useEffect(() => {
    if (!worktreesDrawerOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (deleteCandidate) {
          setDeleteCandidate(null)
          return
        }
        closeWorktreesDrawer()
        return
      }

      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      const items = Array.from(document.querySelectorAll<HTMLButtonElement>('.worktrees-drawer__select'))
      const enabledItems = items.filter((item) => !item.disabled)
      if (enabledItems.length === 0) return
      const currentIndex = enabledItems.findIndex((item) => item === document.activeElement)
      const delta = event.key === 'ArrowDown' ? 1 : -1
      const nextIndex = currentIndex < 0 ? 0 : (currentIndex + delta + enabledItems.length) % enabledItems.length
      event.preventDefault()
      enabledItems[nextIndex]?.focus()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [closeWorktreesDrawer, deleteCandidate, worktreesDrawerOpen])

  const handleSelect = (item: WorktreeListItemView) => {
    if (item.isHidden) return

    if (item.projectId === activeProjectId) {
      closeWorktreesDrawer()
      return
    }

    switchActiveProject(item.projectId)
  }

  const handleToggleHidden = async (event: MouseEvent<HTMLButtonElement>, item: WorktreeListItemView) => {
    event.stopPropagation()
    if (item.isHidden) {
      await unhideWorktree(item.projectId)
      return
    }

    await hideWorktree(item.projectId)
  }

  const handleDeleteRequest = (event: MouseEvent<HTMLButtonElement>, item: WorktreeListItemView) => {
    event.stopPropagation()
    setDeleteCandidate(item)
  }

  const handleConfirmDelete = async () => {
    if (!deleteCandidate) return

    setIsDeleting(true)
    try {
      await deleteWorktree(deleteCandidate.projectId)
      setDeleteCandidate(null)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <aside
      className={`worktrees-drawer${worktreesDrawerOpen ? ' open' : ''}`}
      aria-hidden={!worktreesDrawerOpen}
      inert={!worktreesDrawerOpen}
    >
      <header className="worktrees-drawer__header">
        <h2>My Worktrees</h2>
        <button type="button" className="subtle-icon" onClick={closeWorktreesDrawer} aria-label="Close worktrees">
          <CloseIcon />
        </button>
      </header>
      <div className="worktrees-drawer__list">
        {worktreeListItems.map((item, index) => (
          <div
            key={item.projectId}
            className={`worktrees-drawer__item${item.projectId === activeProjectId ? ' active' : ''}${
              item.isHidden ? ' worktrees-drawer__item--hidden' : ''
            }`}
          >
            <button
              ref={index === 0 ? firstItemRef : undefined}
              type="button"
              className="worktrees-drawer__select"
              onClick={() => handleSelect(item)}
              disabled={item.isHidden}
              aria-label={`Select ${item.name}`}
            >
              <span className="truncate" title={item.name}>
                {item.name}
              </span>
              {item.projectId === activeProjectId ? <span className="worktrees-drawer__active-dot" /> : null}
            </button>
            <div className="worktrees-drawer__actions" aria-label={`${item.name} actions`}>
              <button
                type="button"
                className="subtle-icon worktrees-drawer__action"
                onClick={(event) => void handleToggleHidden(event, item)}
                aria-label={item.isHidden ? 'Unhide worktree' : 'Hide worktree'}
                title={item.isHidden ? 'Unhide worktree' : 'Hide worktree'}
              >
                {item.isHidden ? <EyeOffIcon /> : <EyeIcon />}
              </button>
              <button
                type="button"
                className="subtle-icon worktrees-drawer__action worktrees-drawer__action--danger"
                onClick={(event) => handleDeleteRequest(event, item)}
                aria-label="Delete worktree"
                title="Delete worktree"
              >
                <TrashIcon />
              </button>
            </div>
          </div>
        ))}
      </div>
      {deleteCandidate ? (
        <div className="worktree-delete-confirmation" role="alertdialog" aria-modal="true" aria-label="Delete worktree confirmation">
          <div className="worktree-delete-confirmation__title">Delete {deleteCandidate.name}?</div>
          <p>This permanently removes this worktree, its tasks, progress logs, and events.</p>
          <div className="worktree-delete-confirmation__actions">
            <button type="button" className="ghost-btn" onClick={() => setDeleteCandidate(null)} disabled={isDeleting}>
              Cancel
            </button>
            <button type="button" className="danger-btn" onClick={() => void handleConfirmDelete()} disabled={isDeleting}>
              Delete Worktree
            </button>
          </div>
        </div>
      ) : null}
    </aside>
  )
}
