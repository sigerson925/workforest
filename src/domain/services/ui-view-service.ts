/**
 * UI View Service
 *
 * Provides UI-specific view APIs for multi-project forest view, active leaf aggregation,
 * and cross-project event timeline. UI display derivation stays here so React components
 * can remain focused on rendering and interaction.
 */

import type {
  ID,
  Project,
  Task,
  ProgressEntry,
  ProjectForestView,
  EnhancedTaskTreeNodeView,
  ActiveLeafDockCard,
  ClosedTaskArchiveNode,
  ClosedTaskArchiveView,
  EdgeProgressIslandView,
  RecentEventView,
  TaskCategoryDisplayMeta,
  TaskCategoryMeta,
  WorktreeListItemView,
} from '../models'
import { TaskRepository } from '../../persistence/repositories/task-repository'
import { ProjectRepository } from '../../persistence/repositories/project-repository'
import { ProgressRepository } from '../../persistence/repositories/progress-repository'
import { EventRepository } from '../../persistence/repositories/event-repository'
import { getActiveLeafTasksFromList } from '../logic/active-leaves'
import { buildChildrenMap, getDescendants } from '../logic/task-tree'
import { getVisibleWorktreeIds, isWorktreeVisible } from '../logic/worktree-visibility'
import { buildActiveLeafSearchableText } from '../logic/task-search-metadata'
import { generateFallbackColor } from '../logic/agent-identity'
import { formatRelativeTime, truncate } from '../../utils/format'
import { getTaskCategoryMeta, TASK_CATEGORY_CATALOG } from '../models/task-category'
import { formatTaskDueDateLabel } from '../models/task-due-date'

const taskRepository = new TaskRepository()
const projectRepository = new ProjectRepository()
const progressRepository = new ProgressRepository()
const eventRepository = new EventRepository()

type BasicTaskTreeNode = Omit<
  EnhancedTaskTreeNodeView,
  | 'nodeType'
  | 'category'
  | 'latestProgressSummary'
  | 'latestProgressRound'
  | 'progressEntryCount'
  | 'updatedAtRelative'
  | 'hasActivePath'
  | 'children'
> & {
  children: BasicTaskTreeNode[]
}

export { generateFallbackColor }

function toTaskCategoryDisplayMeta(
  task: Task,
  categoryCatalog: readonly TaskCategoryMeta[],
): TaskCategoryDisplayMeta | undefined {
  if (!task.categoryId) return undefined

  const categoryMeta = getTaskCategoryMeta(task.categoryId, categoryCatalog)
  return {
    id: categoryMeta.id,
    label: categoryMeta.label,
    className: categoryMeta.className,
    color: categoryMeta.color,
    textColor: categoryMeta.textColor,
    onAccentColor: categoryMeta.onAccentColor,
    backgroundColor: categoryMeta.backgroundColor,
    borderColor: categoryMeta.borderColor,
  }
}

function toProjectCategoryDisplayMeta(
  project: { categoryId?: Task['categoryId'] },
  categoryCatalog: readonly TaskCategoryMeta[],
): TaskCategoryDisplayMeta | undefined {
  if (!project.categoryId) return undefined

  const categoryMeta = getTaskCategoryMeta(project.categoryId, categoryCatalog)
  return {
    id: categoryMeta.id,
    label: categoryMeta.label,
    className: categoryMeta.className,
    color: categoryMeta.color,
    textColor: categoryMeta.textColor,
    onAccentColor: categoryMeta.onAccentColor,
    backgroundColor: categoryMeta.backgroundColor,
    borderColor: categoryMeta.borderColor,
  }
}

function isVisibleWorkspaceTask(task: Task): boolean {
  return !task.isProjectRoot
}

function getVisibleWorkspaceTasks(tasks: Task[], projects: Project[]): Task[] {
  const visibleWorktreeIds = getVisibleWorktreeIds(projects)
  return tasks.filter((task) => isVisibleWorkspaceTask(task) && visibleWorktreeIds.has(task.projectId))
}

export function formatProgressSummary(progress: ProgressEntry | null | undefined): string {
  if (!progress) return ''

  const text = progress.summary || truncate(progress.content, 50)
  return `Round ${progress.roundIndex} - ${text}`
}

function formatDateLabel(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso))
}

function compareTaskPriority(a: Task, b: Task): number {
  return a.priority.localeCompare(b.priority)
}

function compareTaskCreatedAt(a: Task, b: Task): number {
  return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
}

export function formatEventDisplayText(type: string, taskTitle: string): string {
  const actionMap: Record<string, string> = {
    TASK_CREATED: 'Created task',
    TASK_DERIVED_CHILD: 'Created child task',
    TASK_CLOSED: 'Closed task',
    TASK_AUTO_CLOSED_BY_CHILDREN: 'Auto-closed task',
    TASK_REOPENED: 'Reopened task',
    TASK_OWNER_CHANGED: 'Changed owner',
    TASK_PRIORITY_CHANGED: 'Changed priority',
    TASK_CATEGORY_CHANGED: 'Changed category',
    TASK_DUE_DATE_CHANGED: 'Changed due date',
    TASK_TITLE_CHANGED: 'Changed title',
    TASK_DESCRIPTION_CHANGED: 'Changed description',
    PROGRESS_ADDED: 'Added progress',
    TASK_SPLIT: 'Split task',
  }

  const action = actionMap[type] || 'Task event'
  return `${action} - ${taskTitle}`
}

export function getEventDotStyle(type: string): 'created' | 'progress' | 'closed' | 'default' {
  if (type === 'TASK_CREATED' || type === 'TASK_SPLIT' || type === 'TASK_DERIVED_CHILD') return 'created'
  if (type === 'PROGRESS_ADDED') return 'progress'
  if (type === 'TASK_CLOSED' || type === 'TASK_AUTO_CLOSED_BY_CHILDREN') return 'closed'
  return 'default'
}

export function determineNodeType(
  task: Task,
  childrenMap: Map<ID, Task[]>,
): 'intermediate' | 'active_leaf' | 'closed' {
  if (task.status === 'closed') return 'closed'

  const children = childrenMap.get(task.id) ?? []
  if (children.length > 0) return 'intermediate'
  return 'active_leaf'
}

export function checkIfOnActivePath(taskId: ID, allTasks: Task[]): boolean {
  const childrenMap = buildChildrenMap(allTasks)
  const descendants = getDescendants(taskId, childrenMap)
  const activeLeaves = getActiveLeafTasksFromList(allTasks)
  const activeLeafIds = new Set(activeLeaves.map((task) => task.id))

  return descendants.some((descendant) => activeLeafIds.has(descendant.id))
}

function buildBasicTreeNode(
  task: Task,
  allTasks: Task[],
  childrenMap: Map<ID, Task[]>,
  depth: number,
  expandedIds: Set<ID>,
  selectedId: ID | null,
): BasicTaskTreeNode {
  const children = childrenMap.get(task.id) ?? []

  return {
    task,
    children: children.map((child) =>
      buildBasicTreeNode(child, allTasks, childrenMap, depth + 1, expandedIds, selectedId),
    ),
    depth,
    isExpanded: expandedIds.has(task.id),
    isSelected: task.id === selectedId,
  }
}

async function enhanceTaskTreeNode(
  node: BasicTaskTreeNode,
  allTasks: Task[],
  childrenMap: Map<ID, Task[]>,
  progressMap: Map<ID, ProgressEntry>,
  progressCountMap: Map<ID, number>,
  categoryCatalog: readonly TaskCategoryMeta[],
): Promise<EnhancedTaskTreeNodeView> {
  const { task } = node
  const latestProgress = progressMap.get(task.id)
  const progressEntryCount = progressCountMap.get(task.id) ?? 0

  const enhancedChildren = await Promise.all(
    node.children.map((child) =>
      enhanceTaskTreeNode(child, allTasks, childrenMap, progressMap, progressCountMap, categoryCatalog),
    ),
  )

  return {
    ...node,
    children: enhancedChildren,
    nodeType: determineNodeType(task, childrenMap),
    category: toTaskCategoryDisplayMeta(task, categoryCatalog),
    latestProgressSummary: latestProgress ? formatProgressSummary(latestProgress) : null,
    latestProgressRound: latestProgress?.roundIndex ?? null,
    progressEntryCount,
    updatedAtRelative: formatRelativeTime(task.updatedAt),
    hasActivePath: checkIfOnActivePath(task.id, allTasks),
  }
}

export async function getProjectForestView(
  categoryCatalog: readonly TaskCategoryMeta[] = TASK_CATEGORY_CATALOG,
): Promise<ProjectForestView[]> {
  const [allProjects, persistedTasks] = await Promise.all([
    projectRepository.getAll(),
    taskRepository.getAll(),
  ])
  const visibleProjects = allProjects.filter(isWorktreeVisible)
  const allTasks = getVisibleWorkspaceTasks(persistedTasks, allProjects)

  const taskIds = allTasks.map((task) => task.id)
  const [progressMap, progressCountMap] = await Promise.all([
    progressRepository.getLatestByTaskIds(taskIds),
    progressRepository.getCountsByTaskIds(taskIds),
  ])
  const activeLeaves = getActiveLeafTasksFromList(allTasks)
  const activeLeafIds = new Set(activeLeaves.map((task) => task.id))
  const forestViews: ProjectForestView[] = []

  for (const project of visibleProjects) {
    const projectTasks = allTasks.filter((task) => task.projectId === project.id)
    const projectChildrenMap = buildChildrenMap(projectTasks)
    const topLevelTasks = projectTasks.filter((task) => task.parentId === null).sort(compareTaskCreatedAt)
    const children = await Promise.all(
      topLevelTasks.map((task) =>
        enhanceTaskTreeNode(
          buildBasicTreeNode(task, allTasks, projectChildrenMap, 1, new Set([task.id]), null),
          allTasks,
          projectChildrenMap,
          progressMap,
          progressCountMap,
          categoryCatalog,
        ),
      ),
    )

    const totalCount = projectTasks.length
    const closedCount = projectTasks.filter((task) => task.status === 'closed').length
    const activeCount = projectTasks.filter((task) => activeLeafIds.has(task.id)).length
    const isSettled = activeCount === 0 && closedCount > 0
    const summaryStr = isSettled
      ? `Complete - ${closedCount}/${totalCount} closed`
      : `${activeCount} active - ${closedCount}/${totalCount} closed`

    forestViews.push({
      project,
      category: toProjectCategoryDisplayMeta(project, categoryCatalog),
      children,
      statistics: {
        activeCount,
        closedCount,
        totalCount,
        isSettled,
        summaryStr,
      },
    })
  }

  return forestViews
}

export async function getActiveLeafDockCards(
  categoryCatalog: readonly TaskCategoryMeta[] = TASK_CATEGORY_CATALOG,
): Promise<ActiveLeafDockCard[]> {
  const [persistedTasks, allProjects] = await Promise.all([
    taskRepository.getAll(),
    projectRepository.getAll(),
  ])
  const allTasks = getVisibleWorkspaceTasks(persistedTasks, allProjects)
  const activeLeaves = [...getActiveLeafTasksFromList(allTasks)].sort(compareTaskPriority)

  if (activeLeaves.length === 0) return []

  const projectMap = new Map(allProjects.map((project) => [project.id, project]))
  const taskIds = activeLeaves.map((task) => task.id)
  const [progressMap, progressCountMap] = await Promise.all([
    progressRepository.getLatestByTaskIds(taskIds),
    progressRepository.getCountsByTaskIds(taskIds),
  ])

  return activeLeaves.map((task) => {
    const project = projectMap.get(task.projectId)
    const latestProgress = progressMap.get(task.id)
    const progressEntryCount = progressCountMap.get(task.id) ?? 0
    const categoryMeta = toTaskCategoryDisplayMeta(task, categoryCatalog)
    const categoryLabel = categoryMeta?.label ?? ''
    const dueDateDisplay = formatTaskDueDateLabel(task.dueDate, { status: task.status })
    const ownerFreeSearchableText = buildActiveLeafSearchableText({
      task,
      projectName: project?.name || 'Unknown Project',
      categoryLabel,
      dueDateLabel: dueDateDisplay.label,
    })

    return {
      taskId: task.id,
      projectId: task.projectId,
      projectName: project?.name || 'Unknown Project',
      taskTitle: task.title,
      category: categoryMeta,
      priority: task.priority,
      latestProgressSummary: latestProgress ? formatProgressSummary(latestProgress) : null,
      progressEntryCount,
      dueDate: task.dueDate,
      dueDateLabel: dueDateDisplay.label,
      dueDateTone: dueDateDisplay.tone,
      updatedAt: task.updatedAt,
      updatedAtLabel: formatDateLabel(task.updatedAt),
      updatedAtRelative: formatRelativeTime(task.updatedAt),
      searchableText: ownerFreeSearchableText,
    }
  })
}

export function buildEdgeProgressIslandView({
  tasks,
  projects,
  activeLeafDockCards,
}: {
  tasks: Task[]
  projects: Project[]
  activeLeafDockCards: ActiveLeafDockCard[]
}): EdgeProgressIslandView {
  const visibleWorktreeIds = getVisibleWorktreeIds(projects)
  const visibleTasks = tasks.filter((task) => isVisibleWorkspaceTask(task) && visibleWorktreeIds.has(task.projectId))
  const closedCount = visibleTasks.filter((task) => task.status === 'closed').length
  const totalCount = visibleTasks.length
  const visibleTopTask = activeLeafDockCards.find((card) => visibleWorktreeIds.has(card.projectId)) ?? null

  return {
    closedCount,
    totalCount,
    completionPercent: totalCount === 0 ? 0 : Math.round((closedCount / totalCount) * 100),
    topTask: visibleTopTask
      ? {
          taskId: visibleTopTask.taskId,
          taskTitle: visibleTopTask.taskTitle,
          dueDateLabel: visibleTopTask.dueDateLabel,
        }
      : null,
  }
}

function compareClosedArchiveTasks(a: Task, b: Task): number {
  const aTime = a.closedAt ?? a.updatedAt ?? a.createdAt
  const bTime = b.closedAt ?? b.updatedAt ?? b.createdAt

  return (
    aTime.localeCompare(bTime) ||
    a.createdAt.localeCompare(b.createdAt) ||
    a.title.localeCompare(b.title) ||
    a.id.localeCompare(b.id)
  )
}

function buildClosedArchiveNode(
  task: Task,
  depth: number,
  closedChildrenMap: Map<ID, Task[]>,
  projectNameById: Map<ID, string>,
  progressCountMap: Map<ID, number>,
  categoryCatalog: readonly TaskCategoryMeta[],
): ClosedTaskArchiveNode {
  const projectName = projectNameById.get(task.projectId) ?? 'Unknown Project'
  const dueDateDisplay = formatTaskDueDateLabel(task.dueDate, { status: 'closed' })
  const closedAt = task.closedAt ?? task.updatedAt
  const closedAtLabel = formatDateLabel(closedAt)
  const progressEntryCount = progressCountMap.get(task.id) ?? 0
  const category = toTaskCategoryDisplayMeta(task, categoryCatalog)
  const searchableText = [
    task.title,
    projectName,
    category?.label,
    dueDateDisplay.label,
    closedAtLabel,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  return {
    taskId: task.id,
    projectId: task.projectId,
    projectName,
    taskTitle: task.title,
    category,
    dueDate: task.dueDate,
    dueDateLabel: dueDateDisplay.label,
    dueDateTone: dueDateDisplay.tone,
    progressEntryCount,
    closedAt,
    closedAtLabel,
    depth,
    searchableText,
    children: (closedChildrenMap.get(task.id) ?? []).map((child) =>
      buildClosedArchiveNode(
        child,
        depth + 1,
        closedChildrenMap,
        projectNameById,
        progressCountMap,
        categoryCatalog,
      ),
    ),
  }
}

export async function getClosedTaskArchive(
  categoryCatalog: readonly TaskCategoryMeta[] = TASK_CATEGORY_CATALOG,
): Promise<ClosedTaskArchiveView> {
  const [persistedTasks, allProjects] = await Promise.all([
    taskRepository.getAll(),
    projectRepository.getAll(),
  ])
  const allTasks = getVisibleWorkspaceTasks(persistedTasks, allProjects)
  const closedTasks = allTasks.filter((task) => task.status === 'closed')

  if (closedTasks.length === 0) {
    return {
      closedCount: 0,
      roots: [],
    }
  }

  const closedIds = new Set(closedTasks.map((task) => task.id))
  const closedChildrenMap = new Map<ID, Task[]>()
  const roots: Task[] = []

  closedTasks.forEach((task) => {
    if (task.parentId && closedIds.has(task.parentId)) {
      const children = closedChildrenMap.get(task.parentId) ?? []
      children.push(task)
      closedChildrenMap.set(task.parentId, children)
      return
    }

    roots.push(task)
  })

  closedChildrenMap.forEach((children) => {
    children.sort(compareClosedArchiveTasks)
  })
  roots.sort(compareClosedArchiveTasks)

  const projectNameById = new Map(allProjects.map((project) => [project.id, project.name]))
  const progressCountMap = await progressRepository.getCountsByTaskIds(closedTasks.map((task) => task.id))

  return {
    closedCount: closedTasks.length,
    roots: roots.map((task) => buildClosedArchiveNode(
      task,
      0,
      closedChildrenMap,
      projectNameById,
      progressCountMap,
      categoryCatalog,
    )),
  }
}

export async function getRecentEventsAcrossProjects(limit = 50): Promise<RecentEventView[]> {
  const [events, allProjects] = await Promise.all([
    eventRepository.getRecentAcrossProjects(limit),
    projectRepository.getAll(),
  ])
  if (events.length === 0) return []

  const visibleWorktreeIds = getVisibleWorktreeIds(allProjects)
  const allTasks = getVisibleWorkspaceTasks(await taskRepository.getAll(), allProjects)
  const taskMap = new Map(allTasks.map((task) => [task.id, task]))

  return events.flatMap((event) => {
    if (!visibleWorktreeIds.has(event.projectId)) return []

    const task = taskMap.get(event.taskId)
    if (task?.isProjectRoot) return []
    const taskTitle = task?.title || 'Unknown Task'

    return [{
      eventId: event.id,
      projectId: event.projectId,
      taskId: event.taskId,
      type: event.type,
      displayText: formatEventDisplayText(event.type, taskTitle),
      dotStyle: getEventDotStyle(event.type),
      createdAt: event.createdAt,
      createdAtRelative: formatRelativeTime(event.createdAt),
    }]
  })
}

export async function getWorktreeListItems(currentProjectId: ID | null): Promise<WorktreeListItemView[]> {
  const [projects, persistedTasks, progressEntries, events] = await Promise.all([
    projectRepository.getAll(),
    taskRepository.getAll(),
    progressRepository.getAll(),
    eventRepository.getAll(),
  ])
  const visibleTasks = persistedTasks.filter(isVisibleWorkspaceTask)
  const taskById = new Map(visibleTasks.map((task) => [task.id, task]))
  const recentByProjectId = new Map<ID, string>()

  const noteActivity = (projectId: ID, timestamp: string | undefined) => {
    if (!timestamp) return
    const previous = recentByProjectId.get(projectId)
    if (!previous || timestamp > previous) {
      recentByProjectId.set(projectId, timestamp)
    }
  }

  visibleTasks.forEach((task) => {
    noteActivity(task.projectId, task.updatedAt)
    noteActivity(task.projectId, task.closedAt)
    noteActivity(task.projectId, task.createdAt)
  })

  progressEntries.forEach((entry) => {
    const task = taskById.get(entry.taskId)
    if (task) noteActivity(task.projectId, entry.createdAt)
  })

  events.forEach((event) => {
    noteActivity(event.projectId, event.createdAt)
  })

  return projects
    .map((project) => ({
      projectId: project.id,
      name: project.name,
      recentActivityAt: recentByProjectId.get(project.id) ?? project.updatedAt ?? project.createdAt,
      isHidden: !isWorktreeVisible(project),
      isCurrent: project.id === currentProjectId,
    }))
    .sort(
      (a, b) =>
        b.recentActivityAt.localeCompare(a.recentActivityAt) ||
        a.name.localeCompare(b.name) ||
        a.projectId.localeCompare(b.projectId),
    )
}
