export type DomainErrorCode =
  | 'PROJECT_NOT_FOUND'
  | 'TASK_NOT_FOUND'
  | 'AGENT_NOT_FOUND'
  | 'EMPTY_PROJECT_NAME'
  | 'EMPTY_WORKTREE_NAME'
  | 'EMPTY_TASK_TITLE'
  | 'EMPTY_PROGRESS_CONTENT'
  | 'PARENT_TASK_CLOSED'
  | 'TASK_HAS_OPEN_CHILDREN'
  | 'CLOSED_TASK_CANNOT_ADD_PROGRESS'
  | 'INVALID_TASK_STATUS'
  | 'INVALID_TASK_PRIORITY'
  | 'INVALID_TASK_CATEGORY'
  | 'INVALID_TASK_LABEL_TYPES'
  | 'INVALID_TASK_DUE_DATE'
  | 'INVALID_WIP_LIMIT'
  | 'INVALID_AGENT_COLOR'

export class DomainError extends Error {
  constructor(
    public code: DomainErrorCode,
    message: string,
    public payload?: Record<string, unknown>,
  ) {
    super(message)
    this.name = 'DomainError'
  }
}
