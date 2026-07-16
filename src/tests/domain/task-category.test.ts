import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TASK_LABEL_TYPES,
  TASK_CATEGORY_CATALOG,
  getColorContrastRatio,
  getTaskCategorySurfaceColor,
  getTaskCategoryMeta,
  normalizeTaskLabelTypeInputs,
  normalizeTaskCategoryId,
  resolveTaskCategoryCatalog,
} from '../../domain/models'

const editableLabelTypes = () => DEFAULT_TASK_LABEL_TYPES.map((labelType) => ({ ...labelType }))

describe('task category catalog', () => {
  it('contains the fixed category set needed by the active leaf queue', () => {
    expect(TASK_CATEGORY_CATALOG.map((category) => category.id)).toEqual([
      'bug',
      'feature',
      'ui_ux',
      'docs',
      'chore',
      'research',
    ])
    expect(getTaskCategoryMeta('bug')).toMatchObject({
      id: 'bug',
      label: 'Bug',
      className: 'task-category--bug',
    })
    expect(getTaskCategoryMeta('ui_ux')).toMatchObject({
      id: 'ui_ux',
      label: 'UI/UX',
    })
  })

  it('requires every supported label type exactly once', () => {
    expect(() => normalizeTaskLabelTypeInputs(editableLabelTypes().slice(0, -1))).toThrow(
      expect.objectContaining({ code: 'INVALID_TASK_LABEL_TYPES' }),
    )

    const duplicateIds = editableLabelTypes()
    duplicateIds[5] = { ...duplicateIds[0] }
    expect(() => normalizeTaskLabelTypeInputs(duplicateIds)).toThrow(
      expect.objectContaining({ code: 'INVALID_TASK_LABEL_TYPES' }),
    )
  })

  it('trims titles, normalizes colors, and restores the canonical category order', () => {
    const inputs = editableLabelTypes()
      .map((labelType) =>
        labelType.id === 'bug'
          ? { ...labelType, label: '  Defect  ', color: '#AABBCC' }
          : labelType,
      )
      .reverse()

    const normalized = normalizeTaskLabelTypeInputs(inputs)

    expect(normalized.map((labelType) => labelType.id)).toEqual(
      TASK_CATEGORY_CATALOG.map((category) => category.id),
    )
    expect(normalized[0]).toEqual({ id: 'bug', label: 'Defect', color: '#aabbcc' })
  })

  it('rejects empty, overlong, and case-insensitively duplicated titles', () => {
    const emptyTitle = editableLabelTypes()
    emptyTitle[0].label = '   '
    expect(() => normalizeTaskLabelTypeInputs(emptyTitle)).toThrow(
      expect.objectContaining({ code: 'INVALID_TASK_LABEL_TYPES' }),
    )

    const overlongTitle = editableLabelTypes()
    overlongTitle[0].label = 'x'.repeat(33)
    expect(() => normalizeTaskLabelTypeInputs(overlongTitle)).toThrow(
      expect.objectContaining({ code: 'INVALID_TASK_LABEL_TYPES' }),
    )

    const duplicateTitle = editableLabelTypes()
    duplicateTitle[0].label = '  FEATURE '
    expect(() => normalizeTaskLabelTypeInputs(duplicateTitle)).toThrow(
      expect.objectContaining({ code: 'INVALID_TASK_LABEL_TYPES' }),
    )
  })

  it('allows a 32-character title and requires strict six-digit hex colors', () => {
    const longestValidTitle = editableLabelTypes()
    longestValidTitle[0].label = 'x'.repeat(32)
    expect(normalizeTaskLabelTypeInputs(longestValidTitle)[0].label).toHaveLength(32)

    for (const invalidColor of ['#fff', '112233', '#12345g', '#1234567']) {
      const inputs = editableLabelTypes()
      inputs[0].color = invalidColor
      expect(() => normalizeTaskLabelTypeInputs(inputs)).toThrow(
        expect.objectContaining({ code: 'INVALID_TASK_LABEL_TYPES' }),
      )
    }
  })

  it('resolves customized titles and colors without changing stable category ids', () => {
    const inputs = editableLabelTypes().map((labelType) =>
      labelType.id === 'bug'
        ? { ...labelType, label: 'Defect', color: '#ffee00' }
        : labelType,
    )

    const catalog = resolveTaskCategoryCatalog(inputs)
    const customizedBug = getTaskCategoryMeta('bug', catalog)

    expect(catalog.map((category) => category.id)).toEqual(
      TASK_CATEGORY_CATALOG.map((category) => category.id),
    )
    expect(customizedBug).toMatchObject({
      id: 'bug',
      label: 'Defect',
      color: '#ffee00',
      className: 'task-category--bug',
      backgroundColor: 'rgba(255, 238, 0, 0.10)',
    })
    expect(customizedBug.borderColor).toMatch(/^rgba\(\d+, \d+, \d+, 0\.24\)$/)
  })

  it('derives readable text for very light customized colors', () => {
    const inputs = editableLabelTypes().map((labelType) =>
      labelType.id === 'feature' ? { ...labelType, color: '#ffff00' } : labelType,
    )
    const feature = getTaskCategoryMeta('feature', resolveTaskCategoryCatalog(inputs))

    expect(feature.color).toBe('#ffff00')
    expect(getColorContrastRatio(feature.textColor, '#ffffff')).toBeGreaterThanOrEqual(4.5)
    expect(
      getColorContrastRatio(feature.textColor, getTaskCategorySurfaceColor(feature)),
    ).toBeGreaterThanOrEqual(4.5)
    expect(getColorContrastRatio(feature.onAccentColor, feature.textColor)).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps every built-in label readable against its actual tinted badge surface', () => {
    TASK_CATEGORY_CATALOG.forEach((category) => {
      expect(
        getColorContrastRatio(category.textColor, getTaskCategorySurfaceColor(category)),
      ).toBeGreaterThanOrEqual(4.5)
    })
  })

  it('derives a visible accent and border even when the selected primary color is white', () => {
    const inputs = editableLabelTypes().map((labelType) =>
      labelType.id === 'docs' ? { ...labelType, color: '#ffffff' } : labelType,
    )
    const docs = getTaskCategoryMeta('docs', resolveTaskCategoryCatalog(inputs))

    expect(docs.color).toBe('#ffffff')
    expect(docs.textColor).not.toBe('#ffffff')
    expect(docs.borderColor).not.toContain('255, 255, 255')
    expect(getColorContrastRatio(docs.textColor, getTaskCategorySurfaceColor(docs))).toBeGreaterThanOrEqual(4.5)
  })

  it('accepts missing categories as uncategorized tasks', () => {
    expect(normalizeTaskCategoryId(undefined)).toBeUndefined()
    expect(normalizeTaskCategoryId(null)).toBeUndefined()
  })

  it('rejects unknown category ids with a domain error', () => {
    expect(() => normalizeTaskCategoryId('sales' as never)).toThrow(
      expect.objectContaining({ code: 'INVALID_TASK_CATEGORY' }),
    )
  })
})
