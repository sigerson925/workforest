import { useId, useMemo, useState } from 'react'
import type { TaskLabelTypeInput } from '../../domain/models'
import {
  DEFAULT_TASK_LABEL_TYPES,
  normalizeTaskLabelTypeInputs,
  resolveTaskCategoryCatalog,
} from '../../domain/models'
import { useTaskStore } from '../../store/task-store'
import { useUIStore } from '../../store/ui-store'
import { ModalDialog } from './ModalDialog'

function TaskLabelsEditor() {
  const closeModal = useUIStore((state) => state.closeModal)
  const catalog = useTaskStore((state) => state.taskCategoryCatalog)
  const saveTaskLabelTypes = useTaskStore((state) => state.saveTaskLabelTypes)
  const resetTaskLabelTypes = useTaskStore((state) => state.resetTaskLabelTypes)
  const [drafts, setDrafts] = useState<TaskLabelTypeInput[]>(() =>
    catalog.map(({ id, label, color }) => ({ id, label, color })),
  )
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const feedbackId = useId()
  const previewCatalog = useMemo(() => resolveTaskCategoryCatalog(drafts), [drafts])
  const validationError = useMemo(() => {
    try {
      normalizeTaskLabelTypeInputs(drafts)
      return ''
    } catch (error) {
      return error instanceof Error ? error.message : 'Task label settings are invalid.'
    }
  }, [drafts])

  const updateDraft = (id: TaskLabelTypeInput['id'], patch: Partial<TaskLabelTypeInput>) => {
    setDrafts((items) => items.map((item) => (item.id === id ? { ...item, ...patch } : item)))
    setSubmitError('')
  }

  const handleReset = async () => {
    setIsSaving(true)
    setSubmitError('')
    try {
      const nextCatalog = await resetTaskLabelTypes()
      setDrafts(nextCatalog.map(({ id, label, color }) => ({ id, label, color })))
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not reset task labels.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ModalDialog
      title="Manage Task Labels"
      closeLabel="Close task label settings"
      onClose={closeModal}
      wide
      className="task-label-modal"
      initialFocusSelector="input[type='text']"
      fallbackFocusSelector=".topbar-overflow__trigger"
    >
      <p className="modal-note task-label-modal__note">
        Rename the six task label types and choose their colors. Existing tasks keep their assigned label type.
      </p>
      <form
        className="task-label-form"
        onSubmit={async (event) => {
          event.preventDefault()
          if (validationError) return

          setIsSaving(true)
          setSubmitError('')
          try {
            await saveTaskLabelTypes(drafts)
            closeModal()
          } catch (error) {
            setSubmitError(error instanceof Error ? error.message : 'Could not save task labels.')
          } finally {
            setIsSaving(false)
          }
        }}
      >
        <div className="task-label-list" aria-label="Task label types">
          <div className="task-label-list__header" aria-hidden="true">
            <span>Preview</span>
            <span>Title</span>
            <span>Color</span>
          </div>
          {drafts.map((draft, index) => {
            const preview = previewCatalog[index]
            const colorInputValue = /^#[0-9a-f]{6}$/i.test(draft.color)
              ? draft.color
              : DEFAULT_TASK_LABEL_TYPES[index].color
            const normalizedTitle = draft.label.trim().toLowerCase()
            const titleInvalid = (
              normalizedTitle.length === 0 ||
              draft.label.trim().length > 32 ||
              drafts.some((item) => item.id !== draft.id && item.label.trim().toLowerCase() === normalizedTitle)
            )
            const colorInvalid = !/^#[0-9a-f]{6}$/i.test(draft.color)

            return (
              <div className="task-label-row" key={draft.id}>
                <span
                  className="task-label-preview"
                  style={{
                    color: preview.textColor,
                    backgroundColor: preview.backgroundColor,
                    borderColor: preview.borderColor,
                  }}
                >
                  <span className="task-label-preview__dot" style={{ backgroundColor: preview.color }} />
                  {draft.label.trim() || 'Untitled'}
                </span>
                <label className="task-label-field task-label-field--title">
                  <span className="task-label-field__label">Title</span>
                  <input
                    type="text"
                    value={draft.label}
                    maxLength={32}
                    onChange={(event) => updateDraft(draft.id, { label: event.target.value })}
                    aria-label={`Title for ${draft.id} task label`}
                    aria-invalid={titleInvalid || undefined}
                    aria-describedby={titleInvalid ? feedbackId : undefined}
                  />
                </label>
                <div className="task-label-field task-label-field--color" role="group" aria-label={`Color for ${draft.id} task label`}>
                  <span className="task-label-field__label">Color</span>
                  <span className="task-label-color-control">
                    <input
                      className="task-label-color-picker"
                      type="color"
                      value={colorInputValue}
                      onChange={(event) => updateDraft(draft.id, { color: event.target.value })}
                      aria-label={`Pick color for ${draft.id} task label`}
                      aria-invalid={colorInvalid || undefined}
                      aria-describedby={colorInvalid ? feedbackId : undefined}
                    />
                    <input
                      className="task-label-color-text"
                      type="text"
                      value={draft.color}
                      maxLength={7}
                      onChange={(event) => updateDraft(draft.id, { color: event.target.value })}
                      aria-label={`Hex color for ${draft.id} task label`}
                      aria-invalid={colorInvalid || undefined}
                      aria-describedby={colorInvalid ? feedbackId : undefined}
                      spellCheck={false}
                    />
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        <div id={feedbackId} className="task-label-feedback" role="status" aria-live="polite">
          {submitError || validationError}
        </div>
        <div className="modal-actions task-label-modal__actions">
          <button type="button" className="button task-label-reset" onClick={() => void handleReset()} disabled={isSaving}>
            Reset defaults
          </button>
          <span className="task-label-modal__action-spacer" />
          <button type="button" className="button" onClick={closeModal} disabled={isSaving}>
            Cancel
          </button>
          <button type="submit" className="button button--primary" disabled={isSaving || Boolean(validationError)}>
            {isSaving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </ModalDialog>
  )
}

export function TaskLabelsModal() {
  const activeModal = useUIStore((state) => state.activeModal)
  const catalogLoaded = useTaskStore((state) => state.taskCategoryCatalogLoaded) ?? true
  return activeModal === 'manage_task_labels' && catalogLoaded ? <TaskLabelsEditor /> : null
}
