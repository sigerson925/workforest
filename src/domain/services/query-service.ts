import type {
  ID,
  SortDirection,
  Task,
  TaskDetailView,
  TaskPriority,
  TaskTreeNodeView,
} from '../models'
import { DomainError } from '../errors'
import { getActiveLeafTasksFromList } from '../logic'
import { EventRepository, ProgressRepository, TaskRepository } from '../../persistence/repositories'
import { getChildrenProgress, getTaskPath } from '../logic/task-tree'

export type GetActiveLeafTasksInput = {
  projectId: ID
  filter?: {
    ownerId?: ID
    priority?: TaskPriority
  }
  sort?: {
    field: 'priority' | 'updatedAt'
    direction: SortDirection
  }
}

export type GetWorkTreeViewInput = {
  projectId: ID
  expandedTaskIds?: ID[]
  selectedTaskId?: ID
}

const taskRepository = new TaskRepository()
const progressRepository = new ProgressRepository()
const eventRepository = new EventRepository()

function sortTasks(
  tasks: Task[],
  sort?: { field: 'priority' | 'updatedAt'; direction: SortDirection },
): Task[] {
  if (!sort) return tasks

  const sorted = [...tasks].sort((a, b) => {
    if (sort.field === 'priority') {
      return a.priority.localeCompare(b.priority)
    }

    return a.updatedAt.localeCompare(b.updatedAt)
  })

  return sort.direction === 'desc' ? sorted.reverse() : sorted
}

function buildTreeNodes(
  tasks: Task[],
  parentId: ID | null,
  depth: number,
  expandedTaskIds: Set<ID>,
  selectedTaskId?: ID,
): TaskTreeNodeView[] {
  const children = tasks.filter((task) => task.parentId === parentId)

  return children.map((task) => {
    const nodeChildren = buildTreeNodes(
      tasks,
      task.id,
      depth + 1,
      expandedTaskIds,
      selectedTaskId,
    )

    return {
      task,
      children: nodeChildren,
      depth,
      isExpanded: expandedTaskIds.has(task.id),
      isSelected: selectedTaskId === task.id,
      childrenProgress: getChildrenProgress(task.id, tasks),
      isLeaf: nodeChildren.length === 0,
      isActiveLeaf: task.status === 'in_progress' && nodeChildren.length === 0,
    }
  })
}

export async function getProjectTasks(projectId: ID): Promise<Task[]> {
  const projectTasks = await taskRepository.getByProjectId(projectId)
  return projectTasks.filter((task) => !task.isProjectRoot)
}

export async function getActiveLeafTasks(
  input: GetActiveLeafTasksInput,
): Promise<Task[]> {
  const projectTasks = (await taskRepository.getByProjectId(input.projectId)).filter((task) => !task.isProjectRoot)
  const activeLeaves = getActiveLeafTasksFromList(projectTasks)

  const filtered = activeLeaves.filter((task) => {
    if (input.filter?.ownerId && task.ownerId !== input.filter.ownerId) {
      return false
    }

    if (input.filter?.priority && task.priority !== input.filter.priority) {
      return false
    }

    return true
  })

  return sortTasks(filtered, input.sort)
}

export async function getTaskPathById(taskId: ID): Promise<Task[]> {
  const task = await taskRepository.getById(taskId)

  if (!task) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId })
  }

  if (task.isProjectRoot) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId })
  }

  const projectTasks = (await taskRepository.getByProjectId(task.projectId)).filter((item) => !item.isProjectRoot)
  return getTaskPath(taskId, projectTasks)
}

export async function getTaskDetailView(taskId: ID): Promise<TaskDetailView> {
  const task = await taskRepository.getById(taskId)

  if (!task) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId })
  }

  if (task.isProjectRoot) {
    throw new DomainError('TASK_NOT_FOUND', 'Task not found', { taskId })
  }

  const projectTasks = (await taskRepository.getByProjectId(task.projectId)).filter((item) => !item.isProjectRoot)
  const path = getTaskPath(task.id, projectTasks)
  const children = projectTasks.filter((item) => item.parentId === task.id)
  const progressEntries = await progressRepository.getByTaskId(task.id)
  const events = await eventRepository.getByTaskId(task.id)

  const hasOpenChildren = children.some((child) => child.status === 'in_progress')
  const isLeaf = children.length === 0
  const isActiveLeaf = isLeaf && task.status === 'in_progress'

  return {
    task,
    path,
    children,
    progressEntries,
    events,
    childrenProgress: getChildrenProgress(task.id, projectTasks),
    isLeaf,
    isActiveLeaf,
    permissions: {
      canAddProgress: task.status === 'in_progress',
      canCreateChild: task.status === 'in_progress',
      canClose: task.status === 'in_progress' && !hasOpenChildren,
      canReopen: task.status === 'closed',
      canEdit: true,
    },
    closeDisabledReason:
      task.status === 'in_progress' && hasOpenChildren
        ? '该任务仍有进行中的子任务，不能关闭。请先关闭所有子任务。'
        : undefined,
  }
}

export async function getWorkTreeView(
  input: GetWorkTreeViewInput,
): Promise<TaskTreeNodeView[]> {
  const projectTasks = (await taskRepository.getByProjectId(input.projectId)).filter((task) => !task.isProjectRoot)

  return buildTreeNodes(
    projectTasks,
    null,
    0,
    new Set(input.expandedTaskIds ?? []),
    input.selectedTaskId,
  )
}
