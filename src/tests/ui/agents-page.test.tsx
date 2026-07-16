import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

type MockAgentState = {
  agents: Array<{
    id: string
    name: string
    role?: string
    description?: string
    wipLimit: number
    avatarColor: string
    createdAt: string
    updatedAt: string
  }>
  updateAgent: (input: unknown) => Promise<unknown>
}
type MockTaskState = {
  loadForestView: () => Promise<void>
}
type MockUIState = {
  activeProjectId: string | null
  selectedAgentId: string | null
}

const mocks = vi.hoisted(() => ({
  agentState: {
    agents: [
      {
        id: 'default-gemini',
        name: 'Gemini',
        role: 'Research',
        description: 'Broad context gathering.',
        wipLimit: 3,
        avatarColor: '#2563eb',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'review-agent',
        name: 'Review Agent',
        role: 'Validation',
        description: 'Checks task quality.',
        wipLimit: 2,
        avatarColor: '#6757e8',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    updateAgent: vi.fn(),
  },
  taskState: {
    loadForestView: vi.fn(),
  },
  uiState: {
    activeProjectId: 'project-1',
    selectedAgentId: 'review-agent',
  },
}))

vi.mock('../../store/agent-store', () => ({
  useAgentStore: (selector: (state: MockAgentState) => unknown) => selector(mocks.agentState),
}))

vi.mock('../../store/task-store', () => ({
  useTaskStore: (selector: (state: MockTaskState) => unknown) => selector(mocks.taskState),
}))

vi.mock('../../store/ui-store', () => ({
  useUIStore: (selector: (state: MockUIState) => unknown) => selector(mocks.uiState),
}))

import { AgentsPage } from '../../components/AgentsPage'

describe('AgentsPage', () => {
  it('is hidden from the frontend surface', () => {
    const markup = renderToStaticMarkup(<AgentsPage />)

    expect(markup).toBe('')
  })
})
