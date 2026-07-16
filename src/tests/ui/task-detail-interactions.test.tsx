import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TaskDetailView } from '../../domain/models'

type MockUIState = {
  detailPanelOpen: boolean
  closeDetailPanel: () => void
  openDetailPanel: () => void
  activeProjectId: string | null
  selectedTaskId: string | null
  openModal: (modal: string) => void
}
type MockTaskState = {
  selectedTaskDetail: TaskDetailView | null
  projects: Array<{ id: string; name: string; description?: string; categoryId?: string; dueDate?: string; priority?: string }>
  forestViews: Array<{
    project: { id: string; name: string; description?: string; categoryId?: string; dueDate?: string; priority?: string; createdAt: string; updatedAt: string }
    category?: unknown
    children: Array<{ task: { id: string; title: string; status: 'in_progress' | 'closed' } }>
    statistics: { activeCount: number; closedCount: number; totalCount: number; isSettled: boolean; summaryStr: string }
  }>
  selectTaskAndLoad: (taskId: string) => Promise<void>
  updateTaskMeta: (input: unknown) => Promise<void>
  updateProjectMeta: (input: unknown) => Promise<void>
  reopenTask: (taskId: string) => Promise<void>
}
type MockAgentState = {
  agents: Array<{
    id: string
    name: string
    role?: string
    description?: string
    wipLimit: number
    avatarColor: string
    createdAt: string
    updatedAt: string
  }>
}

const mocks = vi.hoisted(() => ({
  uiState: {
    detailPanelOpen: true,
    closeDetailPanel: vi.fn(),
    openDetailPanel: vi.fn(),
    activeProjectId: 'project-1',
    selectedTaskId: 'parent' as string | null,
    openModal: vi.fn(),
  },
  taskState: {
    selectedTaskDetail: null as TaskDetailView | null,
    projects: [{ id: 'project-1', name: 'Project One' }],
    forestViews: [
      {
        project: {
          id: 'project-1',
          name: 'Project One',
          description: 'Project root description',
          categoryId: 'feature',
          dueDate: '2026-06-30',
          priority: 'P1',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
        children: [
          {
            task: {
              id: 'top-level-task',
              title: 'Top-level task',
              status: 'in_progress',
            },
          },
        ],
        statistics: {
          activeCount: 1,
          closedCount: 0,
          totalCount: 1,
          isSettled: false,
          summaryStr: '1 active / 0/1 closed',
        },
      },
    ],
    selectTaskAndLoad: vi.fn(),
    updateTaskMeta: vi.fn(),
    updateProjectMeta: vi.fn(),
    reopenTask: vi.fn(),
  },
  agentState: {
    agents: [
      {
        id: 'default-gemini',
        name: 'Gemini Studio',
        role: 'Research',
        description: 'Custom Gemini profile.',
        wipLimit: 3,
        avatarColor: '#14b8a6',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'agent-review',
        name: 'Review Agent',
        role: 'Validation',
        description: 'Checks task quality.',
        wipLimit: 2,
        avatarColor: '#6757e8',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
  },
}))

vi.mock('../../store/ui-store', () => ({
  useUIStore: (selector: (state: MockUIState) => unknown) => selector(mocks.uiState),
}))

vi.mock('../../store/task-store', () => ({
  useTaskStore: (selector: (state: MockTaskState) => unknown) => selector(mocks.taskState as MockTaskState),
}))

vi.mock('../../store/agent-store', () => ({
  useAgentStore: (selector: (state: MockAgentState) => unknown) => selector(mocks.agentState),
}))

import { openChildTaskFromDetail, openProgressFollowUpFromDetail } from '../../components/task-detail-actions'
import { TaskDetailDrawer } from '../../components/TaskDetailDrawer'

const selectedTaskDetail: TaskDetailView = {
  task: {
    id: 'parent',
    projectId: 'project-1',
    parentId: null,
    title: 'Parent task',
    description: 'Parent task description',
    status: 'in_progress',
    priority: 'P1',
    ownerName: 'Atlas',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  path: [],
  children: [
    {
      id: 'child-1',
      projectId: 'project-1',
      parentId: 'parent',
      title: 'Child task',
      status: 'in_progress',
      priority: 'P2',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  progressEntries: [
    {
      id: 'progress-1',
      taskId: 'parent',
      roundIndex: 1,
      actorType: 'user',
      actorName: 'Human',
      content: 'Created the first implementation note',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  events: [],
  childrenProgress: { total: 1, closed: 0 },
  isLeaf: false,
  isActiveLeaf: false,
  permissions: {
    canAddProgress: true,
    canCreateChild: true,
    canClose: false,
    canReopen: false,
    canEdit: true,
  },
}

describe('TaskDetailDrawer interactions', () => {
  beforeEach(() => {
    mocks.uiState.detailPanelOpen = true
    mocks.uiState.activeProjectId = 'project-1'
    mocks.uiState.selectedTaskId = 'parent'
    mocks.uiState.closeDetailPanel.mockReset()
    mocks.uiState.openDetailPanel.mockReset()
    mocks.uiState.openModal.mockReset()
    mocks.taskState.selectedTaskDetail = selectedTaskDetail
    mocks.taskState.selectTaskAndLoad.mockReset()
    mocks.taskState.updateTaskMeta.mockReset()
    mocks.taskState.updateProjectMeta.mockReset()
    mocks.taskState.reopenTask.mockReset()
  })

  it('renders worktree root details when the project root is selected', () => {
    mocks.uiState.selectedTaskId = null
    mocks.taskState.selectedTaskDetail = null

    const markup = renderToStaticMarkup(<TaskDetailDrawer />)

    expect(markup).toContain('Worktree Details')
    expect(markup).toContain('Worktree Root')
    expect(markup).toContain('Project One')
    expect(markup).toContain('Project root description')
    expect(markup).toContain('aria-label="Edit worktree priority"')
    expect(markup).toContain('aria-label="Edit worktree category"')
    expect(markup).toContain('aria-label="Edit worktree due date"')
    expect(markup).toContain('Top-Level Tasks')
    expect(markup).toContain('Top-level task')
    expect(markup).not.toContain('Add Progress')
    expect(markup).not.toContain('Split Task')
    expect(markup).not.toContain('Close Task')
  })

  it('renders editable priority and task metadata without assignee controls or a path row', () => {
    const markup = renderToStaticMarkup(<TaskDetailDrawer />)

    expect(markup).not.toContain('>Path<')
    expect(markup).toContain('aria-label="Edit priority"')
    expect(markup).toContain('<option value="P0">P0</option>')
    expect(markup).toContain('<option value="P1" selected="">P1</option>')
    expect(markup).not.toContain('Assignee')
    expect(markup).not.toContain('aria-label="Edit assignee"')
    expect(markup).not.toContain('>Unassigned</option>')
    expect(markup).not.toContain('>Gemini Studio</option>')
    expect(markup).not.toContain('>Review Agent</option>')
    expect(markup).toContain('Category')
    expect(markup).toContain('aria-label="Edit category"')
    expect(markup).toContain('>No category</option>')
    expect(markup).toContain('>Bug</option>')
    expect(markup).toContain('>UI/UX</option>')
    expect(markup).toContain('Due date')
    expect(markup).toContain('aria-label="Edit due date"')
    expect(markup).not.toContain('>Codex</option>')
    expect(markup).not.toContain('>Claude Code</option>')
  })

  it('shows the selected task due date in the metadata editor', () => {
    mocks.taskState.selectedTaskDetail = {
      ...selectedTaskDetail,
      task: {
        ...selectedTaskDetail.task,
        dueDate: '2026-06-21',
      },
    }

    const markup = renderToStaticMarkup(<TaskDetailDrawer />)

    expect(markup).toContain('value="2026-06-21"')
  })

  it('shows the selected task category in the metadata editor', () => {
    mocks.taskState.selectedTaskDetail = {
      ...selectedTaskDetail,
      task: {
        ...selectedTaskDetail.task,
        categoryId: 'ui_ux',
      },
    }

    const markup = renderToStaticMarkup(<TaskDetailDrawer />)

    expect(markup).toContain('<option value="ui_ux" selected="">UI/UX</option>')
  })

  it('hides the current assignee even when the task has a persisted agent owner', () => {
    mocks.taskState.selectedTaskDetail = {
      ...selectedTaskDetail,
      task: {
        ...selectedTaskDetail.task,
        ownerType: 'agent',
        ownerId: 'default-gemini',
        ownerName: 'Gemini',
      },
    }

    const markup = renderToStaticMarkup(<TaskDetailDrawer />)

    expect(markup).not.toContain('Assignee')
    expect(markup).not.toContain('Gemini Studio')
    expect(markup).not.toContain('aria-label="Edit assignee"')
  })

  it('renders closed task workflow controls as locked while keeping metadata editable', () => {
    mocks.taskState.selectedTaskDetail = {
      ...selectedTaskDetail,
      task: {
        ...selectedTaskDetail.task,
        status: 'closed',
        closedAt: '2026-01-01T01:00:00.000Z',
      },
      permissions: {
        canAddProgress: false,
        canCreateChild: false,
        canClose: false,
        canReopen: true,
        canEdit: true,
      },
    }

    const markup = renderToStaticMarkup(<TaskDetailDrawer />)

    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Add Progress<\/button>/)
    expect(markup).toContain('Reopen Task')
    expect(markup).not.toContain('Split Task')
    expect(markup).toMatch(/aria-label="Edit priority"(?![^>]*disabled)/)
    expect(markup).not.toContain('aria-label="Edit assignee"')
    expect(markup).toMatch(/aria-label="Edit category"(?![^>]*disabled)/)
    expect(markup).toMatch(/aria-label="Edit due date"(?![^>]*disabled)/)
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Close Task<\/button>/)
  })

  it('renders progress log rows as append-only action buttons', () => {
    const markup = renderToStaticMarkup(<TaskDetailDrawer initialTab="log" />)

    expect(markup).toContain('data-progress-entry-id="progress-1"')
    expect(markup).toContain('aria-label="Add follow-up progress for Round 1"')
    expect(markup).toContain('<button')
    expect(markup).toContain('Created the first implementation note')
  })

  it('renders child rows as task navigation buttons', () => {
    const markup = renderToStaticMarkup(<TaskDetailDrawer initialTab="subtasks" />)

    expect(markup).toContain('data-task-id="child-1"')
    expect(markup).toContain('aria-label="Open child task Child task"')
    expect(markup).toContain('<button')
    expect(markup).toContain('Child task')
  })

  it('loads the clicked child task through the existing selection path', async () => {
    const selectTaskAndLoad = vi.fn().mockResolvedValue(undefined)

    await openChildTaskFromDetail(selectTaskAndLoad, 'child-1')

    expect(selectTaskAndLoad).toHaveBeenCalledWith('child-1')
  })

  it('opens append-only progress follow-up without mutating the progress entry', () => {
    const openModal = vi.fn()

    openProgressFollowUpFromDetail(openModal)

    expect(openModal).toHaveBeenCalledWith('add_progress')
  })
})
