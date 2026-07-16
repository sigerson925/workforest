import type { ID, ProgressEntry } from '../../domain/models'
import { db } from '../db'

export class ProgressRepository {
  async getAll(): Promise<ProgressEntry[]> {
    return db.progressEntries.toArray()
  }

  async create(entry: ProgressEntry): Promise<ProgressEntry> {
    await db.progressEntries.add(entry)
    return entry
  }

  async getByTaskId(taskId: ID): Promise<ProgressEntry[]> {
    return db.progressEntries
      .where('taskId')
      .equals(taskId)
      .sortBy('roundIndex')
  }

  async getLatestByTaskId(taskId: ID): Promise<ProgressEntry | undefined> {
    const items = await db.progressEntries
      .where('taskId')
      .equals(taskId)
      .reverse()
      .sortBy('roundIndex')

    return items[0]
  }

  async getMaxRoundIndex(taskId: ID): Promise<number> {
    const latest = await this.getLatestByTaskId(taskId)
    return latest?.roundIndex ?? 0
  }

  async getLatestByTaskIds(taskIds: ID[]): Promise<Map<ID, ProgressEntry>> {
    const allEntries = await db.progressEntries
      .where('taskId')
      .anyOf(taskIds)
      .toArray()

    // Group by taskId and find latest for each
    const latestMap = new Map<ID, ProgressEntry>()

    for (const entry of allEntries) {
      const existing = latestMap.get(entry.taskId)
      if (!existing || entry.roundIndex > existing.roundIndex) {
        latestMap.set(entry.taskId, entry)
      }
    }

    return latestMap
  }

  async getCountsByTaskIds(taskIds: ID[]): Promise<Map<ID, number>> {
    if (taskIds.length === 0) return new Map()

    const allEntries = await db.progressEntries
      .where('taskId')
      .anyOf(taskIds)
      .toArray()

    const countMap = new Map<ID, number>()

    for (const entry of allEntries) {
      countMap.set(entry.taskId, (countMap.get(entry.taskId) ?? 0) + 1)
    }

    return countMap
  }
}
