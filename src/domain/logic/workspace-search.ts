import type { AgentProfile, ID, Project, Task, TaskCategoryMeta } from '../models'
import { TASK_CATEGORY_CATALOG } from '../models'
import { resolveAgentIdentity } from './agent-identity'
import { getVisibleWorktreeIds } from './worktree-visibility'

export type SearchResultKind = 'task' | 'agent'

type BaseSearchResult = {
  id: string
  kind: SearchResultKind
  title: string
  subtitle: string
  badge: string
  score: number
}

export type TaskSearchResult = BaseSearchResult & {
  kind: 'task'
  taskId: ID
  projectId: ID
}

export type AgentSearchResult = BaseSearchResult & {
  kind: 'agent'
  agentId: ID
}

export type WorkspaceSearchResult = TaskSearchResult | AgentSearchResult

export type BuildWorkspaceSearchResultsInput = {
  query: string
  tasks: Task[]
  projects: Project[]
  agents: AgentProfile[]
  taskCategoryCatalog?: readonly TaskCategoryMeta[]
  limit?: number
}

type RankedField = {
  value: string | undefined
  tier: number
}

export function normalizeSearchQuery(query: string): string {
  return query.trim().replace(/\s+/g, ' ').toLowerCase()
}

function normalizeField(value: string | undefined): string {
  return normalizeSearchQuery(value ?? '')
}

function getFieldScore(query: string, fields: RankedField[], titleLength: number): number | null {
  let bestScore: number | null = null

  for (const field of fields) {
    const normalized = normalizeField(field.value)
    if (!normalized) continue

    let fieldScore: number | null = null
    if (normalized === query) {
      fieldScore = field.tier
    } else if (normalized.startsWith(query)) {
      fieldScore = field.tier + 10
    } else if (normalized.includes(query)) {
      fieldScore = field.tier + 20
    }

    if (fieldScore === null) continue

    const score = fieldScore + titleLength / 1000
    bestScore = bestScore === null ? score : Math.min(bestScore, score)
  }

  return bestScore
}

function formatStatus(status: Task['status']): string {
  return status === 'in_progress' ? 'In Progress' : 'Closed'
}

function buildTaskResult(
  task: Task,
  projectMap: Map<ID, Project>,
  agentMap: Map<ID, AgentProfile>,
  query: string,
  includeOwnerMetadata: boolean,
  categoryLabelById: Map<string, string>,
): TaskSearchResult | null {
  const project = projectMap.get(task.projectId)
  const agentIdentity = includeOwnerMetadata ? resolveAgentIdentity(task, agentMap) : null
  const statusLabel = formatStatus(task.status)
  const fields: RankedField[] = [
    { value: task.title, tier: 0 },
    { value: task.description, tier: 30 },
    { value: project?.name, tier: 30 },
    { value: agentIdentity?.name, tier: 30 },
    { value: includeOwnerMetadata ? task.ownerName : undefined, tier: 30 },
    { value: task.priority, tier: 30 },
    { value: task.categoryId ? categoryLabelById.get(task.categoryId) : undefined, tier: 30 },
    { value: statusLabel, tier: 30 },
    { value: task.status.replace('_', ' '), tier: 30 },
  ]
  const score = getFieldScore(query, fields, task.title.length)

  if (score === null) return null

  return {
    id: `task:${task.id}`,
    kind: 'task',
    taskId: task.id,
    projectId: task.projectId,
    title: task.title,
    subtitle: [project?.name ?? 'Unknown Project', statusLabel, task.priority, agentIdentity?.name]
      .filter(Boolean)
      .join(' - '),
    badge: 'Task',
    score,
  }
}

function buildAgentResult(agent: AgentProfile, query: string): AgentSearchResult | null {
  const fields: RankedField[] = [
    { value: agent.name, tier: 0 },
    { value: agent.role, tier: 30 },
    { value: agent.description, tier: 30 },
  ]
  const score = getFieldScore(query, fields, agent.name.length)

  if (score === null) return null

  return {
    id: `agent:${agent.id}`,
    kind: 'agent',
    agentId: agent.id,
    title: agent.name,
    subtitle: [agent.role || 'Agent', agent.description].filter(Boolean).join(' - '),
    badge: 'Agent',
    score,
  }
}

export function buildWorkspaceSearchResults({
  query,
  tasks,
  projects,
  agents,
  taskCategoryCatalog = TASK_CATEGORY_CATALOG,
  limit = 10,
}: BuildWorkspaceSearchResultsInput): WorkspaceSearchResult[] {
  const normalizedQuery = normalizeSearchQuery(query)
  if (!normalizedQuery) return []

  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const visibleWorktreeIds = getVisibleWorktreeIds(projects)
  const agentMap = new Map(agents.map((agent) => [agent.id, agent]))
  const includeOwnerMetadata = agents.length > 0
  const categoryLabelById = new Map(taskCategoryCatalog.map((category) => [category.id, category.label]))
  const taskResults = tasks
    .filter((task) => !task.isProjectRoot && visibleWorktreeIds.has(task.projectId))
    .map((task) => buildTaskResult(
      task,
      projectMap,
      agentMap,
      normalizedQuery,
      includeOwnerMetadata,
      categoryLabelById,
    ))
    .filter((result): result is TaskSearchResult => result !== null)
  const agentResults = agents
    .map((agent) => buildAgentResult(agent, normalizedQuery))
    .filter((result): result is AgentSearchResult => result !== null)

  return [...taskResults, ...agentResults]
    .sort((a, b) => a.score - b.score || a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
    .slice(0, limit)
}
