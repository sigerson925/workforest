import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TASK_LABEL_TYPES,
  resolveTaskCategoryCatalog,
  type AgentProfile,
  type Project,
  type Task,
} from '../../domain/models'
import { buildWorkspaceSearchResults, normalizeSearchQuery } from '../../domain/logic/workspace-search'

const timestamp = '2026-01-01T00:00:00.000Z'

const projects: Project[] = [
  {
    id: 'project-orion',
    name: 'Orion Platform',
    createdAt: timestamp,
    updatedAt: timestamp,
  },
  {
    id: 'project-atlas',
    name: 'Atlas Operations',
    createdAt: timestamp,
    updatedAt: timestamp,
  },
]

const agents: AgentProfile[] = [
  {
    id: 'agent-review',
    name: 'Review Agent',
    role: 'Validation',
    description: 'Checks task quality.',
    wipLimit: 2,
    avatarColor: '#6757e8',
    createdAt: timestamp,
    updatedAt: timestamp,
  },
  {
    id: 'agent-gemini',
    name: 'Gemini Studio',
    role: 'Research',
    description: 'Broad context gathering.',
    wipLimit: 3,
    avatarColor: '#14b8a6',
    createdAt: timestamp,
    updatedAt: timestamp,
  },
]

const tasks: Task[] = [
  {
    id: 'task-exact',
    projectId: 'project-orion',
    parentId: null,
    title: 'Review',
    description: 'Exact title match.',
    status: 'in_progress',
    ownerType: 'agent',
    ownerId: 'agent-review',
    ownerName: 'Legacy Review',
    priority: 'P1',
    createdAt: timestamp,
    updatedAt: '2026-01-03T00:00:00.000Z',
  },
  {
    id: 'task-prefix',
    projectId: 'project-atlas',
    parentId: null,
    title: 'Review release notes',
    description: 'Prefix title match.',
    status: 'in_progress',
    ownerType: 'agent',
    ownerId: 'agent-gemini',
    priority: 'P0',
    createdAt: timestamp,
    updatedAt: '2026-01-02T00:00:00.000Z',
  },
  {
    id: 'task-secondary',
    projectId: 'project-orion',
    parentId: null,
    title: 'Build workbench shell',
    description: 'Includes review of canvas behavior.',
    status: 'closed',
    ownerName: 'Alex',
    priority: 'P3',
    createdAt: timestamp,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

describe('workspace search', () => {
  it('normalizes query whitespace and casing', () => {
    expect(normalizeSearchQuery('  Review   API  ')).toBe('review api')
  })

  it('returns no results for an empty normalized query', () => {
    expect(buildWorkspaceSearchResults({ query: '   ', tasks, projects, agents })).toEqual([])
  })

  it('matches task title, description, project, owner, priority, and status fields', () => {
    expect(buildWorkspaceSearchResults({ query: 'canvas', tasks, projects, agents }).map((result) => result.id)).toContain(
      'task:task-secondary',
    )
    expect(buildWorkspaceSearchResults({ query: 'atlas', tasks, projects, agents }).map((result) => result.id)).toContain(
      'task:task-prefix',
    )
    expect(buildWorkspaceSearchResults({ query: 'gemini', tasks, projects, agents }).map((result) => result.id)).toContain(
      'task:task-prefix',
    )
    expect(buildWorkspaceSearchResults({ query: 'p0', tasks, projects, agents }).map((result) => result.id)).toContain(
      'task:task-prefix',
    )
    expect(buildWorkspaceSearchResults({ query: 'closed', tasks, projects, agents }).map((result) => result.id)).toContain(
      'task:task-secondary',
    )
  })

  it('matches agent name, role, and description fields', () => {
    const roleResults = buildWorkspaceSearchResults({ query: 'validation', tasks, projects, agents })
    const descriptionResults = buildWorkspaceSearchResults({ query: 'context', tasks, projects, agents })

    expect(roleResults.map((result) => result.id)).toContain('agent:agent-review')
    expect(descriptionResults.map((result) => result.id)).toContain('agent:agent-gemini')
  })

  it('matches the current customized task label title', () => {
    const categorizedTasks = tasks.map((task, index) =>
      index === 0 ? { ...task, categoryId: 'bug' as const } : task,
    )
    const taskCategoryCatalog = resolveTaskCategoryCatalog(
      DEFAULT_TASK_LABEL_TYPES.map((labelType) =>
        labelType.id === 'bug' ? { ...labelType, label: 'Defect' } : labelType,
      ),
    )

    const results = buildWorkspaceSearchResults({
      query: 'defect',
      tasks: categorizedTasks,
      projects,
      agents: [],
      taskCategoryCatalog,
    })

    expect(results.map((result) => result.id)).toContain('task:task-exact')
  })

  it('omits owner matching and display metadata when agents are not included', () => {
    const ownerResults = buildWorkspaceSearchResults({ query: 'gemini', tasks, projects, agents: [] })
    const [titleResult] = buildWorkspaceSearchResults({ query: 'review', tasks, projects, agents: [] })

    expect(ownerResults.map((result) => result.id)).not.toContain('task:task-prefix')
    expect(titleResult.subtitle).not.toContain('Review Agent')
    expect(titleResult.subtitle).not.toContain('Legacy Review')
    expect(titleResult.subtitle).not.toContain('Unassigned')
  })

  it('ranks exact title or name matches before prefix and secondary-field matches', () => {
    const results = buildWorkspaceSearchResults({ query: 'review', tasks, projects, agents })

    expect(results.map((result) => result.id).slice(0, 4)).toEqual([
      'task:task-exact',
      'agent:agent-review',
      'task:task-prefix',
      'task:task-secondary',
    ])
  })

  it('includes type and secondary metadata for display', () => {
    const [result] = buildWorkspaceSearchResults({ query: 'review', tasks, projects, agents })

    expect(result.kind).toBe('task')
    expect(result.title).toBe('Review')
    expect(result.subtitle).toContain('Orion Platform')
    expect(result.badge).toBe('Task')
  })
  it('excludes tasks that belong to hidden worktrees', () => {
    const hiddenProjects: Project[] = [
      ...projects,
      {
        id: 'project-hidden',
        name: 'Hidden Archive',
        hiddenAt: '2026-06-20T00:00:00.000Z',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ]
    const hiddenTasks: Task[] = [
      ...tasks,
      {
        id: 'task-hidden',
        projectId: 'project-hidden',
        parentId: null,
        title: 'Secret hidden task',
        status: 'in_progress',
        priority: 'P0',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ]

    const results = buildWorkspaceSearchResults({
      query: 'secret',
      tasks: hiddenTasks,
      projects: hiddenProjects,
      agents: [],
    })

    expect(results.map((result) => result.id)).not.toContain('task:task-hidden')
  })
})
