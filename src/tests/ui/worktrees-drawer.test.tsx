import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  uiState: {
    worktreesDrawerOpen: true,
    activeProjectId: 'project-visible',
    closeWorktreesDrawer: vi.fn(),
    switchActiveProject: vi.fn(),
  },
  taskState: {
    worktreeListItems: [
      {
        projectId: 'project-visible',
        name: 'Visible Worktree',
        isHidden: false,
        isCurrent: true,
        recentActivityAt: '2026-06-20T00:00:00.000Z',
      },
      {
        projectId: 'project-hidden',
        name: 'Hidden Worktree',
        isHidden: true,
        isCurrent: false,
        recentActivityAt: '2026-06-19T00:00:00.000Z',
      },
    ],
    loadWorktreeListItems: vi.fn(),
    hideWorktree: vi.fn(),
    unhideWorktree: vi.fn(),
    deleteWorktree: vi.fn(),
  },
}))

vi.mock('../../store/ui-store', () => ({
  useUIStore: (selector: (state: typeof mocks.uiState) => unknown) => selector(mocks.uiState),
}))

vi.mock('../../store/task-store', () => ({
  useTaskStore: (selector: (state: typeof mocks.taskState) => unknown) => selector(mocks.taskState),
}))

import { WorktreesDrawer } from '../../components/WorktreesDrawer'

describe('WorktreesDrawer', () => {
  it('renders visible and hidden worktree lifecycle actions', () => {
    const markup = renderToStaticMarkup(<WorktreesDrawer />)

    expect(markup).toContain('Visible Worktree')
    expect(markup).toContain('Hidden Worktree')
    expect(markup).toContain('aria-label="Hide worktree"')
    expect(markup).toContain('aria-label="Unhide worktree"')
    expect(markup).toContain('aria-label="Delete worktree"')
    expect(markup).toContain('worktrees-drawer__item--hidden')
    expect(markup).toContain('type="button" class="worktrees-drawer__select"')
  })
})
