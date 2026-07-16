import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_TASK_LABEL_TYPES } from '../../domain/models'

const mocks = vi.hoisted(() => ({
  getAll: vi.fn(),
  replaceAll: vi.fn(),
}))

vi.mock('../../persistence/repositories', () => ({
  TaskLabelTypeRepository: vi.fn(function TaskLabelTypeRepository() {
    return {
      getAll: mocks.getAll,
      replaceAll: mocks.replaceAll,
    }
  }),
}))

import {
  listTaskLabelTypes,
  resetTaskLabelTypes,
  saveTaskLabelTypes,
} from '../../domain/services/task-label-type-service'

describe('task label type service', () => {
  beforeEach(() => {
    mocks.getAll.mockReset()
    mocks.replaceAll.mockReset()
    mocks.replaceAll.mockResolvedValue(undefined)
  })

  it('preserves valid saved rows while seeding missing defaults', async () => {
    mocks.getAll.mockResolvedValue([
      {
        id: 'bug',
        label: 'Defect',
        color: '#123456',
        updatedAt: '2026-07-16T00:00:00.000Z',
      },
    ])

    const catalog = await listTaskLabelTypes()

    expect(catalog).toHaveLength(6)
    expect(catalog[0]).toMatchObject({ id: 'bug', label: 'Defect', color: '#123456' })
    expect(catalog[1]).toMatchObject({ id: 'feature', label: 'Feature', color: '#007aff' })
    expect(mocks.replaceAll).toHaveBeenCalledTimes(1)
    expect(mocks.replaceAll).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: 'bug', label: 'Defect', color: '#123456' }),
        expect.objectContaining({ id: 'feature', label: 'Feature', color: '#007aff' }),
      ]),
    )
  })

  it('normalizes and atomically writes one complete valid catalog', async () => {
    const inputs = DEFAULT_TASK_LABEL_TYPES.map((labelType) =>
      labelType.id === 'bug'
        ? { ...labelType, label: '  Defect  ', color: '#AABBCC' }
        : { ...labelType },
    ).reverse()

    const catalog = await saveTaskLabelTypes(inputs)

    expect(catalog[0]).toMatchObject({ id: 'bug', label: 'Defect', color: '#aabbcc' })
    expect(mocks.replaceAll).toHaveBeenCalledTimes(1)
    const saved = mocks.replaceAll.mock.calls[0][0]
    expect(saved).toHaveLength(6)
    expect(saved[0]).toMatchObject({ id: 'bug', label: 'Defect', color: '#aabbcc' })
    expect(saved.every((preference: { updatedAt?: string }) => preference.updatedAt)).toBe(true)
  })

  it('rejects an invalid catalog before persistence', async () => {
    const inputs = DEFAULT_TASK_LABEL_TYPES.map((labelType) => ({ ...labelType }))
    inputs[0].label = ' feature '

    await expect(saveTaskLabelTypes(inputs)).rejects.toMatchObject({
      code: 'INVALID_TASK_LABEL_TYPES',
    })
    expect(mocks.replaceAll).not.toHaveBeenCalled()
  })

  it('restores and persists every built-in default', async () => {
    const catalog = await resetTaskLabelTypes()

    expect(catalog.map(({ id, label, color }) => ({ id, label, color }))).toEqual(DEFAULT_TASK_LABEL_TYPES)
    expect(mocks.replaceAll).toHaveBeenCalledTimes(1)
    expect(mocks.replaceAll.mock.calls[0][0]).toEqual(
      DEFAULT_TASK_LABEL_TYPES.map((labelType) => expect.objectContaining(labelType)),
    )
  })
})
