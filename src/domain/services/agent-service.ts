import type { AgentDockItemView, AgentProfile, ID } from '../models'
import { DomainError } from '../errors'
import { AgentRepository, TaskRepository } from '../../persistence/repositories'
import { getActiveLeafTasksFromList } from '../logic'
import {
  DEFAULT_AGENT_PROFILES,
  generateFallbackColor,
  isValidAvatarColor,
} from '../logic/agent-identity'

export { DEFAULT_AGENT_PROFILES } from '../logic/agent-identity'

export type CreateAgentInput = {
  name: string
  role?: string
  description?: string
  wipLimit?: number
  avatarColor?: string
}

export type UpdateAgentInput = {
  agentId: ID
  name?: string
  role?: string
  description?: string
  wipLimit?: number
  avatarColor?: string
}

export type GetAgentDockItemsInput = {
  projectId: ID
}

const agentRepository = new AgentRepository()
const taskRepository = new TaskRepository()

function now(): string {
  return new Date().toISOString()
}

function normalizeName(name: string): string {
  const normalized = name.trim()

  if (!normalized) {
    throw new DomainError('AGENT_NOT_FOUND', 'Agent name is required')
  }

  return normalized
}

function normalizeWipLimit(limit?: number): number {
  const normalized = limit ?? 3

  if (!Number.isInteger(normalized) || normalized < 0) {
    throw new DomainError('INVALID_WIP_LIMIT', 'WIP limit must be a non-negative integer')
  }

  return normalized
}

function normalizeAvatarColor(color?: string): string | undefined {
  if (color === undefined) return undefined
  const normalized = color.trim()

  if (!isValidAvatarColor(normalized)) {
    throw new DomainError('INVALID_AGENT_COLOR', 'Agent color must be a hex color', {
      avatarColor: color,
    })
  }

  return normalized
}

export async function createAgent(input: CreateAgentInput): Promise<AgentProfile> {
  const timestamp = now()
  const name = normalizeName(input.name)

  const agent: AgentProfile = {
    id: crypto.randomUUID(),
    name,
    role: input.role,
    description: input.description,
    wipLimit: normalizeWipLimit(input.wipLimit),
    avatarColor: normalizeAvatarColor(input.avatarColor) || generateFallbackColor(name),
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  return agentRepository.create(agent)
}

export async function updateAgent(input: UpdateAgentInput): Promise<AgentProfile> {
  const agent = await agentRepository.getById(input.agentId)

  if (!agent) {
    throw new DomainError('AGENT_NOT_FOUND', 'Agent not found', {
      agentId: input.agentId,
    })
  }

  const updatedAgent: AgentProfile = {
    ...agent,
    name: input.name === undefined ? agent.name : normalizeName(input.name),
    role: input.role ?? agent.role,
    description: input.description ?? agent.description,
    wipLimit:
      input.wipLimit === undefined ? agent.wipLimit : normalizeWipLimit(input.wipLimit),
    avatarColor:
      input.avatarColor === undefined ? agent.avatarColor : normalizeAvatarColor(input.avatarColor)!,
    updatedAt: now(),
  }

  return agentRepository.update(updatedAgent)
}

export async function ensureDefaultAgents(): Promise<AgentProfile[]> {
  const agents = await agentRepository.list()
  const existingAgentIds = new Set(agents.map((agent) => agent.id))
  const timestamp = now()
  const createdAgents: AgentProfile[] = []

  for (const defaultAgent of DEFAULT_AGENT_PROFILES) {
    if (existingAgentIds.has(defaultAgent.id)) continue

    const agent: AgentProfile = {
      ...defaultAgent,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    createdAgents.push(await agentRepository.create(agent))
  }

  return createdAgents
}

export async function listAgents(): Promise<AgentProfile[]> {
  return agentRepository.list()
}

export async function getAgentDockItems(
  input: GetAgentDockItemsInput,
): Promise<AgentDockItemView[]> {
  const [agents, projectTasks] = await Promise.all([
    agentRepository.list(),
    taskRepository.getByProjectId(input.projectId),
  ])

  const activeLeaves = getActiveLeafTasksFromList(projectTasks)

  return agents.map((agent) => {
    const assignedLeaves = activeLeaves.filter((task) => task.ownerId === agent.id)
    const latestUpdatedAt = assignedLeaves
      .map((task) => task.updatedAt)
      .sort((a, b) => b.localeCompare(a))[0]

    return {
      agent,
      activeLeafTaskCount: assignedLeaves.length,
      wipLimit: agent.wipLimit,
      isOverLimit: assignedLeaves.length > agent.wipLimit,
      latestTaskUpdatedAt: latestUpdatedAt,
    }
  })
}
