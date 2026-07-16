import { useState } from 'react'
import type { TaskCategoryId, TaskPriority } from '../../domain/models'
import { TASK_CATEGORY_CATALOG } from '../../domain/models'
import { useTaskStore } from '../../store/task-store'
import { useUIStore } from '../../store/ui-store'
import { ModalDialog } from './ModalDialog'

const priorityOptions: TaskPriority[] = ['P0', 'P1', 'P2', 'P3']

export function NewWorktreeModal() {
  const activeModal = useUIStore((state) => state.activeModal)
  const closeModal = useUIStore((state) => state.closeModal)
  const createWorktree = useTaskStore((state) => state.createWorktree)
  const taskCategoryCatalog = useTaskStore((state) => state.taskCategoryCatalog) ?? TASK_CATEGORY_CATALOG
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('P2')
  const [categoryId, setCategoryId] = useState<TaskCategoryId | ''>('')
  const [dueDate, setDueDate] = useState('')

  if (activeModal !== 'new_worktree') return null

  const reset = () => {
    setName('')
    setDescription('')
    setPriority('P2')
    setCategoryId('')
    setDueDate('')
  }

  return (
    <ModalDialog
      title="New Worktree"
      closeLabel="Close new worktree"
      onClose={closeModal}
      initialFocusSelector="input[required]"
      fallbackFocusSelector=".topbar-overflow__trigger"
    >
        <form
          className="modal-form"
          onSubmit={async (event) => {
            event.preventDefault()
            await createWorktree({
              name,
              description: description || undefined,
              categoryId: categoryId || undefined,
              dueDate: dueDate || undefined,
              priority,
            })
            reset()
            closeModal()
          }}
        >
          <label>
            <span>Worktree name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} required />
          </label>
          <label>
            <span>Description</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <label>
            <span>Priority</span>
            <select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>
              {priorityOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Category</span>
            <select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value as TaskCategoryId | '')}
              aria-label="Select worktree category"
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
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              aria-label="Select worktree due date"
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="button" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="button button--primary">
              Create Worktree
            </button>
          </div>
        </form>
    </ModalDialog>
  )
}
