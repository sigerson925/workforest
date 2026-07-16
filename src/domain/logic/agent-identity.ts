import type { AgentProfile, ID, Task } from '../models'

export type DefaultAgentProfileSeed = Omit<AgentProfile, 'createdAt' | 'updatedAt'>

export const DEFAULT_AGENT_PROFILES: DefaultAgentProfileSeed[] = [
  {
    id: 'default-codex',
    name: 'Codex',
    role: 'Implementation',
    description: 'Code changes, tests, and repository-aware task execution.',
    wipLimit: 3,
    avatarColor: '#0d8a6a',
  },
  {
    id: 'default-gemini',
    name: 'Gemini',
    role: 'Research',
    description: 'Broad context gathering, comparison, and alternative analysis.',
    wipLimit: 3,
    avatarColor: '#2563eb',
  },
  {
    id: 'default-claude-code',
    name: 'Claude Code',
    role: 'Refactor',
    description: 'Large codebase editing, cleanup, and implementation review.',
    wipLimit: 3,
    avatarColor: '#7c3aed',
  },
]

export const LEGACY_BUILT_IN_AGENT_ID_MAP: Record<string, ID> = {
  'builtin-codex': 'default-codex',
  'builtin-gemini': 'default-gemini',
  'builtin-claude-code': 'default-claude-code',
}

export type AgentIdentity = {
  id?: ID
  name: string
  initial: string
  color: string
  isFallback: boolean
  isUnassigned: boolean
}

export function generateFallbackColor(name: string): string {
  const colors = ['#0d8a6a', '#6757e8', '#d97706', '#dc4c3e', '#2563eb', '#7c3aed']
  let hash = 0
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

export function isValidAvatarColor(color: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(color)
}

export function normalizeAgentId(agentId?: ID | null): ID | undefined {
  if (!agentId) return undefined
  return LEGACY_BUILT_IN_AGENT_ID_MAP[agentId] ?? agentId
}

export function resolveAgentIdentity(
  task: Pick<Task, 'ownerId' | 'ownerName'>,
  agentMap: Map<ID, AgentProfile>,
): AgentIdentity {
  const normalizedOwnerId = normalizeAgentId(task.ownerId)
  const agent = normalizedOwnerId ? agentMap.get(normalizedOwnerId) : undefined

  if (agent) {
    return {
      id: agent.id,
      name: agent.name,
      initial: agent.name.charAt(0).toUpperCase(),
      color: isValidAvatarColor(agent.avatarColor) ? agent.avatarColor : generateFallbackColor(agent.name),
      isFallback: false,
      isUnassigned: false,
    }
  }

  if (task.ownerName) {
    return {
      id: normalizedOwnerId,
      name: task.ownerName,
      initial: task.ownerName.charAt(0).toUpperCase(),
      color: generateFallbackColor(task.ownerName),
      isFallback: true,
      isUnassigned: false,
    }
  }

  return {
    name: 'Unassigned',
    initial: 'U',
    color: '#9aa4b2',
    isFallback: true,
    isUnassigned: true,
  }
}
