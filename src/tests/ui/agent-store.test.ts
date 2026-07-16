import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAgentStore } from '../../store/agent-store'

const mocks = vi.hoisted(() => ({
  getAgentDockItems: vi.fn(),
  listAgents: vi.fn(),
  updateAgent: vi.fn(),
}))

vi.mock('../../domain/services/agent-service', () => ({
  getAgentDockItems: mocks.getAgentDockItems,
  listAgents: mocks.listAgents,
  updateAgent: mocks.updateAgent,
}))

describe('agent store', () => {
  beforeEach(() => {
    mocks.getAgentDockItems.mockReset()
    mocks.listAgents.mockReset()
    mocks.updateAgent.mockReset()
    useAgentStore.setState({
      agents: [],
      dockItems: [],
    })
  })

  it('persists agent edits and refreshes the agent list', async () => {
    mocks.updateAgent.mockResolvedValue({
      id: 'default-gemini',
      name: 'Gemini Studio',
      role: 'Research',
      description: 'Updated.',
      wipLimit: 3,
      avatarColor: '#14b8a6',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T01:00:00.000Z',
    })
    mocks.listAgents.mockResolvedValue([
      {
        id: 'default-gemini',
        name: 'Gemini Studio',
        role: 'Research',
        description: 'Updated.',
        wipLimit: 3,
        avatarColor: '#14b8a6',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T01:00:00.000Z',
      },
    ])

    await useAgentStore.getState().updateAgent({
      agentId: 'default-gemini',
      name: 'Gemini Studio',
      description: 'Updated.',
      avatarColor: '#14b8a6',
    })

    expect(mocks.updateAgent).toHaveBeenCalledWith({
      agentId: 'default-gemini',
      name: 'Gemini Studio',
      description: 'Updated.',
      avatarColor: '#14b8a6',
    })
    expect(useAgentStore.getState().agents).toEqual([
      expect.objectContaining({
        name: 'Gemini Studio',
        avatarColor: '#14b8a6',
      }),
    ])
  })
})
