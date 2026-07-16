import { create } from 'zustand'
import type {
  ID,
  ProgressEntry,
  Project,
  Task,
  TaskDetailView,
  TaskEvent,
  ProjectForestView,
  ActiveLeafDockCard,
  ClosedTaskArchiveView,
  EdgeProgressIslandView,
  RecentEventView,
  EnhancedTaskTreeNodeView,
  WorktreeListItemView,
  TaskCategoryMeta,
  TaskCategoryDisplayMeta,
  TaskLabelTypeInput,
  ClosedTaskArchiveNode,
} from '../domain/models'
import { getTaskCategoryMeta, TASK_CATEGORY_CATALOG } from '../domain/models'
import { listVisibleProjects } from '../domain/services/project-service'
import {
  addProgress,
  closeTask,
  createWorktree as createWorktreeService,
  deleteWorktree as deleteWorktreeService,
  hideWorktree as hideWorktreeService,
  unhideWorktree as unhideWorktreeService,
  createTask,
  deriveChildTasks,
  batchUpdateTaskPriorities,
  calculateTaskPriorities,
  getTaskDetailView,
  getProjectTasks,
  reopenTask as reopenTaskService,
  updateTask,
  updateProject,
  listTaskLabelTypes,
  resetTaskLabelTypes as resetTaskLabelTypesService,
  saveTaskLabelTypes as saveTaskLabelTypesService,
} from '../domain/services'
import { listRecentEvents } from '../domain/services/event-service'
import { getActiveLeafTasks } from '../domain/services/query-service'
import {
  getActiveLeafDockCards,
  buildEdgeProgressIslandView,
  getClosedTaskArchive,
  getProjectForestView,
  getRecentEventsAcrossProjects,
  getWorktreeListItems,
} from '../domain/services/ui-view-service'
import { getActiveLeafTasksFromList } from '../domain/logic/active-leaves'
import { buildActiveLeafSearchableText } from '../domain/logic/task-search-metadata'
import { useUIStore } from './ui-store'

type TaskStoreState = {
  projects: Project[]
  forestViews: ProjectForestView[]
  tasks: Task[]
  activeLeafTasks: Task[]
  activeLeafDockCards: ActiveLeafDockCard[]
  edgeProgressIsland: EdgeProgressIslandView
  closedTaskArchive: ClosedTaskArchiveView
  selectedTaskDetail: TaskDetailView | null
  recentEvents: TaskEvent[]
  recentEventViews: RecentEventView[]
  worktreeListItems: WorktreeListItemView[]
  taskCategoryCatalog: TaskCategoryMeta[]
  taskCategoryCatalogLoaded: boolean
  isLoading: boolean
  activeProjectId: ID | null
  loadProjects: () => Promise<void>
  loadTaskCategoryCatalog: () => Promise<void>
  loadForestView: () => Promise<void>
  loadProjectData: (projectId: ID) => Promise<void>
  loadWorktreeListItems: () => Promise<void>
  loadTaskDetail: (taskId: ID) => Promise<void>
  createRootTask: (input: Parameters<typeof createTask>[0]) => Promise<Task>
  createWorktree: (input: Parameters<typeof createWorktreeService>[0]) => ReturnType<typeof createWorktreeService>
  hideWorktree: (projectId: ID) => Promise<Project>
  unhideWorktree: (projectId: ID) => Promise<Project>
  deleteWorktree: (projectId: ID) => Promise<Project>
  splitTask: (input: Parameters<typeof deriveChildTasks>[0]) => Promise<{ parentTask: Task; childTasks: Task[] }>
  addProgress: (input: Parameters<typeof addProgress>[0]) => Promise<ProgressEntry>
  closeTask: (taskId: ID) => Promise<void>
  reopenTask: (taskId: ID) => Promise<void>
  reorderActiveTasks: (newOrder: ID[]) => Promise<void>
  updateTaskMeta: (input: Omit<Parameters<typeof updateTask>[0], 'actor'>) => Promise<Task>
  updateProjectMeta: (input: Parameters<typeof updateProject>[0]) => Promise<Project>
  selectTaskAndLoad: (taskId: ID) => Promise<void>
  saveTaskLabelTypes: (inputs: readonly TaskLabelTypeInput[]) => Promise<TaskCategoryMeta[]>
  resetTaskLabelTypes: () => Promise<TaskCategoryMeta[]>
}

function firstVisibleWorktreeId(items: WorktreeListItemView[]): ID | null {
  return items.find((item) => !item.isHidden)?.projectId ?? null
}

function clearSelectionIfCurrentWorktree(projectId: ID) {
  const uiStore = useUIStore.getState()
  if (uiStore.activeProjectId !== projectId) return

  uiStore.selectTask(null)
  uiStore.closeDetailPanel()
}

async function refreshWorkspace(projectId: ID) {
  const [tasks, activeLeafTasks, recentEvents] = await Promise.all([
    getProjectTasks(projectId),
    getActiveLeafTasks({ projectId }),
    listRecentEvents({ projectId }),
  ])

  return { tasks, activeLeafTasks, recentEvents }
}

function flattenForestTasks(forestViews: ProjectForestView[]): Task[] {
  const tasks: Task[] = []

  const visit = (node: EnhancedTaskTreeNodeView) => {
    tasks.push(node.task)
    node.children.forEach(visit)
  }

  forestViews.forEach((view) => {
    view.children.forEach(visit)
  })

  return tasks
}

function toCategoryDisplayMeta(
  categoryId: TaskCategoryDisplayMeta['id'] | undefined,
  catalog: readonly TaskCategoryMeta[],
): TaskCategoryDisplayMeta | undefined {
  return categoryId ? getTaskCategoryMeta(categoryId, catalog) : undefined
}

function remapForestNodeCategory(
  node: EnhancedTaskTreeNodeView,
  catalog: readonly TaskCategoryMeta[],
): EnhancedTaskTreeNodeView {
  return {
    ...node,
    category: toCategoryDisplayMeta(node.task.categoryId, catalog),
    children: node.children.map((child) => remapForestNodeCategory(child, catalog)),
  }
}

function remapForestCategories(
  forestViews: ProjectForestView[],
  catalog: readonly TaskCategoryMeta[],
): ProjectForestView[] {
  return forestViews.map((forestView) => ({
    ...forestView,
    category: toCategoryDisplayMeta(forestView.project.categoryId, catalog),
    children: forestView.children.map((child) => remapForestNodeCategory(child, catalog)),
  }))
}

function remapActiveLeafCategories(
  cards: ActiveLeafDockCard[],
  catalog: readonly TaskCategoryMeta[],
  tasks: Task[],
): ActiveLeafDockCard[] {
  const taskById = new Map(tasks.map((task) => [task.id, task]))
  return cards.map((card) => {
    const category = toCategoryDisplayMeta(card.category?.id, catalog)
    const task = taskById.get(card.taskId)
    return {
      ...card,
      category,
      searchableText: task
        ? buildActiveLeafSearchableText({
            task,
            projectName: card.projectName,
            categoryLabel: category?.label,
            dueDateLabel: card.dueDateLabel,
          })
        : card.searchableText,
    }
  })
}

function remapClosedArchiveNodeCategory(
  node: ClosedTaskArchiveNode,
  catalog: readonly TaskCategoryMeta[],
): ClosedTaskArchiveNode {
  const category = toCategoryDisplayMeta(node.category?.id, catalog)
  return {
    ...node,
    category,
    searchableText: [
      node.taskTitle,
      node.projectName,
      category?.label,
      node.dueDateLabel,
      node.closedAtLabel,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
    children: node.children.map((child) => remapClosedArchiveNodeCategory(child, catalog)),
  }
}

function remapClosedArchiveCategories(
  archive: ClosedTaskArchiveView,
  catalog: readonly TaskCategoryMeta[],
): ClosedTaskArchiveView {
  return {
    ...archive,
    roots: archive.roots.map((node) => remapClosedArchiveNodeCategory(node, catalog)),
  }
}

export const useTaskStore = create<TaskStoreState>((set, get) => ({
  projects: [],
  forestViews: [],
  tasks: [],
  activeLeafTasks: [],
  activeLeafDockCards: [],
  edgeProgressIsland: { closedCount: 0, totalCount: 0, completionPercent: 0, topTask: null },
  closedTaskArchive: { closedCount: 0, roots: [] },
  selectedTaskDetail: null,
  recentEvents: [],
  recentEventViews: [],
  worktreeListItems: [],
  taskCategoryCatalog: TASK_CATEGORY_CATALOG,
  taskCategoryCatalogLoaded: false,
  isLoading: false,
  activeProjectId: null,
  loadProjects: async () => {
    const projects = await listVisibleProjects()
    set({ projects, activeProjectId: projects[0]?.id || null })
  },
  loadTaskCategoryCatalog: async () => {
    const taskCategoryCatalog = await listTaskLabelTypes()
    set({ taskCategoryCatalog, taskCategoryCatalogLoaded: true })
  },
  loadForestView: async () => {
    set({ isLoading: true })
    try {
      const categoryCatalog = get().taskCategoryCatalog
      const [forestViews, activeLeafDockCards, closedTaskArchive, recentEventViews] = await Promise.all([
        getProjectForestView(categoryCatalog),
        getActiveLeafDockCards(categoryCatalog),
        getClosedTaskArchive(categoryCatalog),
        getRecentEventsAcrossProjects(),
      ])
      const projects = forestViews.map((forestView) => forestView.project)
      const currentActiveProjectId = useUIStore.getState().activeProjectId
      const initialWorktreeListItems = await getWorktreeListItems(currentActiveProjectId)
      const activeProjectId =
        currentActiveProjectId && projects.some((project) => project.id === currentActiveProjectId)
          ? currentActiveProjectId
          : firstVisibleWorktreeId(initialWorktreeListItems) ?? projects[0]?.id ?? null
      const tasks = flattenForestTasks(forestViews)
      const activeLeafTasks = getActiveLeafTasksFromList(tasks)
      const edgeProgressIsland = buildEdgeProgressIslandView({ tasks, projects, activeLeafDockCards })
      const selectedTaskId = useUIStore.getState().selectedTaskId
      const selectedTaskDetail = selectedTaskId ? await getTaskDetailView(selectedTaskId) : null

      if (activeProjectId !== currentActiveProjectId) {
        useUIStore.getState().setActiveProject(activeProjectId)
      }
      const worktreeListItems =
        activeProjectId === currentActiveProjectId
          ? initialWorktreeListItems
          : await getWorktreeListItems(activeProjectId)

      const latestCategoryCatalog = get().taskCategoryCatalog
      const resolvedForestViews = remapForestCategories(forestViews, latestCategoryCatalog)
      const resolvedActiveLeafDockCards = remapActiveLeafCategories(
        activeLeafDockCards,
        latestCategoryCatalog,
        tasks,
      )
      const resolvedClosedTaskArchive = remapClosedArchiveCategories(closedTaskArchive, latestCategoryCatalog)

      set({
        forestViews: resolvedForestViews,
        projects,
        activeProjectId,
        tasks,
        activeLeafTasks,
        activeLeafDockCards: resolvedActiveLeafDockCards,
        edgeProgressIsland,
        closedTaskArchive: resolvedClosedTaskArchive,
        selectedTaskDetail,
        recentEventViews,
        worktreeListItems,
      })
    } finally {
      set({ isLoading: false })
    }
  },
  loadProjectData: async (projectId) => {
    set({ isLoading: true })
    try {
      const { tasks, activeLeafTasks, recentEvents } = await refreshWorkspace(projectId)
      const selectedTaskId = useUIStore.getState().selectedTaskId
      const selectedTaskDetail = selectedTaskId ? await getTaskDetailView(selectedTaskId) : null

      set({ tasks, activeLeafTasks, recentEvents, selectedTaskDetail })
    } finally {
      set({ isLoading: false })
    }
  },
  loadWorktreeListItems: async () => {
    const activeProjectId = useUIStore.getState().activeProjectId
    const worktreeListItems = await getWorktreeListItems(activeProjectId)
    set({ worktreeListItems })
  },
  loadTaskDetail: async (taskId) => {
    const selectedTaskDetail = await getTaskDetailView(taskId)
    set({ selectedTaskDetail })
  },
  createRootTask: async (input) => {
    const task = await createTask(input)
    await get().loadForestView()
    return task
  },
  createWorktree: async (input) => {
    try {
      const result = await createWorktreeService(input)
      await get().loadForestView()
      useUIStore.getState().setActiveProject(result.project.id)
      useUIStore.getState().expandProject(result.project.id)
      set({ activeProjectId: result.project.id, selectedTaskDetail: null })
      useUIStore.getState().showToast('Worktree created.')
      return result
    } catch (error) {
      useUIStore.getState().showToast('Failed to create worktree. Please try again.')
      throw error
    }
  },
  hideWorktree: async (projectId) => {
    try {
      const project = await hideWorktreeService(projectId)
      clearSelectionIfCurrentWorktree(projectId)
      await get().loadForestView()
      await get().loadWorktreeListItems()
      useUIStore.getState().showToast('Worktree hidden.')
      return project
    } catch (error) {
      useUIStore.getState().showToast('Failed to hide worktree. Please try again.')
      throw error
    }
  },
  unhideWorktree: async (projectId) => {
    try {
      const project = await unhideWorktreeService(projectId)
      await get().loadForestView()
      await get().loadWorktreeListItems()
      useUIStore.getState().showToast('Worktree restored.')
      return project
    } catch (error) {
      useUIStore.getState().showToast('Failed to restore worktree. Please try again.')
      throw error
    }
  },
  deleteWorktree: async (projectId) => {
    try {
      const project = await deleteWorktreeService(projectId)
      clearSelectionIfCurrentWorktree(projectId)
      await get().loadForestView()
      await get().loadWorktreeListItems()
      useUIStore.getState().showToast('Worktree deleted.')
      return project
    } catch (error) {
      useUIStore.getState().showToast('Failed to delete worktree. Please try again.')
      throw error
    }
  },  splitTask: async (input) => {
    const previousCards = get().activeLeafDockCards
    const result = await deriveChildTasks(input)
    const childTaskIds = result.childTasks.map((task) => task.id)
    const childTaskIdSet = new Set(childTaskIds)
    const nextActiveLeafOrder = [
      ...childTaskIds,
      ...previousCards
        .map((card) => card.taskId)
        .filter((taskId) => taskId !== input.parentId && !childTaskIdSet.has(taskId)),
    ]
    const priorityByTaskId = calculateTaskPriorities(nextActiveLeafOrder)

    try {
      await batchUpdateTaskPriorities(
        nextActiveLeafOrder.map((taskId) => ({
          taskId,
          priority: priorityByTaskId.get(taskId) ?? 'P3',
        })),
      )
    } catch (error) {
      useUIStore.getState().showToast('Failed to refresh priorities after split. Please reorder manually.')
      await get().loadForestView()
      await get().loadTaskDetail(result.parentTask.id)
      throw error
    }

    await get().loadForestView()
    await get().loadTaskDetail(result.parentTask.id)
    return result
  },
  addProgress: async (input) => {
    const progressEntry = await addProgress(input)
    await get().loadForestView()
    await get().loadTaskDetail(input.taskId)
    return progressEntry
  },
  closeTask: async (taskId) => {
    const result = await closeTask({ taskId, actor: { type: 'user' } })
    await get().loadForestView()
    await get().loadTaskDetail(result.closedTask.id)

    const autoClosedCount = result.autoClosedAncestors.length
    useUIStore.getState().showToast(
      autoClosedCount === 0
        ? 'Task closed.'
        : `Task closed. ${autoClosedCount} ancestor task${autoClosedCount === 1 ? '' : 's'} auto-closed.`,
    )
  },
  reopenTask: async (taskId) => {
    const task = await reopenTaskService({ taskId, actor: { type: 'user' } })
    await get().loadForestView()
    await get().loadTaskDetail(task.id)
    useUIStore.getState().showToast('Task reopened.')
  },
  reorderActiveTasks: async (newOrder) => {
    const previousCards = get().activeLeafDockCards
    const cardByTaskId = new Map(previousCards.map((card) => [card.taskId, card]))

    if (newOrder.length !== previousCards.length || newOrder.some((taskId) => !cardByTaskId.has(taskId))) {
      return
    }

    const priorityByTaskId = calculateTaskPriorities(newOrder)
    const nextCards = newOrder.map((taskId) => ({
      ...cardByTaskId.get(taskId)!,
      priority: priorityByTaskId.get(taskId) ?? 'P3',
    }))
    const updates = nextCards.map((card) => ({
      taskId: card.taskId,
      priority: card.priority,
    }))

    set((state) => ({
      activeLeafDockCards: nextCards,
      activeLeafTasks: state.activeLeafTasks.map((task) => {
        const priority = priorityByTaskId.get(task.id)
        return priority ? { ...task, priority } : task
      }),
      tasks: state.tasks.map((task) => {
        const priority = priorityByTaskId.get(task.id)
        return priority ? { ...task, priority } : task
      }),
    }))

    try {
      await batchUpdateTaskPriorities(updates)
    } catch (error) {
      set({ activeLeafDockCards: previousCards })
      useUIStore.getState().showToast('Failed to reorder priorities. Please try again.')
      throw error
    }
  },
  updateTaskMeta: async (input) => {
    const task = await updateTask({
      ...input,
      actor: { type: 'user' },
    })
    await get().loadForestView()
    await get().loadTaskDetail(task.id)
    return task
  },
  updateProjectMeta: async (input) => {
    const project = await updateProject(input)
    await get().loadForestView()
    return project
  },
  selectTaskAndLoad: async (taskId) => {
    const task = get().tasks.find((item) => item.id === taskId)
    if (task) {
      useUIStore.getState().setActiveProject(task.projectId)
    }
    useUIStore.getState().selectTask(taskId)
    await get().loadTaskDetail(taskId)
  },
  saveTaskLabelTypes: async (inputs) => {
    const taskCategoryCatalog = await saveTaskLabelTypesService(inputs)
    set((state) => ({
      taskCategoryCatalog,
      taskCategoryCatalogLoaded: true,
      forestViews: remapForestCategories(state.forestViews, taskCategoryCatalog),
      activeLeafDockCards: remapActiveLeafCategories(
        state.activeLeafDockCards,
        taskCategoryCatalog,
        state.tasks,
      ),
      closedTaskArchive: remapClosedArchiveCategories(state.closedTaskArchive, taskCategoryCatalog),
    }))
    useUIStore.getState().showToast('Task labels updated.')
    return taskCategoryCatalog
  },
  resetTaskLabelTypes: async () => {
    const taskCategoryCatalog = await resetTaskLabelTypesService()
    set((state) => ({
      taskCategoryCatalog,
      taskCategoryCatalogLoaded: true,
      forestViews: remapForestCategories(state.forestViews, taskCategoryCatalog),
      activeLeafDockCards: remapActiveLeafCategories(
        state.activeLeafDockCards,
        taskCategoryCatalog,
        state.tasks,
      ),
      closedTaskArchive: remapClosedArchiveCategories(state.closedTaskArchive, taskCategoryCatalog),
    }))
    useUIStore.getState().showToast('Task labels reset to defaults.')
    return taskCategoryCatalog
  },
}))
