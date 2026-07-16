import type { ID, ISODateTime } from './types'

export type ActorType = 'user' | 'agent' | 'system'

export type EvidenceRef = {
  id: ID
  type: 'text' | 'url' | 'file' | 'image' | 'log' | 'diff'
  title?: string
  value: string
  createdAt: ISODateTime
}

export type ProgressEntry = {
  id: ID
  taskId: ID
  roundIndex: number
  actorType: ActorType
  actorName?: string
  content: string
  summary?: string
  evidence?: EvidenceRef[]
  createdAt: ISODateTime
}
