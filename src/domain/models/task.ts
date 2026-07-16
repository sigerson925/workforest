import type { ID, ISODateTime } from './types'
import type { TaskCategoryId } from './task-category'
import type { TaskDueDate } from './task-due-date'

export type TaskStatus = 'in_progress' | 'closed'
export type TaskPriority = 'P0' | 'P1' | 'P2' | 'P3'
export type OwnerType = 'user' | 'agent'

export type Task = {
  id: ID
  projectId: ID
  parentId: ID | null

  title: string
  description?: string
  categoryId?: TaskCategoryId
  dueDate?: TaskDueDate

  status: TaskStatus

  ownerType?: OwnerType
  ownerId?: ID
  ownerName?: string

  priority: TaskPriority
  isProjectRoot?: boolean

  createdAt: ISODateTime
  updatedAt: ISODateTime
  closedAt?: ISODateTime
}
