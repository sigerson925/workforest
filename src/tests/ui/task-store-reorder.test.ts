import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_TASK_LABEL_TYPES,
  getTaskCategoryMeta,
  resolveTaskCategoryCatalog,
  type ActiveLeafDockCard,
  type TaskPriority,
} from '../../domain/models'
import { useTaskStore } from '../../store/task-store'
import { useUIStore } from '../../store/ui-store'

const mocks = vi.hoisted(() => ({
  batchUpdateTaskPriorities: vi.fn(),
  calculateTaskPriorities: vi.fn((orderedTaskIds: string[]) => {
    const priorities: TaskPriority[] = ['P0', 'P1', 'P2', 'P3']
    return new Map(
      orderedTaskIds.map((taskId, index) => [taskId, priorities[index] ?? 'P3']),
    )
  }),
  deriveChildTasks: vi.fn(),
  getActiveLeafDockCards: vi.fn(),
  getClosedTaskArchive: vi.fn(),
  getProjectForestView: vi.fn(),
  buildEdgeProgressIslandView: vi.fn(() => ({ closedCount: 0, totalCount: 0, completionPercent: 0, topTask: null })),
  getRecentEventsAcrossProjects: vi.fn(),
  getWorktreeListItems: vi.fn(),
  getTaskDetailView: vi.fn(),
  createWorktree: vi.fn(),
  updateTask: vi.fn(),
  updateProject: vi.fn(),
  hideWorktree: vi.fn(),
  unhideWorktree: vi.fn(),
  deleteWorktree: vi.fn(),
  listTaskLabelTypes: vi.fn(),
  saveTaskLabelTypes: vi.fn(),
  resetTaskLabelTypes: vi.fn(),
}))

vi.mock('../../domain/services', () => ({
  addProgress: vi.fn(),
  batchUpdateTaskPriorities: mocks.batchUpdateTaskPriorities,
  calculateTaskPriorities: mocks.calculateTaskPriorities,
  closeTask: vi.fn(),
  createWorktree: mocks.createWorktree,
  createTask: vi.fn(),
  deriveChildTasks: mocks.deriveChildTasks,
  getProjectTasks: vi.fn(),
  getTaskDetailView: mocks.getTaskDetailView,
  updateTask: mocks.updateTask,
  updateProject: mocks.updateProject,
  hideWorktree: mocks.hideWorktree,
  unhideWorktree: mocks.unhideWorktree,
  deleteWorktree: mocks.deleteWorktree,
  listTaskLabelTypes: mocks.listTaskLabelTypes,
  saveTaskLabelTypes: mocks.saveTaskLabelTypes,
  resetTaskLabelTypes: mocks.resetTaskLabelTypes,
}))

vi.mock('../../domain/services/ui-view-service', () => ({
  getActiveLeafDockCards: mocks.getActiveLeafDockCards,
  buildEdgeProgressIslandView: mocks.buildEdgeProgressIslandView,
  getClosedTaskArchive: mocks.getClosedTaskArchive,
  getProjectForestView: mocks.getProjectForestView,
  getRecentEventsAcrossProjects: mocks.getRecentEventsAcrossProjects,
  getWorktreeListItems: mocks.getWorktreeListItems,
}))

function makeCard(taskId: string, priority: TaskPriority): ActiveLeafDockCard {
  return {
    taskId,
    projectId: `${taskId}-project`,
    projectName: `${taskId} project`,
    taskTitle: `${taskId} task`,
    category: undefined,
    priority,
    latestProgressSummary: null,
    progressEntryCount: 0,
    dueDate: undefined,
    dueDateLabel: 'Infinite',
    dueDateTone: 'infinite',
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedAtLabel: 'Jan 1',
    updatedAtRelative: 'now',
    searchableText: `${taskId} task ${taskId} project`,
  }
}

describe('task store active leaf reordering', () => {
  beforeEach(() => {
    mocks.batchUpdateTaskPriorities.mockReset()
    mocks.calculateTaskPriorities.mockClear()
    mocks.deriveChildTasks.mockReset()
    mocks.getActiveLeafDockCards.mockReset()
    mocks.buildEdgeProgressIslandView.mockReset()
    mocks.buildEdgeProgressIslandView.mockReturnValue({ closedCount: 0, totalCount: 0, completionPercent: 0, topTask: null })
    mocks.getClosedTaskArchive.mockReset()
    mocks.getProjectForestView.mockReset()
    mocks.getRecentEventsAcrossProjects.mockReset()
    mocks.getWorktreeListItems.mockReset()
    mocks.getTaskDetailView.mockReset()
    mocks.createWorktree.mockReset()
    mocks.updateTask.mockReset()
    mocks.updateProject.mockReset()
    mocks.hideWorktree.mockReset()
    mocks.unhideWorktree.mockReset()
    mocks.deleteWorktree.mockReset()
    mocks.listTaskLabelTypes.mockReset()
    mocks.saveTaskLabelTypes.mockReset()
    mocks.resetTaskLabelTypes.mockReset()
    mocks.getProjectForestView.mockResolvedValue([])
    mocks.getActiveLeafDockCards.mockResolvedValue([])
    mocks.getClosedTaskArchive.mockResolvedValue({ closedCount: 0, roots: [] })
    mocks.getRecentEventsAcrossProjects.mockResolvedValue([])
    mocks.getWorktreeListItems.mockResolvedValue([])
    mocks.getTaskDetailView.mockResolvedValue(null)
    useTaskStore.setState({
      activeLeafDockCards: [
        makeCard('a', 'P2'),
        makeCard('b', 'P1'),
        makeCard('c', 'P0'),
      ],
      isLoading: false,
    })
    useUIStore.setState({ toastMessage: null })
  })

  it('creates a worktree, refreshes the forest, and selects the project root', async () => {
    mocks.createWorktree.mockResolvedValueOnce({
      project: {
        id: 'project-new',
        name: 'New Worktree',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    })

    await useTaskStore.getState().createWorktree({
      name: 'New Worktree',
      priority: 'P1',
    })

    expect(mocks.createWorktree).toHaveBeenCalledWith({
      name: 'New Worktree',
      priority: 'P1',
    })
    expect(mocks.getProjectForestView).toHaveBeenCalled()
    expect(useUIStore.getState().activeProjectId).toBe('project-new')
    expect(useUIStore.getState().selectedTaskId).toBeNull()
    expect(useUIStore.getState().expandedProjectIds.has('project-new')).toBe(true)
    expect(useUIStore.getState().toastMessage).toBe('Worktree created.')
  })

  it('optimistically reorders dock cards and recalculates displayed priorities', async () => {
    await useTaskStore.getState().reorderActiveTasks(['c', 'a', 'b'])

    expect(useTaskStore.getState().activeLeafDockCards.map((card) => [card.taskId, card.priority])).toEqual([
      ['c', 'P0'],
      ['a', 'P1'],
      ['b', 'P2'],
    ])
    expect(mocks.batchUpdateTaskPriorities).toHaveBeenCalledWith([
      { taskId: 'c', priority: 'P0' },
      { taskId: 'a', priority: 'P1' },
      { taskId: 'b', priority: 'P2' },
    ])
  })

  it('updates the catalog and rebuilds every derived category view after save', async () => {
    const catalog = resolveTaskCategoryCatalog(
      DEFAULT_TASK_LABEL_TYPES.map((labelType) =>
        labelType.id === 'bug'
          ? { ...labelType, label: 'Defect', color: '#123456' }
          : labelType,
      ),
    )
    mocks.saveTaskLabelTypes.mockResolvedValue(catalog)
    const ownerTask = {
      id: 'bug-card',
      projectId: 'bug-card-project',
      parentId: null,
      title: 'Atlas review',
      status: 'in_progress' as const,
      ownerType: 'agent' as const,
      ownerId: 'missing-atlas-agent',
      ownerName: 'Atlas',
      priority: 'P0' as const,
      categoryId: 'bug' as const,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    useTaskStore.setState({
      tasks: [ownerTask],
      activeLeafDockCards: [
        {
          ...makeCard('bug-card', 'P0'),
          taskTitle: ownerTask.title,
          searchableText: 'review bug-card project bug infinite',
          category: getTaskCategoryMeta('bug'),
        },
      ],
    })

    await useTaskStore.getState().saveTaskLabelTypes(
      catalog.map(({ id, label, color }) => ({ id, label, color })),
    )

    expect(useTaskStore.getState().taskCategoryCatalog[0]).toMatchObject({
      id: 'bug',
      label: 'Defect',
      color: '#123456',
    })
    expect(useTaskStore.getState().activeLeafDockCards[0].category).toMatchObject({
      id: 'bug',
      label: 'Defect',
      color: '#123456',
    })
    expect(useTaskStore.getState().activeLeafDockCards[0].searchableText).toContain('defect')
    expect(useTaskStore.getState().activeLeafDockCards[0].searchableText).not.toContain('atlas')
    expect(mocks.getProjectForestView).not.toHaveBeenCalled()
    expect(mocks.getActiveLeafDockCards).not.toHaveBeenCalled()
    expect(mocks.getClosedTaskArchive).not.toHaveBeenCalled()
    expect(useUIStore.getState().toastMessage).toBe('Task labels updated.')
  })

  it('marks the catalog ready only after persisted label preferences load', async () => {
    const catalog = resolveTaskCategoryCatalog(
      DEFAULT_TASK_LABEL_TYPES.map((labelType) =>
        labelType.id === 'bug' ? { ...labelType, label: 'Persisted Defect' } : labelType,
      ),
    )
    mocks.listTaskLabelTypes.mockResolvedValue(catalog)
    useTaskStore.setState({ taskCategoryCatalogLoaded: false })

    await useTaskStore.getState().loadTaskCategoryCatalog()

    expect(useTaskStore.getState().taskCategoryCatalogLoaded).toBe(true)
    expect(useTaskStore.getState().taskCategoryCatalog[0].label).toBe('Persisted Defect')
  })

  it('rolls back optimistic order when persistence fails', async () => {
    mocks.batchUpdateTaskPriorities.mockRejectedValueOnce(new Error('write failed'))

    await expect(useTaskStore.getState().reorderActiveTasks(['b', 'a', 'c'])).rejects.toThrow(
      'write failed',
    )

    expect(useTaskStore.getState().activeLeafDockCards.map((card) => card.taskId)).toEqual([
      'a',
      'b',
      'c',
    ])
    expect(useUIStore.getState().toastMessage).toBeTruthy()
  })

  it('places split children first and persists recalculated active leaf priorities', async () => {
    useTaskStore.setState({
      activeLeafDockCards: [
        makeCard('parent', 'P1'),
        makeCard('a', 'P2'),
        makeCard('b', 'P3'),
      ],
    })
    mocks.deriveChildTasks.mockResolvedValueOnce({
      parentTask: {
        id: 'parent',
        projectId: 'project-1',
        parentId: null,
        title: 'Parent',
        status: 'in_progress',
        priority: 'P1',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      childTasks: [
        {
          id: 'child-1',
          projectId: 'project-1',
          parentId: 'parent',
          title: 'Child 1',
          status: 'in_progress',
          priority: 'P2',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'child-2',
          projectId: 'project-1',
          parentId: 'parent',
          title: 'Child 2',
          status: 'in_progress',
          priority: 'P2',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    })

    await useTaskStore.getState().splitTask({
      parentId: 'parent',
      children: [{ title: 'Child 1' }, { title: 'Child 2' }],
      actor: { type: 'user' },
    })

    expect(mocks.batchUpdateTaskPriorities).toHaveBeenCalledWith([
      { taskId: 'child-1', priority: 'P0' },
      { taskId: 'child-2', priority: 'P1' },
      { taskId: 'a', priority: 'P2' },
      { taskId: 'b', priority: 'P3' },
    ])
  })

  it('updates task priority and assignee through the service layer', async () => {
    mocks.updateTask.mockResolvedValueOnce({
      id: 'task-1',
      projectId: 'project-1',
      parentId: null,
      title: 'Task 1',
      status: 'in_progress',
      priority: 'P0',
      ownerType: 'agent',
      ownerId: 'builtin-codex',
      ownerName: 'Codex',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })

    await useTaskStore.getState().updateTaskMeta({
      taskId: 'task-1',
      priority: 'P0',
      ownerType: 'agent',
      ownerId: 'builtin-codex',
      ownerName: 'Codex',
      categoryId: 'feature',
    })

    expect(mocks.updateTask).toHaveBeenCalledWith({
      taskId: 'task-1',
      priority: 'P0',
      ownerType: 'agent',
      ownerId: 'builtin-codex',
      ownerName: 'Codex',
      categoryId: 'feature',
      actor: { type: 'user' },
    })
    expect(mocks.getProjectForestView).toHaveBeenCalled()
    expect(mocks.getTaskDetailView).toHaveBeenCalledWith('task-1')
  })
  it('hides the current worktree and falls back to the next visible worktree', async () => {
    mocks.hideWorktree.mockResolvedValueOnce({
      id: 'project-current',
      name: 'Current Worktree',
      hiddenAt: '2026-06-20T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-06-20T00:00:00.000Z',
    })
    mocks.getProjectForestView.mockResolvedValueOnce([
      {
        project: {
          id: 'project-next',
          name: 'Next Worktree',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-06-19T00:00:00.000Z',
        },
        children: [],
        statistics: { activeCount: 0, closedCount: 0, totalCount: 0, isSettled: false, summaryStr: '0 active' },
      },
    ])
    mocks.getWorktreeListItems.mockResolvedValueOnce([
      {
        projectId: 'project-current',
        name: 'Current Worktree',
        isHidden: true,
        isCurrent: true,
        recentActivityAt: '2026-06-20T00:00:00.000Z',
      },
      {
        projectId: 'project-next',
        name: 'Next Worktree',
        isHidden: false,
        isCurrent: false,
        recentActivityAt: '2026-06-19T00:00:00.000Z',
      },
    ])
    useUIStore.setState({
      activeProjectId: 'project-current',
      selectedTaskId: 'task-current',
      detailPanelOpen: true,
      detailDrawerOpen: true,
    })

    await useTaskStore.getState().hideWorktree('project-current')

    expect(mocks.hideWorktree).toHaveBeenCalledWith('project-current')
    expect(useUIStore.getState().activeProjectId).toBe('project-next')
    expect(useUIStore.getState().selectedTaskId).toBeNull()
    expect(useUIStore.getState().detailPanelOpen).toBe(false)
    expect(useUIStore.getState().toastMessage).toBe('Worktree hidden.')
  })

  it('deletes the only visible worktree and leaves the shell with no active worktree', async () => {
    mocks.deleteWorktree.mockResolvedValueOnce({
      id: 'project-current',
      name: 'Current Worktree',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-06-20T00:00:00.000Z',
    })
    mocks.getProjectForestView.mockResolvedValueOnce([])
    mocks.getWorktreeListItems.mockResolvedValueOnce([])
    useUIStore.setState({
      activeProjectId: 'project-current',
      selectedTaskId: 'task-current',
      detailPanelOpen: true,
      detailDrawerOpen: true,
    })

    await useTaskStore.getState().deleteWorktree('project-current')

    expect(mocks.deleteWorktree).toHaveBeenCalledWith('project-current')
    expect(useUIStore.getState().activeProjectId).toBeNull()
    expect(useUIStore.getState().selectedTaskId).toBeNull()
    expect(useUIStore.getState().detailPanelOpen).toBe(false)
    expect(useUIStore.getState().toastMessage).toBe('Worktree deleted.')
  })
})
