import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

type MockUIState = {
  activePage: 'queue' | 'tree'
  alwaysOnTop: boolean
  openEventsDrawer: () => void
  openModal: (modal: string) => void
  expandProject: (projectId: string) => void
  pulseFocus: () => void
  toggleAlwaysOnTop: () => void
  enterIslandMode: () => void
  setActivePage: (page: 'queue' | 'tree') => void
  closeDetailPanel: () => void
  openWorktreesDrawer: () => void
  topbarSearchOpen: boolean
  openTopbarSearch: () => void
  closeTopbarSearch: () => void
}

type MockTaskState = {
  projects: Array<{ id: string; name: string }>
  tasks: Array<never>
  selectTaskAndLoad: (taskId: string) => Promise<void>
}

const mocks = vi.hoisted(() => ({
  uiState: {
    activePage: 'queue' as 'queue' | 'tree',
    alwaysOnTop: true,
    openEventsDrawer: vi.fn(),
    openModal: vi.fn(),
    expandProject: vi.fn(),
    pulseFocus: vi.fn(),
    toggleAlwaysOnTop: vi.fn(),
    enterIslandMode: vi.fn(),
    setActivePage: vi.fn(),
    closeDetailPanel: vi.fn(),
    openWorktreesDrawer: vi.fn(),
    topbarSearchOpen: false,
    openTopbarSearch: vi.fn(),
    closeTopbarSearch: vi.fn(),
  },
  taskState: {
    projects: [{ id: 'project-1', name: 'Worktree One' }],
    tasks: [],
    selectTaskAndLoad: vi.fn(),
  },
}))

vi.mock('../../store/ui-store', () => ({
  useUIStore: (selector: (state: MockUIState) => unknown) => selector(mocks.uiState),
}))

vi.mock('../../store/task-store', () => ({
  useTaskStore: (selector: (state: MockTaskState) => unknown) => selector(mocks.taskState),
}))

vi.mock('../../utils/desktop-window', () => ({
  closeWorkForest: vi.fn(),
  startWindowDrag: vi.fn(),
}))

import { TopBar } from '../../components/TopBar'

const expectedTreeOrder = [
  'Search tasks',
  'New Worktree',
  'New Task',
  'Manage Task Labels',
  'Recent Events',
  'Disable always on top',
  'Minimize to island',
  'Close WorkForest',
]

function expectTreeActionOrder(markup: string) {
  let lastIndex = -1

  expectedTreeOrder.forEach((label) => {
    const index = markup.indexOf(label)
    expect(index, `${label} should be rendered`).toBeGreaterThanOrEqual(0)
    expect(index, `${label} should follow previous action`).toBeGreaterThan(lastIndex)
    lastIndex = index
  })

  expect(markup.indexOf('top-actions__creation')).toBeLessThan(markup.indexOf('top-actions__utility'))
}

describe('topbar action layout', () => {
  it('uses a queue-only overflow menu for secondary actions', () => {
    mocks.uiState.activePage = 'queue'
    mocks.uiState.topbarSearchOpen = false

    const markup = renderToStaticMarkup(<TopBar />)

    expect(markup).toContain('top-bar--queue')
    expect(markup).toContain('More actions')
    expect(markup).toContain('topbar-overflow')
    expect(markup).toContain('topbar-overflow__menu')
    expect(markup).toContain('Search tasks')
    expect(markup).toContain('Recent Events')
    expect(markup).toContain('Manage Task Labels')
    expect(markup).toContain('New Worktree')
    expect(markup).toContain('New Task')
    expect(markup).not.toContain('top-actions__creation')

    expect(markup.indexOf('topbar-overflow')).toBeLessThan(markup.indexOf('top-actions__utility'))
    expect(markup.indexOf('Disable always on top')).toBeGreaterThan(markup.indexOf('top-actions__utility'))
    expect(markup.indexOf('Minimize to island')).toBeGreaterThan(markup.indexOf('Disable always on top'))
    expect(markup.indexOf('Close WorkForest')).toBeGreaterThan(markup.indexOf('Minimize to island'))
  })

  it('keeps tree actions directly visible in the existing order', () => {
    mocks.uiState.activePage = 'tree'
    mocks.uiState.topbarSearchOpen = false

    const markup = renderToStaticMarkup(<TopBar />)

    expect(markup).toContain('top-bar--tree')
    expect(markup).toContain('Open worktrees')
    expectTreeActionOrder(markup)
    expect(markup).not.toContain('More actions')
    expect(markup).not.toContain('topbar-overflow')
  })
})
