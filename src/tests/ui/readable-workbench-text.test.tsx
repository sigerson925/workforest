import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

type MockUIState = {
  activeProjectId: string | null
  activePage: 'queue' | 'tree'
  windowMode: 'expanded' | 'island'
  detailPanelOpen: boolean
  openEventsDrawer: () => void
  openModal: (modal: string) => void
  expandProject: (projectId: string) => void
  pulseFocus: () => void
  setActivePage: (page: 'queue' | 'tree') => void
  toggleAlwaysOnTop: () => void
  alwaysOnTop: boolean
  enterIslandMode: () => void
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

type MockAgentState = {
  agents: Array<never>
}

const mocks = vi.hoisted(() => ({
  uiState: {
    activeProjectId: 'project-1',
    activePage: 'queue' as 'queue' | 'tree',
    windowMode: 'expanded' as 'expanded' | 'island',
    detailPanelOpen: false,
    openEventsDrawer: vi.fn(),
    openModal: vi.fn(),
    expandProject: vi.fn(),
    pulseFocus: vi.fn(),
    setActivePage: vi.fn(),
    toggleAlwaysOnTop: vi.fn(),
    alwaysOnTop: true,
    enterIslandMode: vi.fn(),
    closeDetailPanel: vi.fn(),
    openWorktreesDrawer: vi.fn(),
    topbarSearchOpen: false,
    openTopbarSearch: vi.fn(),
    closeTopbarSearch: vi.fn(),
  },
  taskState: {
    projects: [{ id: 'project-1', name: 'Orion Platform Redesign' }],
    tasks: [],
    selectTaskAndLoad: vi.fn(),
  },
  agentState: {
    agents: [],
  },
}))

vi.mock('../../store/ui-store', () => ({
  useUIStore: (selector: (state: MockUIState) => unknown) => selector(mocks.uiState),
}))

vi.mock('../../store/task-store', () => ({
  useTaskStore: (selector: (state: MockTaskState) => unknown) => selector(mocks.taskState),
}))

vi.mock('../../store/agent-store', () => ({
  useAgentStore: (selector: (state: MockAgentState) => unknown) => selector(mocks.agentState),
}))

import { TopBar } from '../../components/TopBar'

describe('readable workbench text', () => {
  it('renders topbar actions without damaged prototype glyphs', () => {
    const markup = renderToStaticMarkup(<TopBar />)

    expect(markup).toContain('WorkForest')
    expect(markup).not.toContain('>Tree<')
    expect(markup).not.toContain('>Agents<')
    expect(markup).toContain('Search tasks')
    expect(markup).not.toContain('Search tasks, agents')
    expect(markup).not.toContain('Search tasks and agents')
    expect(markup).not.toContain('docs')
    expect(markup).toContain('Recent Events')
    expect(markup).toContain('New Worktree')
    expect(markup).toContain('New Task')
    expect(markup).not.toContain('Board')
    expect(markup).not.toContain('Timeline')
    expect(markup).not.toContain('Insights')
    expect(markup).not.toContain('Projects')
    expect(markup).not.toContain('Orion Platform Redesign')
    expect(markup).not.toContain('Intelligence')
    expect(markup).not.toContain('Current user')
    expect(markup).not.toContain('AK')
    expect(markup).not.toMatch(/[�鏆浠杩鎼鍏娣鉁鈥鈱馃]/)
  })
})
