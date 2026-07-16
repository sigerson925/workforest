import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useUIStore } from '../../store/ui-store'
import { useTaskStore } from '../../store/task-store'
import { TopBar } from '../TopBar'
import { TaskDetailDrawer } from '../TaskDetailDrawer'
import { ActiveLeafSidebar } from '../ActiveLeafSidebar'
import { EventsDrawer } from '../EventsDrawer'
import { WorktreesDrawer } from '../WorktreesDrawer'
import { Backdrop } from '../Backdrop'
import {
  collapseIslandPreview,
  endIslandDrag,
  expandIslandPreview,
  initializeDockedWindow,
  restoreQueueFromIsland,
  startIslandDrag,
  startTreeWidthResize,
  startVerticalResize,
  syncAlwaysOnTop,
  syncDesktopShellMode,
  updateIslandDrag,
} from '../../utils/desktop-window'
import { QUEUE_WINDOW_WIDTH } from '../../utils/docked-window'
import { getIslandPointerLeaveCollapseDelay } from '../../utils/island-hover'

type AppShellProps = {
  children: ReactNode
  overlay?: ReactNode
}

const WORKFOREST_WINDOW_MODE_ATTRIBUTE = 'data-workforest-window-mode'
const ISLAND_EXPAND_STABILIZE_MS = 260
const ISLAND_COLLAPSE_DELAY_MS = 160

function getIslandHoverNow() {
  return window.performance.now()
}

function WorkForestIsland() {
  const islandVisualState = useUIStore((state) => state.islandVisualState)
  const expandIslandPreviewState = useUIStore((state) => state.expandIslandPreview)
  const collapseIslandPreviewState = useUIStore((state) => state.collapseIslandPreview)
  const restoreQueueFromIslandState = useUIStore((state) => state.restoreQueueFromIsland)
  const islandDockEdge = useUIStore((state) => state.islandDockEdge)
  const islandSuppressRestoreClick = useUIStore((state) => state.islandSuppressRestoreClick)
  const setIslandSuppressRestoreClick = useUIStore((state) => state.setIslandSuppressRestoreClick)
  const edgeProgressIsland = useTaskStore((state) => state.edgeProgressIsland)
  const islandButtonRef = useRef<HTMLButtonElement | null>(null)
  const collapseTimerRef = useRef<number | null>(null)
  const expandStartedAtRef = useRef<number | null>(null)
  const dragStartRef = useRef<{ screenX: number; screenY: number; dragging: boolean } | null>(null)
  const title = edgeProgressIsland.topTask?.taskTitle ?? 'WorkForest'
  const dueDateLabel = edgeProgressIsland.topTask?.dueDateLabel ?? 'No active tasks'
  const statusLabel = edgeProgressIsland.topTask ? 'Latest active' : 'No active tasks'
  const openCount = Math.max(0, edgeProgressIsland.totalCount - edgeProgressIsland.closedCount)
  const statsLabel = `${openCount} open / ${edgeProgressIsland.closedCount} closed`
  const progressLabel = `${edgeProgressIsland.completionPercent}%`

  const clearCollapseTimer = () => {
    if (collapseTimerRef.current === null) return
    window.clearTimeout(collapseTimerRef.current)
    collapseTimerRef.current = null
  }

  const scheduleCollapse = (delayMs = ISLAND_COLLAPSE_DELAY_MS) => {
    clearCollapseTimer()
    collapseTimerRef.current = window.setTimeout(() => {
      collapseTimerRef.current = null
      if (islandButtonRef.current?.matches(':hover')) return
      expandStartedAtRef.current = null
      collapseIslandPreviewState()
      void collapseIslandPreview()
    }, delayMs)
  }

  const beginIslandDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    dragStartRef.current = { screenX: event.screenX, screenY: event.screenY, dragging: false }
    setIslandSuppressRestoreClick(false)
    void startIslandDrag(event)

    const update = (pointerEvent: PointerEvent) => {
      const start = dragStartRef.current
      if (!start) return

      const deltaX = pointerEvent.screenX - start.screenX
      const deltaY = pointerEvent.screenY - start.screenY
      const distance = Math.hypot(deltaX, deltaY)
      if (distance > 5) {
        start.dragging = true
        setIslandSuppressRestoreClick(true)
      }
      void updateIslandDrag(pointerEvent)
    }

    const end = () => {
      window.removeEventListener('pointermove', update)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      void endIslandDrag()
      dragStartRef.current = null
    }

    window.addEventListener('pointermove', update)
    window.addEventListener('pointerup', end, { once: true })
    window.addEventListener('pointercancel', end, { once: true })
  }

  useEffect(() => clearCollapseTimer, [])

  return (
    <button
      type="button"
      ref={islandButtonRef}
      className={`workforest-island workforest-island--${islandVisualState} workforest-island--${islandDockEdge}`}
      style={{ '--island-progress': `${edgeProgressIsland.completionPercent}%` } as CSSProperties}
      onPointerDown={beginIslandDrag}
      onPointerEnter={() => {
        if (dragStartRef.current) return
        clearCollapseTimer()
        expandStartedAtRef.current = getIslandHoverNow()
        expandIslandPreviewState()
        void expandIslandPreview()
      }}
      onPointerLeave={() => {
        if (dragStartRef.current) return
        const expandStartedAt = expandStartedAtRef.current
        const elapsedSinceExpandMs = expandStartedAt === null ? ISLAND_EXPAND_STABILIZE_MS : getIslandHoverNow() - expandStartedAt
        scheduleCollapse(
          getIslandPointerLeaveCollapseDelay({
            elapsedSinceExpandMs,
            stabilizeMs: ISLAND_EXPAND_STABILIZE_MS,
            collapseDelayMs: ISLAND_COLLAPSE_DELAY_MS,
          }),
        )
      }}
      onClick={() => {
        if (islandSuppressRestoreClick) {
          setIslandSuppressRestoreClick(false)
          return
        }
        clearCollapseTimer()
        expandStartedAtRef.current = null
        restoreQueueFromIslandState()
        void restoreQueueFromIsland()
      }}
      aria-label={`Open WorkForest, ${progressLabel} complete`}
    >
      <span className="workforest-island__rail" aria-hidden="true">
        <span className="workforest-island__rail-fill" />
      </span>
      <span className="workforest-island__preview">
        <span className="workforest-island__content">
          <span className="workforest-island__status">
            <span className="workforest-island__status-dot" aria-hidden="true" />
            <span>{statusLabel}</span>
          </span>
          <span className="workforest-island__title" title={title}>
            {title}
          </span>
          <span className="workforest-island__footer">
            <span className="workforest-island__chip workforest-island__chip--due" title={dueDateLabel}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>{dueDateLabel}</span>
            </span>
            <span className="workforest-island__chip workforest-island__chip--stats" title={statsLabel}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="9" y1="3" x2="9" y2="21" />
              </svg>
              <span>{statsLabel}</span>
            </span>
          </span>
        </span>
      </span>
    </button>
  )
}

export function AppShell({ children, overlay }: AppShellProps) {
  const toastMessage = useUIStore((state) => state.toastMessage)
  const clearToast = useUIStore((state) => state.clearToast)
  const eventsDrawerOpen = useUIStore((state) => state.eventsDrawerOpen)
  const worktreesDrawerOpen = useUIStore((state) => state.worktreesDrawerOpen)
  const closeEventsDrawer = useUIStore((state) => state.closeEventsDrawer)
  const closeWorktreesDrawer = useUIStore((state) => state.closeWorktreesDrawer)
  const closeDetailPanel = useUIStore((state) => state.closeDetailPanel)
  const activePage = useUIStore((state) => state.activePage)
  const windowMode = useUIStore((state) => state.windowMode)
  const detailPanelOpen = useUIStore((state) => state.detailPanelOpen)
  const alwaysOnTop = useUIStore((state) => state.alwaysOnTop)
  const [renderDetailDrawer, setRenderDetailDrawer] = useState(detailPanelOpen)
  const [detailDrawerVisible, setDetailDrawerVisible] = useState(false)
  const [desktopShellReady, setDesktopShellReady] = useState(false)

  useLayoutEffect(() => {
    document.documentElement.dataset.workforestWindowMode = windowMode
    document.body.dataset.workforestWindowMode = windowMode

    return () => {
      document.documentElement.removeAttribute(WORKFOREST_WINDOW_MODE_ATTRIBUTE)
      document.body.removeAttribute(WORKFOREST_WINDOW_MODE_ATTRIBUTE)
    }
  }, [windowMode])

  useEffect(() => {
    if (!toastMessage) return

    const timer = window.setTimeout(() => {
      clearToast()
    }, 3200)

    return () => window.clearTimeout(timer)
  }, [toastMessage, clearToast])

  useEffect(() => {
    let cancelled = false

    void initializeDockedWindow().finally(() => {
      if (!cancelled) {
        setDesktopShellReady(true)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!desktopShellReady) return
    void syncDesktopShellMode({ activePage, windowMode })
  }, [activePage, desktopShellReady, windowMode])

  useEffect(() => {
    void syncAlwaysOnTop(alwaysOnTop)
  }, [alwaysOnTop])

  useEffect(() => {
    if (detailPanelOpen) {
      let revealFrame: number | null = null
      const mountFrame = window.requestAnimationFrame(() => {
        setRenderDetailDrawer(true)
        revealFrame = window.requestAnimationFrame(() => {
          setDetailDrawerVisible(true)
        })
      })
      return () => {
        window.cancelAnimationFrame(mountFrame)
        if (revealFrame !== null) window.cancelAnimationFrame(revealFrame)
      }
    }

    const closeFrame = window.requestAnimationFrame(() => {
      setDetailDrawerVisible(false)
    })
    const timer = window.setTimeout(() => {
      setRenderDetailDrawer(false)
    }, 520)

    return () => {
      window.cancelAnimationFrame(closeFrame)
      window.clearTimeout(timer)
    }
  }, [detailPanelOpen])

  if (windowMode === 'island') {
    return (
      <div className="app app--island">
        <WorkForestIsland />
        {toastMessage ? <div className="toast">{toastMessage}</div> : null}
      </div>
    )
  }

  return (
    <div
      className={`app app--docked workforest-shell workforest-shell--${activePage}${detailPanelOpen ? ' workforest-shell--detail-open' : ''}`}
      style={{ '--queue-window-width': `${QUEUE_WINDOW_WIDTH}px` } as CSSProperties}
    >
      <div
        className="workforest-resize-handle workforest-resize-handle--north"
        onPointerDown={(event) => {
          event.preventDefault()
          void startVerticalResize('North', event)
        }}
        aria-hidden="true"
      />
      <div
        className="workforest-resize-handle workforest-resize-handle--south"
        onPointerDown={(event) => {
          event.preventDefault()
          void startVerticalResize('South', event)
        }}
        aria-hidden="true"
      />
      {activePage === 'tree' ? (
        <div
          className="workforest-resize-handle workforest-resize-handle--tree-west"
          onPointerDown={(event) => {
            event.preventDefault()
            void startTreeWidthResize(event)
          }}
          aria-hidden="true"
        />
      ) : null}
      <TopBar />
      <div
        className="workforest-page-viewport"
        onClickCapture={() => {
          if (detailPanelOpen) {
            closeDetailPanel()
          }
        }}
      >
        <div className="workforest-page-stack">
          <section
            className={`workforest-page workforest-page--queue${activePage === 'queue' ? ' active' : ''}`}
            aria-hidden={activePage !== 'queue'}
          >
            {activePage === 'queue' ? (
              <div className="workforest-page-queue">
                <ActiveLeafSidebar />
              </div>
            ) : null}
          </section>
          <section
            className={`workforest-page workforest-page--tree${activePage === 'tree' ? ' active' : ''}`}
            aria-hidden={activePage !== 'tree'}
          >
            {activePage === 'tree' ? <main className="canvas-container docked-tree-panel">{children}</main> : null}
          </section>
        </div>
      </div>
      <Backdrop show={detailPanelOpen} variant="blur" interactive={false} onClick={closeDetailPanel} />
      <Backdrop show={worktreesDrawerOpen} variant="blur" onClick={closeWorktreesDrawer} />
      {renderDetailDrawer ? (
        <div
          className={`detail-drawer-overlay${detailDrawerVisible ? ' open' : ''}`}
          aria-hidden={!detailPanelOpen}
          inert={!detailPanelOpen}
        >
          <TaskDetailDrawer />
        </div>
      ) : null}
      <WorktreesDrawer />
      {overlay}
      <Backdrop show={eventsDrawerOpen} onClick={closeEventsDrawer} />
      <EventsDrawer />
      {toastMessage ? <div className="toast">{toastMessage}</div> : null}
    </div>
  )
}
