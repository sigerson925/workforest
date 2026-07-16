import type { ID, ISODateTime } from './types'
import type { TaskCategoryId } from './task-category'
import type { TaskDueDate } from './task-due-date'
import type { TaskPriority } from './task'

export type Project = {
  id: ID
  name: string
  description?: string
  categoryId?: TaskCategoryId
  dueDate?: TaskDueDate
  priority?: TaskPriority
  closedAt?: ISODateTime
  hiddenAt?: ISODateTime
  createdAt: ISODateTime
  updatedAt: ISODateTime
}
