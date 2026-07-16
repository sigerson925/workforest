import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_TASK_LABEL_TYPES, resolveTaskCategoryCatalog, type Task } from '../../domain/models'
import {
  buildEdgeProgressIslandView,
  formatEventDisplayText,
  formatProgressSummary,
  getActiveLeafDockCards,
  getClosedTaskArchive,
  getProjectForestView,
} from '../../domain/services/ui-view-service'

const mocks = vi.hoisted(() => ({
  getTasks: vi.fn(),
  getProjects: vi.fn(),
  getAgents: vi.fn(),
  getRecentEvents: vi.fn(),
  getLatestProgressByTaskIds: vi.fn(),
  getProgressCountsByTaskIds: vi.fn(),
}))

vi.mock('../../persistence/repositories/task-repository', () => ({
  TaskRepository: vi.fn(function TaskRepository() {
    return {
      getAll: mocks.getTasks,
    }
  }),
}))

vi.mock('../../persistence/repositories/project-repository', () => ({
  ProjectRepository: vi.fn(function ProjectRepository() {
    return {
      getAll: mocks.getProjects,
    }
  }),
}))

vi.mock('../../persistence/repositories/agent-repository', () => ({
  AgentRepository: vi.fn(function AgentRepository() {
    return {
      getAll: mocks.getAgents,
    }
  }),
}))

vi.mock('../../persistence/repositories/progress-repository', () => ({
  ProgressRepository: vi.fn(function ProgressRepository() {
    return {
      getLatestByTaskIds: mocks.getLatestProgressByTaskIds,
      getCountsByTaskIds: mocks.getProgressCountsByTaskIds,
    }
  }),
}))

vi.mock('../../persistence/repositories/event-repository', () => ({
  EventRepository: vi.fn(function EventRepository() {
    return {
      getRecentAcrossProjects: mocks.getRecentEvents,
    }
  }),
}))

function makeTask(id: string, priority: Task['priority'], parentId: string | null = null, overrides: Partial<Task> = {}): Task {
  return {
    id,
    projectId: 'project-1',
    parentId,
    title: `${id} task`,
    status: 'in_progress',
    priority,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('active leaf dock cards', () => {
  beforeEach(() => {
    mocks.getTasks.mockReset()
    mocks.getProjects.mockReset()
    mocks.getAgents.mockReset()
    mocks.getRecentEvents.mockReset()
    mocks.getLatestProgressByTaskIds.mockReset()
    mocks.getProgressCountsByTaskIds.mockReset()
    mocks.getProjects.mockResolvedValue([
      {
        id: 'project-1',
        name: 'Project One',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ])
    mocks.getAgents.mockResolvedValue([])
    mocks.getRecentEvents.mockResolvedValue([])
    mocks.getLatestProgressByTaskIds.mockResolvedValue(new Map())
    mocks.getProgressCountsByTaskIds.mockResolvedValue(new Map())
  })

  it('orders active leaf dock cards by recalculated priority', async () => {
    mocks.getTasks.mockResolvedValue([
      makeTask('existing', 'P2'),
      makeTask('child-2', 'P1'),
      makeTask('child-1', 'P0'),
      makeTask('later', 'P3'),
    ])

    const cards = await getActiveLeafDockCards()

    expect(cards.map((card) => [card.taskId, card.priority])).toEqual([
      ['child-1', 'P0'],
      ['child-2', 'P1'],
      ['existing', 'P2'],
      ['later', 'P3'],
    ])
  })

  it('renders project top-level tasks directly under the worktree root', async () => {
    mocks.getTasks.mockResolvedValue([
      makeTask('legacy-root', 'P2', null, { isProjectRoot: true }),
      makeTask('existing-child', 'P1'),
      makeTask('new-rootless-task', 'P0'),
    ])

    const [forestView] = await getProjectForestView()

    expect(forestView.children.map((child) => child.task.id)).toEqual([
      'existing-child',
      'new-rootless-task',
    ])
    expect(forestView.children.map((child) => child.task.id)).not.toContain('legacy-root')
  })

  it('uses progress entry counts as activity metadata without inventing completion percentages', async () => {
    mocks.getTasks.mockResolvedValue([
      makeTask('root', 'P2'),
      makeTask('leaf-with-progress', 'P0', 'root', {
        categoryId: 'bug',
        dueDate: '2026-06-21',
      }),
    ])
    mocks.getProgressCountsByTaskIds.mockResolvedValue(new Map([['leaf-with-progress', 2]]))

    const [forestView] = await getProjectForestView()
    const [card] = await getActiveLeafDockCards()

    const leafNode = forestView.children
      .flatMap((child) => [child, ...child.children])
      .find((child) => child.task.id === 'leaf-with-progress')
    expect(leafNode?.progressEntryCount).toBe(2)
    expect(leafNode).not.toHaveProperty('completionPercent')
    expect(leafNode?.category).toMatchObject({
      id: 'bug',
      label: 'Bug',
      color: '#ff3b30',
    })
    expect(card.progressEntryCount).toBe(2)
    expect(card).not.toHaveProperty('completionPercent')
    expect(card).not.toHaveProperty('taskCode')
    expect(card.dueDate).toBe('2026-06-21')
    expect(card.dueDateLabel).toBeTruthy()
    expect(card.category).toMatchObject({
      id: 'bug',
      label: 'Bug',
      className: 'task-category--bug',
    })
    expect(card.searchableText).toContain('bug')
    expect(card.searchableText).toContain(card.dueDateLabel.toLowerCase())
    expect(card.searchableText).not.toContain('agt-')
    expect(card.searchableText).not.toContain('unassigned')
  })

  it('uses a customized catalog throughout forest, queue, archive, and searchable metadata', async () => {
    mocks.getTasks.mockResolvedValue([
      makeTask('active-bug', 'P0', null, { categoryId: 'bug' }),
      makeTask('closed-bug', 'P2', null, {
        categoryId: 'bug',
        status: 'closed',
        closedAt: '2026-06-15T00:00:00.000Z',
      }),
    ])
    const catalog = resolveTaskCategoryCatalog(
      DEFAULT_TASK_LABEL_TYPES.map((labelType) =>
        labelType.id === 'bug'
          ? { ...labelType, label: 'Defect', color: '#123456' }
          : labelType,
      ),
    )

    const [forestViews, cards, archive] = await Promise.all([
      getProjectForestView(catalog),
      getActiveLeafDockCards(catalog),
      getClosedTaskArchive(catalog),
    ])

    expect(forestViews[0].children[0].task.categoryId).toBe('bug')
    expect(forestViews[0].children[0].category).toMatchObject({
      id: 'bug',
      label: 'Defect',
      color: '#123456',
    })
    expect(cards[0].category).toMatchObject({ id: 'bug', label: 'Defect', color: '#123456' })
    expect(cards[0].searchableText).toContain('defect')
    expect(archive.roots[0].category).toMatchObject({ id: 'bug', label: 'Defect', color: '#123456' })
    expect(archive.roots[0].searchableText).toContain('defect')
  })

  it('derives a closed-only archive tree without open parent context rows', async () => {
    mocks.getTasks.mockResolvedValue([
      makeTask('open-root', 'P2'),
      makeTask('closed-child-of-open-root', 'P2', 'open-root', {
        status: 'closed',
        categoryId: 'bug',
        closedAt: '2026-06-15T00:00:00.000Z',
        dueDate: '2026-06-14',
      }),
      makeTask('closed-parent', 'P2', null, {
        status: 'closed',
        closedAt: '2026-06-15T00:00:00.000Z',
      }),
      makeTask('closed-grandchild', 'P2', 'closed-parent', {
        status: 'closed',
        categoryId: 'feature',
        closedAt: '2026-06-15T00:00:00.000Z',
      }),
      makeTask('open-child-of-closed-parent', 'P2', 'closed-parent'),
    ])
    mocks.getProgressCountsByTaskIds.mockResolvedValue(new Map([['closed-child-of-open-root', 1]]))

    const archive = await getClosedTaskArchive()

    expect(archive.closedCount).toBe(3)
    expect(archive.roots.map((node) => node.taskId)).toEqual(['closed-child-of-open-root', 'closed-parent'])
    expect(archive.roots[0]).toMatchObject({
      taskId: 'closed-child-of-open-root',
      depth: 0,
      dueDate: '2026-06-14',
      progressEntryCount: 1,
      children: [],
      category: {
        id: 'bug',
        label: 'Bug',
        className: 'task-category--bug',
        color: '#ff3b30',
      },
    })
    expect(archive.roots[0]).not.toHaveProperty('taskCode')
    expect(archive.roots[0].searchableText).not.toContain('agt-')
    expect(archive.roots[1].children.map((node) => node.taskId)).toEqual(['closed-grandchild'])
    expect(archive.roots[1].children[0]).not.toHaveProperty('taskCode')
    expect(archive.roots[1].children[0].category).toMatchObject({
      id: 'feature',
      label: 'Feature',
      className: 'task-category--feature',
      color: '#007aff',
    })
  })

  it('does not expose owner identity in active leaf or forest view models', async () => {
    mocks.getAgents.mockResolvedValue([
      {
        id: 'default-gemini',
        name: 'Gemini Studio',
        role: 'Research',
        description: 'Custom Gemini agent.',
        wipLimit: 3,
        avatarColor: '#14b8a6',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ])
    mocks.getTasks.mockResolvedValue([
      makeTask('legacy-gemini-task', 'P0', null, {
        ownerType: 'agent',
        ownerId: 'builtin-gemini',
        ownerName: 'Gemini',
      }),
    ])

    const [card] = await getActiveLeafDockCards()
    const [forestView] = await getProjectForestView()

    expect(card).not.toHaveProperty('agentName')
    expect(card).not.toHaveProperty('agentInitial')
    expect(card).not.toHaveProperty('agentColor')
    expect(card.searchableText).not.toContain('gemini')
    expect(card.searchableText).not.toContain('gemini studio')
    expect(forestView.children[0]).not.toHaveProperty('agentName')
    expect(forestView.children[0]).not.toHaveProperty('agentColor')
  })

  it('preserves unresolved owner names as deterministic fallback identities', async () => {
    mocks.getTasks.mockResolvedValue([
      makeTask('unknown-agent-task', 'P0', null, {
        ownerType: 'agent',
        ownerId: 'missing-agent',
        ownerName: 'Atlas',
      }),
    ])

    const [card] = await getActiveLeafDockCards()

    expect(card).not.toHaveProperty('agentName')
    expect(card).not.toHaveProperty('agentInitial')
    expect(card).not.toHaveProperty('agentColor')
    expect(card.searchableText).not.toContain('atlas')
  })

  it('uses a consistent unassigned identity when a task has no owner', async () => {
    mocks.getTasks.mockResolvedValue([makeTask('unassigned-task', 'P0')])

    const [card] = await getActiveLeafDockCards()

    expect(card).not.toHaveProperty('agentName')
    expect(card).not.toHaveProperty('agentInitial')
    expect(card).not.toHaveProperty('agentColor')
    expect(card.searchableText).not.toContain('unassigned')
  })
  it('filters hidden worktrees from queue, archive, forest, and recent events', async () => {
    mocks.getProjects.mockResolvedValue([
      {
        id: 'project-1',
        name: 'Visible Project',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'project-hidden',
        name: 'Hidden Project',
        hiddenAt: '2026-06-20T00:00:00.000Z',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ])
    mocks.getTasks.mockResolvedValue([
      makeTask('visible-leaf', 'P0', null, { projectId: 'project-1' }),
      makeTask('hidden-leaf', 'P0', null, { projectId: 'project-hidden' }),
      makeTask('visible-closed', 'P2', null, {
        projectId: 'project-1',
        status: 'closed',
        closedAt: '2026-06-20T00:00:00.000Z',
      }),
      makeTask('hidden-closed', 'P2', null, {
        projectId: 'project-hidden',
        status: 'closed',
        closedAt: '2026-06-20T00:00:00.000Z',
      }),
    ])
    mocks.getRecentEvents.mockResolvedValue([
      {
        id: 'event-hidden',
        projectId: 'project-hidden',
        taskId: 'hidden-leaf',
        type: 'TASK_CREATED',
        createdAt: '2026-06-20T00:00:00.000Z',
      },
      {
        id: 'event-visible',
        projectId: 'project-1',
        taskId: 'visible-leaf',
        type: 'TASK_CREATED',
        createdAt: '2026-06-19T00:00:00.000Z',
      },
    ])

    const [cards, archive, forestViews, recentEvents] = await Promise.all([
      getActiveLeafDockCards(),
      getClosedTaskArchive(),
      getProjectForestView(),
      import('../../domain/services/ui-view-service').then(({ getRecentEventsAcrossProjects }) =>
        getRecentEventsAcrossProjects(),
      ),
    ])

    expect(cards.map((card) => card.taskId)).toEqual(['visible-leaf'])
    expect(archive.roots.map((node) => node.taskId)).toEqual(['visible-closed'])
    expect(forestViews.map((view) => view.project.id)).toEqual(['project-1'])
    expect(recentEvents.map((event) => event.eventId)).toEqual(['event-visible'])
  })
  it('builds edge island progress from visible ordinary tasks and the top active leaf card', () => {
    const projects = [
      {
        id: 'project-1',
        name: 'Visible Project',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'project-hidden',
        name: 'Hidden Project',
        hiddenAt: '2026-06-20T00:00:00.000Z',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]
    const summary = buildEdgeProgressIslandView({
      projects,
      tasks: [
        makeTask('visible-root', 'P2', null, { projectId: 'project-1', isProjectRoot: true }),
        makeTask('visible-open', 'P0', null, { projectId: 'project-1' }),
        makeTask('visible-closed', 'P2', null, {
          projectId: 'project-1',
          status: 'closed',
          closedAt: '2026-06-20T00:00:00.000Z',
        }),
        makeTask('hidden-closed', 'P2', null, {
          projectId: 'project-hidden',
          status: 'closed',
          closedAt: '2026-06-20T00:00:00.000Z',
        }),
      ],
      activeLeafDockCards: [
        {
          taskId: 'hidden-leaf',
          projectId: 'project-hidden',
          projectName: 'Hidden Project',
          taskTitle: 'Hidden leaf',
          priority: 'P0',
          latestProgressSummary: null,
          progressEntryCount: 0,
          dueDateLabel: 'Jun 22',
          dueDateTone: 'future',
          updatedAt: '2026-01-01T00:00:00.000Z',
          updatedAtLabel: 'Jan 1',
          updatedAtRelative: 'today',
          searchableText: 'hidden leaf',
        },
        {
          taskId: 'visible-open',
          projectId: 'project-1',
          projectName: 'Visible Project',
          taskTitle: 'Visible leaf',
          priority: 'P1',
          latestProgressSummary: null,
          progressEntryCount: 0,
          dueDateLabel: 'Infinite',
          dueDateTone: 'infinite',
          updatedAt: '2026-01-01T00:00:00.000Z',
          updatedAtLabel: 'Jan 1',
          updatedAtRelative: 'today',
          searchableText: 'visible leaf',
        },
      ],
    })

    expect(summary).toEqual({
      closedCount: 1,
      totalCount: 2,
      completionPercent: 50,
      topTask: {
        taskId: 'visible-open',
        taskTitle: 'Visible leaf',
        dueDateLabel: 'Infinite',
      },
    })
  })

  it('builds an empty edge island progress summary without invalid percentages', () => {
    expect(buildEdgeProgressIslandView({ projects: [], tasks: [], activeLeafDockCards: [] })).toEqual({
      closedCount: 0,
      totalCount: 0,
      completionPercent: 0,
      topTask: null,
    })
  })
  it('uses stable ASCII separators in task summaries and event text', async () => {
    mocks.getTasks.mockResolvedValue([makeTask('summary-leaf', 'P0')])

    const [forestView] = await getProjectForestView()
    const progressSummary = formatProgressSummary({
      id: 'progress-1',
      taskId: 'summary-leaf',
      roundIndex: 2,
      content: 'Validated layout',
      summary: 'Validated layout',
      actorType: 'user',
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    const eventText = formatEventDisplayText('TASK_CREATED', 'summary leaf task')

    expect(forestView.statistics.summaryStr).toBe('1 active - 0/1 closed')
    expect(progressSummary).toBe('Round 2 - Validated layout')
    expect(eventText).toBe('Created task - summary leaf task')
    expect(`${forestView.statistics.summaryStr} ${progressSummary} ${eventText}`).not.toMatch(/[路璺]/)
  })
})
