import { beforeEach, describe, expect, it } from 'vitest'
import { useUIStore } from '../../store/ui-store'

describe('docked shell UI state', () => {
  beforeEach(() => {
    useUIStore.setState({
      selectedTaskId: null,
      detailDrawerOpen: false,
      detailPanelOpen: false,
      activePage: 'queue',
      windowMode: 'expanded',
      islandVisualState: 'collapsed',
      islandDockEdge: 'right',
      islandDockOffsetY: null,
      islandSuppressRestoreClick: false,
      lastExpandedPage: 'queue',
      expandedWindowHeight: null,
      measuredQueueContentHeight: null,
      alwaysOnTop: true,
      eventsDrawerOpen: false,
      worktreesDrawerOpen: false,
      topbarSearchOpen: false,
      activeProjectId: null,
    })
  })

  it('starts in queue page with the detail drawer closed', () => {
    const state = useUIStore.getState()

    expect(state.activePage).toBe('queue')
    expect(state.windowMode).toBe('expanded')
    expect(state.detailPanelOpen).toBe(false)
    expect(state.alwaysOnTop).toBe(true)
  })

  it('opens details without switching away from the current page', () => {
    useUIStore.getState().openDetailPanel()

    expect(useUIStore.getState().activePage).toBe('queue')
    expect(useUIStore.getState().detailPanelOpen).toBe(true)
  })

  it('switches the active page independently of the detail drawer', () => {
    useUIStore.getState().setActivePage('tree')
    expect(useUIStore.getState().activePage).toBe('tree')
    expect(useUIStore.getState().lastExpandedPage).toBe('tree')

    useUIStore.getState().openDetailPanel()
    expect(useUIStore.getState().activePage).toBe('tree')
    expect(useUIStore.getState().detailPanelOpen).toBe(true)

    useUIStore.getState().enterIslandMode()

    expect(useUIStore.getState().windowMode).toBe('island')
    expect(useUIStore.getState().islandVisualState).toBe('collapsed')
    expect(useUIStore.getState().detailPanelOpen).toBe(false)
    expect(useUIStore.getState().activePage).toBe('tree')

    useUIStore.getState().restoreExpandedWindow()

    expect(useUIStore.getState().windowMode).toBe('expanded')
    expect(useUIStore.getState().islandVisualState).toBe('collapsed')
    expect(useUIStore.getState().activePage).toBe('tree')
    expect(useUIStore.getState().detailPanelOpen).toBe(false)
  })

  it('keeps details and recent events mutually exclusive', () => {
    useUIStore.getState().openDetailPanel()
    expect(useUIStore.getState().detailPanelOpen).toBe(true)
    expect(useUIStore.getState().eventsDrawerOpen).toBe(false)

    useUIStore.getState().openEventsDrawer()
    expect(useUIStore.getState().eventsDrawerOpen).toBe(true)
    expect(useUIStore.getState().detailPanelOpen).toBe(false)

    useUIStore.getState().selectTask('task-1')
    expect(useUIStore.getState().selectedTaskId).toBe('task-1')
    expect(useUIStore.getState().detailPanelOpen).toBe(true)
    expect(useUIStore.getState().eventsDrawerOpen).toBe(false)
  })

  it('keeps worktrees drawer mutually exclusive with right-side drawers', () => {
    useUIStore.getState().openDetailPanel()
    useUIStore.getState().openWorktreesDrawer()

    expect(useUIStore.getState().worktreesDrawerOpen).toBe(true)
    expect(useUIStore.getState().detailPanelOpen).toBe(false)
    expect(useUIStore.getState().eventsDrawerOpen).toBe(false)

    useUIStore.getState().openEventsDrawer()

    expect(useUIStore.getState().eventsDrawerOpen).toBe(true)
    expect(useUIStore.getState().worktreesDrawerOpen).toBe(false)
  })

  it('hydrates shell preferences without forcing the visible page when requested', () => {
    useUIStore.getState().hydrateShellPreferences(
      {
        sharedExpandedHeight: 710,
        treeExpandedWidth: 920,
        lastExpandedPage: 'tree',
        activeProjectId: 'project-3',
        alwaysOnTop: false,
        islandDockEdge: 'left',
        islandDockOffsetY: 320,
      },
      { applyActivePage: false },
    )

    expect(useUIStore.getState().activePage).toBe('queue')
    expect(useUIStore.getState().lastExpandedPage).toBe('tree')
    expect(useUIStore.getState().activeProjectId).toBe('project-3')
    expect(useUIStore.getState().expandedWindowHeight).toBe(710)
    expect(useUIStore.getState().treeExpandedWidth).toBe(920)
    expect(useUIStore.getState().alwaysOnTop).toBe(false)
    expect(useUIStore.getState().islandDockEdge).toBe('left')
    expect(useUIStore.getState().islandDockOffsetY).toBe(320)
  })

  it('hydrates shell preferences and persists active worktree state in memory', () => {
    useUIStore.getState().hydrateShellPreferences({
      sharedExpandedHeight: 700,
      treeExpandedWidth: 900,
      lastExpandedPage: 'tree',
      activeProjectId: 'project-2',
      alwaysOnTop: false,
      islandDockEdge: 'right',
      islandDockOffsetY: 440,
    })

    expect(useUIStore.getState().activePage).toBe('tree')
    expect(useUIStore.getState().lastExpandedPage).toBe('tree')
    expect(useUIStore.getState().activeProjectId).toBe('project-2')
    expect(useUIStore.getState().expandedWindowHeight).toBe(700)
    expect(useUIStore.getState().treeExpandedWidth).toBe(900)
    expect(useUIStore.getState().alwaysOnTop).toBe(false)
    expect(useUIStore.getState().islandDockEdge).toBe('right')
    expect(useUIStore.getState().islandDockOffsetY).toBe(440)
  })

  it('switches active worktree by clearing task selection and closing drawers', () => {
    useUIStore.setState({
      selectedTaskId: 'task-1',
      detailPanelOpen: true,
      detailDrawerOpen: true,
      worktreesDrawerOpen: true,
      activeProjectId: 'project-1',
    })

    useUIStore.getState().switchActiveProject('project-2')

    expect(useUIStore.getState().activeProjectId).toBe('project-2')
    expect(useUIStore.getState().selectedTaskId).toBeNull()
    expect(useUIStore.getState().detailPanelOpen).toBe(false)
    expect(useUIStore.getState().worktreesDrawerOpen).toBe(false)
  })

  it('tracks non-persisted island preview state and restores queue from island', () => {
    useUIStore.setState({
      activePage: 'tree',
      windowMode: 'expanded',
      detailPanelOpen: true,
      detailDrawerOpen: true,
      eventsDrawerOpen: true,
      worktreesDrawerOpen: true,
      topbarSearchOpen: true,
      islandSuppressRestoreClick: true,
    })

    useUIStore.getState().enterIslandMode()
    expect(useUIStore.getState().windowMode).toBe('island')
    expect(useUIStore.getState().activePage).toBe('tree')
    expect(useUIStore.getState().islandVisualState).toBe('collapsed')
    expect(useUIStore.getState().islandSuppressRestoreClick).toBe(false)
    expect(useUIStore.getState().detailPanelOpen).toBe(false)
    expect(useUIStore.getState().eventsDrawerOpen).toBe(false)
    expect(useUIStore.getState().worktreesDrawerOpen).toBe(false)
    expect(useUIStore.getState().topbarSearchOpen).toBe(false)

    useUIStore.getState().expandIslandPreview()
    expect(useUIStore.getState().islandVisualState).toBe('expandedPreview')

    useUIStore.getState().collapseIslandPreview()
    expect(useUIStore.getState().islandVisualState).toBe('collapsed')

    useUIStore.setState({
      windowMode: 'island',
      activePage: 'tree',
      islandVisualState: 'expandedPreview',
      detailPanelOpen: true,
      detailDrawerOpen: true,
      eventsDrawerOpen: true,
      worktreesDrawerOpen: true,
      topbarSearchOpen: true,
      islandSuppressRestoreClick: true,
    })

    useUIStore.getState().restoreQueueFromIsland()

    expect(useUIStore.getState().windowMode).toBe('expanded')
    expect(useUIStore.getState().activePage).toBe('queue')
    expect(useUIStore.getState().lastExpandedPage).toBe('queue')
    expect(useUIStore.getState().islandVisualState).toBe('collapsed')
    expect(useUIStore.getState().islandSuppressRestoreClick).toBe(false)
    expect(useUIStore.getState().detailPanelOpen).toBe(false)
    expect(useUIStore.getState().eventsDrawerOpen).toBe(false)
    expect(useUIStore.getState().worktreesDrawerOpen).toBe(false)
    expect(useUIStore.getState().topbarSearchOpen).toBe(false)
  })

  it('tracks island drag suppression separately from island visual state', () => {
    useUIStore.getState().enterIslandMode()
    useUIStore.getState().expandIslandPreview()
    useUIStore.getState().setIslandSuppressRestoreClick(true)

    expect(useUIStore.getState().islandVisualState).toBe('expandedPreview')
    expect(useUIStore.getState().islandSuppressRestoreClick).toBe(true)

    useUIStore.getState().collapseIslandPreview()

    expect(useUIStore.getState().islandVisualState).toBe('collapsed')
    expect(useUIStore.getState().islandSuppressRestoreClick).toBe(true)
  })
})
