import { useMemo, useState } from 'react'
import type { TaskCategoryId } from '../../domain/models'
import { TASK_CATEGORY_CATALOG } from '../../domain/models'
import { useTaskStore } from '../../store/task-store'
import { useUIStore } from '../../store/ui-store'
import { ModalDialog } from './ModalDialog'

export function NewTaskModal() {
  const activeModal = useUIStore((state) => state.activeModal)
  const closeModal = useUIStore((state) => state.closeModal)
  const activeProjectId = useUIStore((state) => state.activeProjectId)
  const showToast = useUIStore((state) => state.showToast)
  const tasks = useTaskStore((state) => state.tasks)
  const projects = useTaskStore((state) => state.projects)
  const createRootTask = useTaskStore((state) => state.createRootTask)
  const taskCategoryCatalog = useTaskStore((state) => state.taskCategoryCatalog) ?? TASK_CATEGORY_CATALOG
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [parentId, setParentId] = useState('')
  const [priority, setPriority] = useState<'P0' | 'P1' | 'P2' | 'P3'>('P2')
  const [categoryId, setCategoryId] = useState<TaskCategoryId | ''>('')
  const [dueDateOverride, setDueDateOverride] = useState<string | null>(null)

  const projectTasks = useMemo(
    () => tasks.filter((task) => task.projectId === activeProjectId),
    [activeProjectId, tasks],
  )
  const activeProject = projects.find((project) => project.id === activeProjectId)
  const selectedParentId = parentId
  const selectedParent = projectTasks.find((task) => task.id === selectedParentId)
  const dueDateValue = dueDateOverride ?? selectedParent?.dueDate ?? activeProject?.dueDate ?? ''
  const parentOptions = useMemo(
    () => projectTasks,
    [projectTasks],
  )

  if (activeModal !== 'new_task') return null

  return (
    <ModalDialog
      title="New Task"
      closeLabel="Close new task"
      onClose={closeModal}
      initialFocusSelector="input[required]"
      fallbackFocusSelector=".topbar-overflow__trigger"
    >
        <form
          className="modal-form"
          onSubmit={async (event) => {
            event.preventDefault()
            if (!activeProjectId) {
              showToast('Create or select a worktree before adding a task.')
              return
            }

            await createRootTask({
              projectId: activeProjectId,
              parentId: selectedParentId || null,
              title,
              description: description || undefined,
              categoryId: categoryId || undefined,
              dueDate: dueDateOverride === null ? undefined : dueDateOverride || null,
              priority,
              actor: { type: 'user', name: 'Human Owner' },
            })

            setTitle('')
            setDescription('')
            setParentId('')
            setCategoryId('')
            setDueDateOverride(null)
            closeModal()
          }}
        >
          <label>
            <span>Title</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} required />
          </label>
          <label>
            <span>Description</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <label>
            <span>Parent task</span>
            <select
              value={selectedParentId}
              onChange={(event) => {
                setParentId(event.target.value)
                setDueDateOverride(null)
              }}
            >
              <option value="">Worktree root</option>
              {parentOptions.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Priority</span>
            <select value={priority} onChange={(event) => setPriority(event.target.value as typeof priority)}>
              <option value="P0">P0</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
              <option value="P3">P3</option>
            </select>
          </label>
          <label>
            <span>Category</span>
            <select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value as TaskCategoryId | '')}
              aria-label="Select task category"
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
              value={dueDateValue}
              onChange={(event) => setDueDateOverride(event.target.value)}
              aria-label="Select task due date"
            />
          </label>
          <button
            type="button"
            className="button button--subtle"
            onClick={() => setDueDateOverride('')}
          >
            Clear Due Date
          </button>
          <div className="modal-actions">
            <button type="button" className="button" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="button button--primary" disabled={!activeProjectId}>
              Create Task
            </button>
          </div>
        </form>
    </ModalDialog>
  )
}
