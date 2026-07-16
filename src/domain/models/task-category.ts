import { DomainError } from '../errors'
import type { ISODateTime } from './types'

export type TaskCategoryId = 'bug' | 'feature' | 'ui_ux' | 'docs' | 'chore' | 'research'

export type TaskLabelTypeInput = {
  id: TaskCategoryId
  label: string
  color: string
}

export type TaskLabelTypePreference = TaskLabelTypeInput & {
  updatedAt: ISODateTime
}

export type TaskCategoryMeta = TaskLabelTypeInput & {
  textColor: string
  onAccentColor: string
  backgroundColor: string
  borderColor: string
  className: string
}

export const TASK_CATEGORY_IDS: TaskCategoryId[] = [
  'bug',
  'feature',
  'ui_ux',
  'docs',
  'chore',
  'research',
]

export const DEFAULT_TASK_LABEL_TYPES: TaskLabelTypeInput[] = [
  { id: 'bug', label: 'Bug', color: '#ff3b30' },
  { id: 'feature', label: 'Feature', color: '#007aff' },
  { id: 'ui_ux', label: 'UI/UX', color: '#6757e8' },
  { id: 'docs', label: 'Docs', color: '#0d8a6a' },
  { id: 'chore', label: 'Chore', color: '#5f6874' },
  { id: 'research', label: 'Research', color: '#d97706' },
]

const DEFAULT_CATEGORY_STYLES: Record<
  TaskCategoryId,
  Pick<TaskCategoryMeta, 'backgroundColor' | 'borderColor' | 'className'>
> = {
  bug: {
    backgroundColor: 'rgba(255, 59, 48, 0.08)',
    borderColor: 'transparent',
    className: 'task-category--bug',
  },
  feature: {
    backgroundColor: 'rgba(0, 122, 255, 0.08)',
    borderColor: 'transparent',
    className: 'task-category--feature',
  },
  ui_ux: {
    backgroundColor: 'rgba(103, 87, 232, 0.10)',
    borderColor: 'transparent',
    className: 'task-category--ui-ux',
  },
  docs: {
    backgroundColor: 'rgba(13, 138, 106, 0.10)',
    borderColor: 'transparent',
    className: 'task-category--docs',
  },
  chore: {
    backgroundColor: '#f0f0f2',
    borderColor: 'rgba(22, 32, 43, 0.10)',
    className: 'task-category--chore',
  },
  research: {
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
    borderColor: 'transparent',
    className: 'task-category--research',
  },
}

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i
const BADGE_BASE_SURFACE_COLOR = '#fafafa'
const DEFAULT_CATEGORY_SURFACE_OPACITY: Record<TaskCategoryId, number> = {
  bug: 0.08,
  feature: 0.08,
  ui_ux: 0.1,
  docs: 0.1,
  chore: 0.1,
  research: 0.12,
}
const categoryIdSet = new Set<TaskCategoryId>(TASK_CATEGORY_IDS)
const defaultTypeById = new Map(DEFAULT_TASK_LABEL_TYPES.map((category) => [category.id, category]))

type RGB = { red: number; green: number; blue: number }

function normalizeHexColor(color: string): string {
  return color.toLowerCase()
}

function parseHexColor(color: string): RGB {
  return {
    red: Number.parseInt(color.slice(1, 3), 16),
    green: Number.parseInt(color.slice(3, 5), 16),
    blue: Number.parseInt(color.slice(5, 7), 16),
  }
}

function toHexColor({ red, green, blue }: RGB): string {
  return `#${[red, green, blue]
    .map((value) => Math.round(value).toString(16).padStart(2, '0'))
    .join('')}`
}

function relativeLuminance(color: string): number {
  const { red, green, blue } = parseHexColor(color)
  const linear = [red, green, blue].map((value) => {
    const channel = value / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })

  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
}

export function getColorContrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first)
  const secondLuminance = relativeLuminance(second)
  const lighter = Math.max(firstLuminance, secondLuminance)
  const darker = Math.min(firstLuminance, secondLuminance)
  return (lighter + 0.05) / (darker + 0.05)
}

function blendColors(foreground: string, background: string, opacity: number): string {
  const foregroundRgb = parseHexColor(foreground)
  const backgroundRgb = parseHexColor(background)
  return toHexColor({
    red: foregroundRgb.red * opacity + backgroundRgb.red * (1 - opacity),
    green: foregroundRgb.green * opacity + backgroundRgb.green * (1 - opacity),
    blue: foregroundRgb.blue * opacity + backgroundRgb.blue * (1 - opacity),
  })
}

export function getTaskCategorySurfaceColor(input: Pick<TaskLabelTypeInput, 'id' | 'color'>): string {
  const color = normalizeHexColor(input.color)
  const defaultType = defaultTypeById.get(input.id)!
  if (input.id === 'chore' && color === defaultType.color) return '#f0f0f2'

  const opacity = color === defaultType.color
    ? DEFAULT_CATEGORY_SURFACE_OPACITY[input.id]
    : 0.1
  return blendColors(color, BADGE_BASE_SURFACE_COLOR, opacity)
}

function deriveReadableTextColor(color: string, surfaceColor: string): string {
  if (getColorContrastRatio(color, surfaceColor) >= 4.5) return color

  const rgb = parseHexColor(color)
  let shade = rgb
  for (let index = 0; index < 20; index += 1) {
    shade = {
      red: shade.red * 0.9,
      green: shade.green * 0.9,
      blue: shade.blue * 0.9,
    }
    const candidate = toHexColor(shade)
    if (getColorContrastRatio(candidate, surfaceColor) >= 4.5) return candidate
  }

  return '#1f2937'
}

function deriveOnAccentColor(color: string): string {
  return getColorContrastRatio(color, '#000000') >= getColorContrastRatio(color, '#ffffff')
    ? '#000000'
    : '#ffffff'
}

function createTaskCategoryMeta(input: TaskLabelTypeInput): TaskCategoryMeta {
  const color = normalizeHexColor(input.color)
  const { red, green, blue } = parseHexColor(color)
  const defaultType = defaultTypeById.get(input.id)!
  const defaultStyle = DEFAULT_CATEGORY_STYLES[input.id]
  const usesDefaultColor = color === defaultType.color
  const surfaceColor = getTaskCategorySurfaceColor({ id: input.id, color })
  const textColor = deriveReadableTextColor(color, surfaceColor)
  const textRgb = parseHexColor(textColor)

  return {
    id: input.id,
    label: input.label,
    color,
    textColor,
    onAccentColor: deriveOnAccentColor(textColor),
    backgroundColor: usesDefaultColor
      ? defaultStyle.backgroundColor
      : `rgba(${red}, ${green}, ${blue}, 0.10)`,
    borderColor: usesDefaultColor
      ? defaultStyle.borderColor
      : `rgba(${textRgb.red}, ${textRgb.green}, ${textRgb.blue}, 0.24)`,
    className: defaultStyle.className,
  }
}

export const TASK_CATEGORY_CATALOG: TaskCategoryMeta[] = DEFAULT_TASK_LABEL_TYPES.map(createTaskCategoryMeta)

export function isTaskCategoryId(value: string): value is TaskCategoryId {
  return categoryIdSet.has(value as TaskCategoryId)
}

export function isTaskLabelColor(value: string): boolean {
  return HEX_COLOR_PATTERN.test(value)
}

export function normalizeTaskLabelTypeInputs(
  inputs: readonly TaskLabelTypeInput[],
): TaskLabelTypeInput[] {
  const ids = inputs.map((input) => input.id)
  const uniqueIds = new Set(ids)
  const hasEveryId = TASK_CATEGORY_IDS.every((id) => uniqueIds.has(id))

  if (inputs.length !== TASK_CATEGORY_IDS.length || uniqueIds.size !== inputs.length || !hasEveryId) {
    throw new DomainError(
      'INVALID_TASK_LABEL_TYPES',
      'Task label settings must contain each supported label type exactly once.',
    )
  }

  const normalizedById = new Map<TaskCategoryId, TaskLabelTypeInput>()
  const usedLabels = new Set<string>()

  inputs.forEach((input) => {
    if (typeof input.label !== 'string') {
      throw new DomainError('INVALID_TASK_LABEL_TYPES', 'Task label titles cannot be empty.', {
        categoryId: input.id,
      })
    }
    const label = input.label.trim()
    if (label.length === 0) {
      throw new DomainError('INVALID_TASK_LABEL_TYPES', 'Task label titles cannot be empty.', {
        categoryId: input.id,
      })
    }
    if (label.length > 32) {
      throw new DomainError('INVALID_TASK_LABEL_TYPES', 'Task label titles must be 32 characters or fewer.', {
        categoryId: input.id,
      })
    }

    const normalizedLabel = label.toLowerCase()
    if (usedLabels.has(normalizedLabel)) {
      throw new DomainError('INVALID_TASK_LABEL_TYPES', 'Task label titles must be unique.', {
        categoryId: input.id,
        label,
      })
    }
    usedLabels.add(normalizedLabel)

    if (typeof input.color !== 'string' || !isTaskLabelColor(input.color)) {
      throw new DomainError('INVALID_TASK_LABEL_TYPES', 'Task label colors must use the #RRGGBB format.', {
        categoryId: input.id,
        color: input.color,
      })
    }

    normalizedById.set(input.id, {
      id: input.id,
      label,
      color: normalizeHexColor(input.color),
    })
  })

  return TASK_CATEGORY_IDS.map((id) => normalizedById.get(id)!)
}

export function resolveTaskCategoryCatalog(
  inputs: readonly TaskLabelTypeInput[] = DEFAULT_TASK_LABEL_TYPES,
): TaskCategoryMeta[] {
  const inputById = new Map(inputs.filter((input) => isTaskCategoryId(input.id)).map((input) => [input.id, input]))

  return DEFAULT_TASK_LABEL_TYPES.map((defaultType) => {
    const input = inputById.get(defaultType.id)
    const label = typeof input?.label === 'string' ? input.label.trim() || defaultType.label : defaultType.label
    const color = input && typeof input.color === 'string' && isTaskLabelColor(input.color)
      ? input.color
      : defaultType.color
    return createTaskCategoryMeta({ id: defaultType.id, label, color })
  })
}

export function getTaskCategoryMeta(
  categoryId: TaskCategoryId,
  catalog: readonly TaskCategoryMeta[] = TASK_CATEGORY_CATALOG,
): TaskCategoryMeta {
  return catalog.find((category) => category.id === categoryId) ?? TASK_CATEGORY_CATALOG.find(
    (category) => category.id === categoryId,
  )!
}

export function normalizeTaskCategoryId(categoryId?: string | null): TaskCategoryId | undefined {
  if (categoryId === undefined || categoryId === null || categoryId === '') return undefined

  if (!isTaskCategoryId(categoryId)) {
    throw new DomainError('INVALID_TASK_CATEGORY', 'Invalid task category', {
      categoryId,
    })
  }

  return categoryId
}
