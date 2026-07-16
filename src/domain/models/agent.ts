import type { ID, ISODateTime } from './types'

export type AgentProfile = {
  id: ID
  name: string
  role?: string
  description?: string
  wipLimit: number
  avatarColor: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
}
