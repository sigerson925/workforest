import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TaskDetailView } from '../../domain/models'

type MockActiveModal = null | 'new_task' | 'new_worktree' | 'add_progress' | 'split_task' | 'close_task'
type MockUIState = {
  activeModal: MockActiveModal
  activeProjectId: string | null
  closeModal: () => void
}
type MockTaskState = {
  selectedTaskDetail: TaskDetailView
  tasks: Array<{ id: string; projectId: string; parentId: string | null; title: string; createdAt: string; dueDate?: string }>
  projects: Array<{ id: string; name: string; dueDate?: string }>
  createRootTask: () => Promise<unknown>
  createWorktree: () => Promise<unknown>
  splitTask: () => Promise<unknown>
  addProgress: () => Promise<unknown>
}

const mocks = vi.hoisted(() => ({
  uiState: {
    activeModal: null as MockActiveModal,
    activeProjectId: 'project-1',
    closeModal: vi.fn(),
  },
  taskState: {
    selectedTaskDetail: null as TaskDetailView | null,
    tasks: [] as Array<{ id: string; projectId: string; parentId: string | null; title: string; createdAt: string; dueDate?: string }>,
    projects: [{ id: 'project-1', name: 'Project One' }] as Array<{ id: string; name: string; dueDate?: string }>,
    createRootTask: vi.fn(),
    createWorktree: vi.fn(),
    splitTask: vi.fn(),
    addProgress: vi.fn(),
  },
}))

vi.mock('../../store/ui-store', () => ({
  useUIStore: (selector: (state: MockUIState) => unknown) => selector(mocks.uiState),
}))

vi.mock('../../store/task-store', () => ({
  useTaskStore: (selector: (state: MockTaskState) => unknown) => selector(mocks.taskState as MockTaskState),
}))

import { AddProgressModal } from '../../components/modals/AddProgressModal'
import { NewTaskModal } from '../../components/modals/NewTaskModal'
import { NewWorktreeModal } from '../../components/modals/NewWorktreeModal'
import { SplitTaskDrawer } from '../../components/modals/SplitTaskDrawer'

const selectedTaskDetail: TaskDetailView = {
  task: {
    id: 'task-1',
    projectId: 'project-1',
    parentId: null,
    title: 'Selected task',
    status: 'in_progress',
    priority: 'P1',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  path: [],
  children: [],
  progressEntries: [],
  events: [],
  childrenProgress: { total: 0, closed: 0 },
  isLeaf: true,
  isActiveLeaf: true,
  permissions: {
    canAddProgress: true,
    canCreateChild: true,
    canClose: true,
    canReopen: false,
    canEdit: true,
  },
}

describe('task modal controls', () => {
  beforeEach(() => {
    mocks.uiState.activeModal = null
    mocks.uiState.activeProjectId = 'project-1'
    mocks.uiState.closeModal.mockReset()
    mocks.taskState.selectedTaskDetail = selectedTaskDetail
    mocks.taskState.tasks = []
    mocks.taskState.projects = [{ id: 'project-1', name: 'Project One' }]
    mocks.taskState.createRootTask.mockReset()
    mocks.taskState.createWorktree.mockReset()
    mocks.taskState.splitTask.mockReset()
    mocks.taskState.addProgress.mockReset()
  })

  it('uses the worktree root as the default parent for new tasks', () => {
    mocks.uiState.activeModal = 'new_task'
    mocks.taskState.tasks = [
      {
        id: 'root-task',
        projectId: 'project-1',
        parentId: null,
        title: 'Build WorkForest MVP',
        createdAt: '2026-01-01T00:00:00.000Z',
        dueDate: '2026-06-21',
      },
      {
        id: 'child-task',
        projectId: 'project-1',
        parentId: 'root-task',
        title: 'UI Shell',
        createdAt: '2026-01-02T00:00:00.000Z',
      },
    ]

    const markup = renderToStaticMarkup(<NewTaskModal />)

    expect(markup).toMatch(/<option value=""(?: selected="")?>Worktree root<\/option>/)
    expect(markup).toContain('Build WorkForest MVP')
  })

  it('renders category selection in the new task modal', () => {
    mocks.uiState.activeModal = 'new_task'

    const markup = renderToStaticMarkup(<NewTaskModal />)

    expect(markup).toContain('Category')
    expect(markup).toContain('No category')
    expect(markup).toContain('Bug')
    expect(markup).toContain('UI/UX')
  })

  it('renders due date selection in the new task modal and defaults from the selected parent', () => {
    mocks.uiState.activeModal = 'new_task'
    mocks.taskState.projects = [{ id: 'project-1', name: 'Project One', dueDate: '2026-06-21' }]

    const markup = renderToStaticMarkup(<NewTaskModal />)

    expect(markup).toContain('Due date')
    expect(markup).toContain('aria-label="Select task due date"')
    expect(markup).toContain('value="2026-06-21"')
  })

  it('renders the new worktree modal with project-root metadata controls', () => {
    mocks.uiState.activeModal = 'new_worktree'

    const markup = renderToStaticMarkup(<NewWorktreeModal />)

    expect(markup).toContain('New Worktree')
    expect(markup).toContain('Worktree name')
    expect(markup).not.toContain('Root task title')
    expect(markup).toContain('Description')
    expect(markup).toContain('Category')
    expect(markup).toContain('aria-label="Select worktree category"')
    expect(markup).toContain('Priority')
    expect(markup).toContain('Due date')
    expect(markup).toContain('aria-label="Select worktree due date"')
    expect(markup).toContain('Create Worktree')
  })

  it('renders split task child rows with category selectors but without a priority selector', () => {
    mocks.uiState.activeModal = 'split_task'
    mocks.taskState.selectedTaskDetail = {
      ...selectedTaskDetail,
      task: {
        ...selectedTaskDetail.task,
        dueDate: '2026-06-21',
      },
    }

    const markup = renderToStaticMarkup(<SplitTaskDrawer />)

    expect(markup).toContain('Child tasks')
    expect(markup).toContain('Description')
    expect(markup).toContain('Category')
    expect(markup).toContain('Due date')
    expect(markup).toContain('aria-label="Due date for child task 1"')
    expect(markup).toContain('value="2026-06-21"')
    expect(markup).toContain('No category')
    expect(markup).toContain('Bug')
    expect(markup).not.toContain('Priority')
  })

  it('submits split task children without forcing blank due dates to null', () => {
    const source = readFileSync('src/components/modals/SplitTaskDrawer.tsx', 'utf8')

    expect(source).toContain("dueDate: child.dueDate || undefined")
    expect(source).not.toContain("dueDate: child.dueDate || null")
  })

  it('renders description input scoped to each split child task', () => {
    mocks.uiState.activeModal = 'split_task'

    const markup = renderToStaticMarkup(<SplitTaskDrawer />)

    expect(markup).toContain('aria-label="Description for child task 1"')
  })

  it('renders add progress form without an evidence input', () => {
    mocks.uiState.activeModal = 'add_progress'

    const markup = renderToStaticMarkup(<AddProgressModal />)

    expect(markup).toContain('Actor')
    expect(markup).toContain('Notes')
    expect(markup).not.toContain('Evidence')
    expect(markup).not.toContain('Comma-separated evidence')
  })

  it('disables add progress submission when the selected task cannot add progress', () => {
    mocks.uiState.activeModal = 'add_progress'
    mocks.taskState.selectedTaskDetail = {
      ...selectedTaskDetail,
      permissions: {
        ...selectedTaskDetail.permissions,
        canAddProgress: false,
        canReopen: true,
      },
    }

    const markup = renderToStaticMarkup(<AddProgressModal />)

    expect(markup).toMatch(/<button[^>]*type="submit"[^>]*disabled=""[^>]*>Add Update<\/button>/)
  })

  it('disables split task submission when the selected task cannot create children', () => {
    mocks.uiState.activeModal = 'split_task'
    mocks.taskState.selectedTaskDetail = {
      ...selectedTaskDetail,
      permissions: {
        ...selectedTaskDetail.permissions,
        canCreateChild: false,
        canReopen: true,
      },
    }

    const markup = renderToStaticMarkup(<SplitTaskDrawer />)

    expect(markup).toMatch(/<button[^>]*type="submit"[^>]*disabled=""[^>]*>Create Child Tasks<\/button>/)
  })
})
