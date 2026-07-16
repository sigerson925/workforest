import type { TaskLabelTypePreference } from '../../domain/models'
import { db } from '../db'

export class TaskLabelTypeRepository {
  async getAll(): Promise<TaskLabelTypePreference[]> {
    return db.taskLabelTypePreferences.toArray()
  }

  async replaceAll(preferences: TaskLabelTypePreference[]): Promise<void> {
    await db.transaction('rw', db.taskLabelTypePreferences, async () => {
      await db.taskLabelTypePreferences.clear()
      await db.taskLabelTypePreferences.bulkPut(preferences)
    })
  }
}
