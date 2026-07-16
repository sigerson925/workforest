import type { AgentProfile } from './agent'
import type { ProgressEntry } from './progress'
import type { Task, TaskPriority } from './task'
import type { TaskCategoryId } from './task-category'
import type { TaskDueDate, TaskDueDateTone } from './task-due-date'
import type { TaskEvent } from './event'
import type { Project } from './project'
import type { ID, ISODateTime } from './types'

export type TaskCategoryDisplayMeta = {
  id: TaskCategoryId
  label: string
  className: string
  color?: string
  textColor?: string
  onAccentColor?: string
  backgroundColor?: string
  borderColor?: string
}

export type TaskTreeNodeView = {
  task: Task
  children: TaskTreeNodeView[]
  depth: number
  isExpanded: boolean
  isSelected: boolean
  childrenProgress: {
    total: number
    closed: number
  }
  isLeaf: boolean
  isActiveLeaf: boolean
}

export type ActiveLeafTaskView = {
  task: Task
  path: Task[]
  pathText: string
  ownerLabel: string
  priorityLabel: string
  latestProgress?: ProgressEntry
  latestProgressSummary: string
  updatedLabel: string
  actions: {
    canAddProgress: boolean
    canSplitTask: boolean
    canClose: boolean
  }
}

export type TaskDetailView = {
  task: Task
  path: Task[]
  children: Task[]
  progressEntries: ProgressEntry[]
  events: TaskEvent[]
  childrenProgress: {
    total: number
    closed: number
  }
  isLeaf: boolean
  isActiveLeaf: boolean
  permissions: {
    canAddProgress: boolean
    canCreateChild: boolean
    canClose: boolean
    canReopen: boolean
    canEdit: boolean
  }
  closeDisabledReason?: string
}

export type AgentDockItemView = {
  agent: AgentProfile
  activeLeafTaskCount: number
  wipLimit: number
  isOverLimit: boolean
  latestTaskUpdatedAt?: ISODateTime
}

// --- Forest View Types ---

export type EnhancedTaskTreeNodeView = {
  task: Task
  children: EnhancedTaskTreeNodeView[]
  depth: number
  isExpanded: boolean
  isSelected: boolean
  // UI-specific computed properties
  nodeType: 'intermediate' | 'active_leaf' | 'closed'
  category?: TaskCategoryDisplayMeta
  latestProgressSummary: string | null
  latestProgressRound: number | null
  progressEntryCount: number
  updatedAtRelative: string
  hasActivePath: boolean
}

export type ProjectForestView = {
  project: Project
  category?: TaskCategoryDisplayMeta
  children: EnhancedTaskTreeNodeView[]
  statistics: {
    activeCount: number
    closedCount: number
    totalCount: number
    isSettled: boolean
    summaryStr: string
  }
}

export type ProjectDetailView = {
  project: Project
  category?: TaskCategoryDisplayMeta
  children: Task[]
  statistics: ProjectForestView['statistics']
}

export type ActiveLeafDockCard = {
  taskId: ID
  projectId: ID
  projectName: string
  taskTitle: string
  category?: TaskCategoryDisplayMeta
  priority: TaskPriority
  latestProgressSummary: string | null
  progressEntryCount: number
  dueDate?: TaskDueDate
  dueDateLabel: string
  dueDateTone: TaskDueDateTone
  updatedAt: ISODateTime
  updatedAtLabel: string
  updatedAtRelative: string
  searchableText: string
}

export type ClosedTaskArchiveNode = {
  taskId: ID
  projectId: ID
  projectName: string
  taskTitle: string
  category?: TaskCategoryDisplayMeta
  dueDate?: TaskDueDate
  dueDateLabel: string
  dueDateTone: TaskDueDateTone
  progressEntryCount: number
  closedAt: ISODateTime
  closedAtLabel: string
  depth: number
  searchableText: string
  children: ClosedTaskArchiveNode[]
}

export type ClosedTaskArchiveView = {
  closedCount: number
  roots: ClosedTaskArchiveNode[]
}

export type RecentEventView = {
  eventId: ID
  projectId: ID
  taskId: ID
  type: string
  displayText: string
  dotStyle: 'created' | 'progress' | 'closed' | 'default'
  createdAt: ISODateTime
  createdAtRelative: string
}

export type WorktreeListItemView = {
  projectId: ID
  name: string
  recentActivityAt: ISODateTime
  isHidden: boolean
  isCurrent: boolean
}

export type EdgeProgressIslandView = {
  closedCount: number
  totalCount: number
  completionPercent: number
  topTask: {
    taskId: ID
    taskTitle: string
    dueDateLabel: string
  } | null
}
