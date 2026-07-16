import { create } from 'zustand'
import type { AgentDockItemView, AgentProfile, ID } from '../domain/models'
import { getAgentDockItems, listAgents, updateAgent } from '../domain/services/agent-service'

type AgentStoreState = {
  agents: AgentProfile[]
  dockItems: AgentDockItemView[]
  loadAgents: () => Promise<void>
  loadDockItems: (projectId: ID) => Promise<void>
  updateAgent: (input: Parameters<typeof updateAgent>[0]) => Promise<AgentProfile>
}

export const useAgentStore = create<AgentStoreState>((set) => ({
  agents: [],
  dockItems: [],
  loadAgents: async () => {
    const agents = await listAgents()
    set({ agents })
  },
  loadDockItems: async (projectId) => {
    const dockItems = await getAgentDockItems({ projectId })
    set({ dockItems })
  },
  updateAgent: async (input) => {
    const agent = await updateAgent(input)
    const agents = await listAgents()
    set({ agents })
    return agent
  },
}))
