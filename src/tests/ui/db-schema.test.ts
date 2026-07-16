import { describe, expect, it } from 'vitest'
import { AgentWorkTreeDB } from '../../persistence/db'

describe('Dexie schema', () => {
  it('contains the latest task and project indexes', () => {
    const testDb = new AgentWorkTreeDB()

    expect(testDb.verno).toBe(8)
    expect(testDb.tasks.schema.idxByName.categoryId).toBeTruthy()
    expect(testDb.tasks.schema.idxByName.dueDate).toBeTruthy()
    expect(testDb.projects.schema.idxByName.hiddenAt).toBeTruthy()

    testDb.close()
  })

  it('stores task label preferences in a version 8 primary-key table', () => {
    const testDb = new AgentWorkTreeDB()

    expect(testDb.tables.map((table) => table.name)).toContain('taskLabelTypePreferences')
    expect(testDb.taskLabelTypePreferences.schema.primKey.name).toBe('id')
    expect(testDb.taskLabelTypePreferences.schema.indexes).toHaveLength(0)

    testDb.close()
  })
})
