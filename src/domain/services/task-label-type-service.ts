import type {
  TaskCategoryMeta,
  TaskLabelTypeInput,
  TaskLabelTypePreference,
} from '../models'
import {
  DEFAULT_TASK_LABEL_TYPES,
  TASK_CATEGORY_IDS,
  isTaskCategoryId,
  isTaskLabelColor,
  normalizeTaskLabelTypeInputs,
  resolveTaskCategoryCatalog,
} from '../models'
import { TaskLabelTypeRepository } from '../../persistence/repositories'

const taskLabelTypeRepository = new TaskLabelTypeRepository()

function now(): string {
  return new Date().toISOString()
}

function createPreferences(
  inputs: readonly TaskLabelTypeInput[],
  timestamp = now(),
): TaskLabelTypePreference[] {
  return inputs.map((input) => ({ ...input, updatedAt: timestamp }))
}

function mergeStoredPreferences(
  preferences: readonly TaskLabelTypePreference[],
): TaskLabelTypeInput[] {
  const storedById = new Map(
    preferences
      .filter((preference) => (
        isTaskCategoryId(preference.id) &&
        typeof preference.label === 'string' &&
        preference.label.trim().length > 0 &&
        preference.label.trim().length <= 32 &&
        typeof preference.color === 'string' &&
        isTaskLabelColor(preference.color)
      ))
      .map((preference) => [preference.id, preference]),
  )

  const merged = DEFAULT_TASK_LABEL_TYPES.map((defaultType) => {
    const stored = storedById.get(defaultType.id)
    return stored
      ? { id: stored.id, label: stored.label, color: stored.color }
      : { ...defaultType }
  })

  try {
    return normalizeTaskLabelTypeInputs(merged)
  } catch {
    return DEFAULT_TASK_LABEL_TYPES.map((defaultType) => ({ ...defaultType }))
  }
}

function preferencesMatchInputs(
  preferences: readonly TaskLabelTypePreference[],
  inputs: readonly TaskLabelTypeInput[],
): boolean {
  if (preferences.length !== TASK_CATEGORY_IDS.length) return false

  const preferenceById = new Map(preferences.map((preference) => [preference.id, preference]))
  return inputs.every((input) => {
    const preference = preferenceById.get(input.id)
    return (
      preference?.label === input.label &&
      typeof preference.color === 'string' &&
      preference.color.toLowerCase() === input.color
    )
  })
}

export async function listTaskLabelTypes(): Promise<TaskCategoryMeta[]> {
  const storedPreferences = await taskLabelTypeRepository.getAll()
  const normalizedInputs = mergeStoredPreferences(storedPreferences)

  if (!preferencesMatchInputs(storedPreferences, normalizedInputs)) {
    await taskLabelTypeRepository.replaceAll(createPreferences(normalizedInputs))
  }

  return resolveTaskCategoryCatalog(normalizedInputs)
}

export async function saveTaskLabelTypes(
  inputs: readonly TaskLabelTypeInput[],
): Promise<TaskCategoryMeta[]> {
  const normalizedInputs = normalizeTaskLabelTypeInputs(inputs)
  await taskLabelTypeRepository.replaceAll(createPreferences(normalizedInputs))
  return resolveTaskCategoryCatalog(normalizedInputs)
}

export async function resetTaskLabelTypes(): Promise<TaskCategoryMeta[]> {
  const defaults = DEFAULT_TASK_LABEL_TYPES.map((defaultType) => ({ ...defaultType }))
  await taskLabelTypeRepository.replaceAll(createPreferences(defaults))
  return resolveTaskCategoryCatalog(defaults)
}
