import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  createAgent: vi.fn(),
  getAgentById: vi.fn(),
  listAgents: vi.fn(),
  updateAgentRecord: vi.fn(),
  getProjectTasks: vi.fn(),
}))

vi.mock('../../persistence/repositories', () => ({
  AgentRepository: vi.fn(function AgentRepository() {
    return {
      create: mocks.createAgent,
      getById: mocks.getAgentById,
      list: mocks.listAgents,
      update: mocks.updateAgentRecord,
    }
  }),
  TaskRepository: vi.fn(function TaskRepository() {
    return {
      getByProjectId: mocks.getProjectTasks,
    }
  }),
}))

import {
  DEFAULT_AGENT_PROFILES,
  ensureDefaultAgents,
  updateAgent,
} from '../../domain/services/agent-service'

describe('agent service', () => {
  beforeEach(() => {
    mocks.createAgent.mockReset()
    mocks.getAgentById.mockReset()
    mocks.listAgents.mockReset()
    mocks.updateAgentRecord.mockReset()
    mocks.getProjectTasks.mockReset()
  })

  it('creates missing default agents with stable identities', async () => {
    mocks.listAgents.mockResolvedValue([])
    mocks.createAgent.mockImplementation(async (agent) => agent)

    await ensureDefaultAgents()

    expect(mocks.createAgent).toHaveBeenCalledTimes(3)
    expect(mocks.createAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'default-codex',
        name: 'Codex',
        role: 'Implementation',
        avatarColor: expect.stringMatching(/^#[0-9a-f]{6}$/i),
      }),
    )
    expect(mocks.createAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'default-gemini',
        name: 'Gemini',
      }),
    )
    expect(mocks.createAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'default-claude-code',
        name: 'Claude Code',
      }),
    )
  })

  it('does not overwrite customized default agents during seeding', async () => {
    mocks.listAgents.mockResolvedValue([
      {
        ...DEFAULT_AGENT_PROFILES[0],
        name: 'Local Codex',
        description: 'User edited description.',
        avatarColor: '#123456',
      },
      DEFAULT_AGENT_PROFILES[1],
      DEFAULT_AGENT_PROFILES[2],
    ])

    await ensureDefaultAgents()

    expect(mocks.createAgent).not.toHaveBeenCalled()
    expect(mocks.updateAgentRecord).not.toHaveBeenCalled()
  })

  it('updates agent name, description, and avatar color', async () => {
    mocks.getAgentById.mockResolvedValue({
      id: 'default-gemini',
      name: 'Gemini',
      role: 'Research',
      description: 'Original.',
      wipLimit: 3,
      avatarColor: '#2563eb',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })
    mocks.updateAgentRecord.mockImplementation(async (agent) => agent)

    const updated = await updateAgent({
      agentId: 'default-gemini',
      name: 'Gemini Studio',
      description: 'Explores alternatives.',
      avatarColor: '#14b8a6',
    } as Parameters<typeof updateAgent>[0])

    expect(updated).toMatchObject({
      name: 'Gemini Studio',
      description: 'Explores alternatives.',
      avatarColor: '#14b8a6',
    })
    expect(mocks.updateAgentRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        avatarColor: '#14b8a6',
      }),
    )
  })

  it('rejects invalid avatar colors', async () => {
    mocks.getAgentById.mockResolvedValue({
      id: 'default-gemini',
      name: 'Gemini',
      role: 'Research',
      description: 'Original.',
      wipLimit: 3,
      avatarColor: '#2563eb',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })

    await expect(
      updateAgent({
        agentId: 'default-gemini',
        avatarColor: 'blue',
      } as Parameters<typeof updateAgent>[0]),
    ).rejects.toMatchObject({ code: 'INVALID_AGENT_COLOR' })
    expect(mocks.updateAgentRecord).not.toHaveBeenCalled()
  })
})
