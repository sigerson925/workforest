import { useState } from 'react'
import type { TaskCategoryId } from '../../domain/models'
import { TASK_CATEGORY_CATALOG } from '../../domain/models'
import { useTaskStore } from '../../store/task-store'
import { useUIStore } from '../../store/ui-store'
import { ModalDialog } from './ModalDialog'

type ChildDraft = {
  id: string
  title: string
  description: string
  categoryId: TaskCategoryId | ''
  dueDate: string
}

type ChildDraftState = {
  parentKey: string
  drafts: ChildDraft[]
}

function createChildDraft(defaultDueDate = ''): ChildDraft {
  return {
    id: crypto.randomUUID(),
    title: '',
    description: '',
    categoryId: '',
    dueDate: defaultDueDate,
  }
}

export function SplitTaskDrawer() {
  const activeModal = useUIStore((state) => state.activeModal)
  const closeModal = useUIStore((state) => state.closeModal)
  const detail = useTaskStore((state) => state.selectedTaskDetail)
  const splitTask = useTaskStore((state) => state.splitTask)
  const taskCategoryCatalog = useTaskStore((state) => state.taskCategoryCatalog) ?? TASK_CATEGORY_CATALOG
  const parentDueDate = detail?.task.dueDate ?? ''
  const parentKey = `${detail?.task.id ?? 'none'}:${parentDueDate}`
  const [draftState, setDraftState] = useState<ChildDraftState>(() => ({
    parentKey,
    drafts: [createChildDraft(parentDueDate)],
  }))
  const childDrafts =
    draftState.parentKey === parentKey ? draftState.drafts : [createChildDraft(parentDueDate)]
  const updateChildDrafts = (updater: (items: ChildDraft[]) => ChildDraft[]) => {
    setDraftState((state) => {
      const currentDrafts = state.parentKey === parentKey ? state.drafts : [createChildDraft(parentDueDate)]

      return {
        parentKey,
        drafts: updater(currentDrafts),
      }
    })
  }
  const resetChildDrafts = () => {
    setDraftState({
      parentKey,
      drafts: [createChildDraft(parentDueDate)],
    })
  }

  if (activeModal !== 'split_task') return null

  const canCreateChild = Boolean(detail?.permissions.canCreateChild)

  return (
    <ModalDialog
      title="Split Task"
      closeLabel="Close split task"
      onClose={closeModal}
      wide
      initialFocusSelector="input[required]"
    >
        <p className="modal-note">{detail?.task.title ?? 'Select a parent task before splitting.'}</p>
        <form
          className="modal-form"
          onSubmit={async (event) => {
            event.preventDefault()
            if (!detail || !canCreateChild) {
              closeModal()
              return
            }

            const children = childDrafts
              .map((child) => ({
                title: child.title.trim(),
                description: child.description.trim() || undefined,
                categoryId: child.categoryId || undefined,
                dueDate: child.dueDate || undefined,
              }))
              .filter((child) => child.title)

            if (children.length === 0) return

            await splitTask({
              parentId: detail.task.id,
              children,
              actor: { type: 'user', name: 'Human Owner' },
            })

            resetChildDrafts()
            closeModal()
          }}
        >
          <div className="split-child-list">
            <span className="modal-field-title">Child tasks</span>
            {childDrafts.map((child, index) => (
              <div key={child.id} className="split-child-row">
                <label>
                  <span>Title</span>
                  <input
                    value={child.title}
                    onChange={(event) => {
                      const nextTitle = event.target.value
                      updateChildDrafts((items) =>
                        items.map((item) => (item.id === child.id ? { ...item, title: nextTitle } : item)),
                      )
                    }}
                    placeholder={`Child task ${index + 1}`}
                    required={index === 0}
                  />
                </label>
                <label>
                  <span>Category</span>
                  <select
                    value={child.categoryId}
                    onChange={(event) => {
                      const nextCategoryId = event.target.value as TaskCategoryId | ''
                      updateChildDrafts((items) =>
                        items.map((item) =>
                          item.id === child.id ? { ...item, categoryId: nextCategoryId } : item,
                        ),
                      )
                    }}
                    aria-label={`Select category for child task ${index + 1}`}
                  >
                    <option value="">No category</option>
                    {taskCategoryCatalog.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Due date</span>
                  <input
                    type="date"
                    value={child.dueDate}
                    onChange={(event) => {
                      const nextDueDate = event.target.value
                      updateChildDrafts((items) =>
                        items.map((item) => (item.id === child.id ? { ...item, dueDate: nextDueDate } : item)),
                      )
                    }}
                    aria-label={`Due date for child task ${index + 1}`}
                  />
                </label>
                <button
                  type="button"
                  className="subtle-icon"
                  onClick={() => {
                    updateChildDrafts((items) =>
                      items.length === 1
                        ? [createChildDraft(parentDueDate)]
                        : items.filter((item) => item.id !== child.id),
                    )
                  }}
                  aria-label={`Remove child task ${index + 1}`}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>
                <label className="split-child-description">
                  <span>Description</span>
                  <textarea
                    value={child.description}
                    onChange={(event) => {
                      const nextDescription = event.target.value
                      updateChildDrafts((items) =>
                        items.map((item) =>
                          item.id === child.id ? { ...item, description: nextDescription } : item,
                        ),
                      )
                    }}
                    placeholder={`Description for child task ${index + 1}`}
                    aria-label={`Description for child task ${index + 1}`}
                  />
                </label>
              </div>
            ))}
            <button
              type="button"
              className="button"
              onClick={() => updateChildDrafts((items) => [...items, createChildDraft(parentDueDate)])}
            >
              Add Child
            </button>
          </div>
          <div className="modal-actions">
            <button type="button" className="button" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="button button--primary" disabled={!canCreateChild}>
              Create Child Tasks
            </button>
          </div>
        </form>
    </ModalDialog>
  )
}
