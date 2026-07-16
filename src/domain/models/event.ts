import type { ID, ISODateTime } from './types'
import type { ActorType } from './progress'

export type TaskEventType =
  | 'TASK_CREATED'
  | 'TASK_DERIVED_CHILD'
  | 'PROGRESS_ADDED'
  | 'TASK_CLOSED'
  | 'TASK_AUTO_CLOSED_BY_CHILDREN'
  | 'TASK_REOPENED'
  | 'TASK_OWNER_CHANGED'
  | 'TASK_PRIORITY_CHANGED'
  | 'TASK_CATEGORY_CHANGED'
  | 'TASK_DUE_DATE_CHANGED'
  | 'TASK_TITLE_CHANGED'
  | 'TASK_DESCRIPTION_CHANGED'

export type TaskEvent = {
  id: ID
  projectId: ID
  taskId: ID
  type: TaskEventType
  payload?: Record<string, unknown>
  createdBy: ActorType
  createdAt: ISODateTime
}
