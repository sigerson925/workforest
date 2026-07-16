import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type MockUIState = {
  activePage: 'queue' | 'tree'
  windowMode: 'expanded' | 'island'
  islandVisualState: 'collapsed' | 'expandedPreview'
  islandDockEdge: 'left' | 'right'
  islandSuppressRestoreClick: boolean
  detailPanelOpen: boolean
  alwaysOnTop: boolean
  setActivePage: (page: 'queue' | 'tree') => void
  toggleActivePage: () => void
  enterIslandMode: () => void
  expandIslandPreview: () => void
  collapseIslandPreview: () => void
  restoreQueueFromIsland: () => void
  setIslandSuppressRestoreClick: (suppress: boolean) => void
  restoreExpandedWindow: () => void
  toggleAlwaysOnTop: () => void
  toastMessage: string | null
  clearToast: () => void
  eventsDrawerOpen: boolean
  closeEventsDrawer: () => void
  worktreesDrawerOpen: boolean
  closeWorktreesDrawer: () => void
  closeDetailPanel: () => void
  measuredQueueContentHeight: number | null
}

type MockTaskState = {
  activeLeafDockCards: Array<{ taskId: string; taskTitle: string }>
  edgeProgressIsland: {
    closedCount: number
    totalCount: number
    completionPercent: number
    topTask: { taskId: string; taskTitle: string; dueDateLabel: string } | null
  }
  closedTaskArchive: { closedCount: number; roots: unknown[] }
  worktreeListItems: Array<{ projectId: string; name: string }>
  loadWorktreeListItems: () => Promise<void>
}

const mocks = vi.hoisted(() => ({
  uiState: {
    activePage: 'queue' as 'queue' | 'tree',
    windowMode: 'expanded' as 'expanded' | 'island',
    islandVisualState: 'collapsed' as 'collapsed' | 'expandedPreview',
    islandDockEdge: 'right' as 'left' | 'right',
    islandSuppressRestoreClick: false,
    detailPanelOpen: false,
    alwaysOnTop: true,
    setActivePage: vi.fn(),
    toggleActivePage: vi.fn(),
    enterIslandMode: vi.fn(),
    expandIslandPreview: vi.fn(),
    collapseIslandPreview: vi.fn(),
    restoreQueueFromIsland: vi.fn(),
    setIslandSuppressRestoreClick: vi.fn(),
    restoreExpandedWindow: vi.fn(),
    toggleAlwaysOnTop: vi.fn(),
    toastMessage: null as string | null,
    clearToast: vi.fn(),
    eventsDrawerOpen: false,
    closeEventsDrawer: vi.fn(),
    worktreesDrawerOpen: false,
    closeWorktreesDrawer: vi.fn(),
    closeDetailPanel: vi.fn(),
    measuredQueueContentHeight: null,
  },
  taskState: {
    activeLeafDockCards: [
      { taskId: 'task-1', taskTitle: 'Fix parser crash' },
      { taskId: 'task-2', taskTitle: 'Ship tray controls' },
      { taskId: 'task-3', taskTitle: 'Polish docked panel' },
    ],
    edgeProgressIsland: {
      closedCount: 4,
      totalCount: 7,
      completionPercent: 57,
      topTask: {
        taskId: 'task-1',
        taskTitle: 'Fix parser crash',
        dueDateLabel: 'Jun 24',
      } as { taskId: string; taskTitle: string; dueDateLabel: string } | null,
    },
    closedTaskArchive: { closedCount: 4, roots: [] },
    worktreeListItems: [],
    loadWorktreeListItems: vi.fn(),
  },
}))

vi.mock('../../store/ui-store', () => ({
  useUIStore: (selector: (state: MockUIState) => unknown) => selector(mocks.uiState),
}))

vi.mock('../../store/task-store', () => ({
  useTaskStore: (selector: (state: MockTaskState) => unknown) => selector(mocks.taskState),
}))

vi.mock('../../components/TopBar', () => ({
  TopBar: () => <div className="mock-topbar">TopBar</div>,
}))

vi.mock('../../components/TaskDetailDrawer', () => ({
  TaskDetailDrawer: () => <aside className="mock-details">Worktree Details</aside>,
}))

vi.mock('../../components/ActiveLeafSidebar', () => ({
  ActiveLeafSidebar: () => (
    <aside className="mock-queue">
      <div className="mock-active-section">Active Leaf Tasks</div>
      <div className="mock-archive-section">Closed Tasks Archive</div>
    </aside>
  ),
}))

vi.mock('../../components/EventsDrawer', () => ({
  EventsDrawer: () => <aside className="mock-events">Events</aside>,
}))

vi.mock('../../components/Backdrop', () => ({
  Backdrop: ({ show, variant }: { show?: boolean; variant?: string }) =>
    show ? <div className={`mock-backdrop mock-backdrop--${variant}`}>Backdrop</div> : null,
}))

vi.mock('../../utils/desktop-window', () => ({
  collapseIslandPreview: vi.fn(),
  endIslandDrag: vi.fn(),
  expandIslandPreview: vi.fn(),
  startIslandDrag: vi.fn(),
  updateIslandDrag: vi.fn(),
  startWindowDrag: vi.fn(),
  initializeDockedWindow: vi.fn(),
  restoreQueueFromIsland: vi.fn(),
  startTreeWidthResize: vi.fn(),
  startVerticalResize: vi.fn(),
  syncDesktopShellMode: vi.fn(),
  syncAlwaysOnTop: vi.fn(),
}))

import { AppShell } from '../../components/layout/AppShell'

describe('docked panel shell layout', () => {
  beforeEach(() => {
    mocks.uiState.activePage = 'queue'
    mocks.uiState.windowMode = 'expanded'
    mocks.uiState.islandVisualState = 'collapsed'
    mocks.uiState.islandDockEdge = 'right'
    mocks.uiState.islandSuppressRestoreClick = false
    mocks.uiState.detailPanelOpen = false
    mocks.uiState.alwaysOnTop = true
    mocks.taskState.edgeProgressIsland = {
      closedCount: 4,
      totalCount: 7,
      completionPercent: 57,
      topTask: {
        taskId: 'task-1',
        taskTitle: 'Fix parser crash',
        dueDateLabel: 'Jun 24',
      },
    }
  })

  it('defaults to the queue page without details or tree content', () => {
    const markup = renderToStaticMarkup(
      <AppShell>
        <div className="mock-tree">Tree Canvas</div>
      </AppShell>,
    )

    expect(markup).toContain('workforest-shell--queue')
    expect(markup).toContain('mock-topbar')
    expect(markup).toContain('workforest-page-viewport')
    expect(markup).toContain('workforest-page-stack')
    expect(markup).toContain('workforest-page workforest-page--queue active')
    expect(markup).toContain('Active Leaf Tasks')
    expect(markup).toContain('Closed Tasks Archive')
    expect(markup).not.toContain('Worktree Details')
    expect(markup).not.toContain('Tree Canvas')
  })

  it('renders tree as a sibling page and opens details as an overlay drawer', () => {
    mocks.uiState.activePage = 'tree'
    mocks.uiState.detailPanelOpen = true

    const markup = renderToStaticMarkup(
      <AppShell>
        <div className="mock-tree">Tree Canvas</div>
      </AppShell>,
    )

    expect(markup).toContain('workforest-shell--tree')
    expect(markup).toContain('workforest-page workforest-page--tree active')
    expect(markup).toContain('Tree Canvas')
    expect(markup).not.toContain('Active Leaf Tasks')
    expect(markup).toContain('Worktree Details')
    expect(markup).toContain('mock-backdrop--blur')
    expect(markup).toContain('detail-drawer-overlay')
  })

  it('renders a collapsed edge progress island with the top task preview data available', () => {
    mocks.uiState.windowMode = 'island'

    const markup = renderToStaticMarkup(
      <AppShell>
        <div className="mock-tree">Tree Canvas</div>
      </AppShell>,
    )

    expect(markup).toContain('workforest-island')
    expect(markup).toContain('workforest-island--collapsed')
    expect(markup).toContain('workforest-island--right')
    expect(markup).toContain('--island-progress:57%')
    expect(markup).toContain('workforest-island__rail')
    expect(markup).toContain('workforest-island__rail-fill')
    expect(markup).toContain('workforest-island__status')
    expect(markup).toContain('Latest active')
    expect(markup).toContain('Fix parser crash')
    expect(markup).toContain('workforest-island__chip--due')
    expect(markup).toContain('Jun 24')
    expect(markup).toContain('workforest-island__chip--stats')
    expect(markup).toContain('3 open / 4 closed')
    expect(markup).toContain('Open WorkForest, 57% complete')
    expect(markup).not.toContain('Tree Canvas')
    expect(markup).not.toContain('Worktree Details')
    expect(markup).not.toContain('AGT-')
    expect(markup).not.toContain('Unassigned')
  })

  it('renders island empty preview text when no active task exists', () => {
    mocks.uiState.windowMode = 'island'
    mocks.uiState.islandVisualState = 'expandedPreview'
    mocks.uiState.islandDockEdge = 'left'
    mocks.taskState.edgeProgressIsland = {
      closedCount: 0,
      totalCount: 0,
      completionPercent: 0,
      topTask: null,
    }

    const markup = renderToStaticMarkup(
      <AppShell>
        <div className="mock-tree">Tree Canvas</div>
      </AppShell>,
    )

    expect(markup).toContain('workforest-island--expandedPreview')
    expect(markup).toContain('workforest-island--left')
    expect(markup).toContain('WorkForest')
    expect(markup).toContain('No active tasks')
    expect(markup).toContain('0 open / 0 closed')
    expect(markup).toContain('Open WorkForest, 0% complete')
  })
})
