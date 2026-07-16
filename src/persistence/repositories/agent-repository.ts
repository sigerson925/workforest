import type { AgentProfile, ID } from '../../domain/models'
import { db } from '../db'

export class AgentRepository {
  async create(agent: AgentProfile): Promise<AgentProfile> {
    await db.agents.add(agent)
    return agent
  }

  async update(agent: AgentProfile): Promise<AgentProfile> {
    await db.agents.put(agent)
    return agent
  }

  async getById(agentId: ID): Promise<AgentProfile | undefined> {
    return db.agents.get(agentId)
  }

  async list(): Promise<AgentProfile[]> {
    return db.agents.orderBy('updatedAt').reverse().toArray()
  }

  async delete(agentId: ID): Promise<void> {
    await db.agents.delete(agentId)
  }

  async getAll(): Promise<AgentProfile[]> {
    return db.agents.toArray()
  }
}
