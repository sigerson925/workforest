/** @vitest-environment jsdom */

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type MockActiveModal = null | 'manage_task_labels' | 'new_task' | 'new_worktree'

type MockUIState = {
  activeModal: MockActiveModal
  activeProjectId: string | null
  closeModal: () => void
  showToast: (message: string) => void
}

type MockTaskLabel = {
  id: 'bug' | 'feature' | 'ui_ux' | 'docs' | 'chore' | 'research'
  label: string
  color: string
}

type MockTaskState = {
  taskCategoryCatalog: MockTaskLabel[]
  taskCategoryCatalogLoaded: boolean
  tasks: Array<never>
  projects: Array<{ id: string; name: string }>
  createRootTask: (input: unknown) => Promise<unknown>
  createWorktree: (input: unknown) => Promise<unknown>
  saveTaskLabelTypes: (inputs: MockTaskLabel[]) => Promise<MockTaskLabel[]>
  resetTaskLabelTypes: () => Promise<MockTaskLabel[]>
}

const defaultLabels: MockTaskLabel[] = [
  { id: 'bug', label: 'Bug', color: '#ff3b30' },
  { id: 'feature', label: 'Feature', color: '#007aff' },
  { id: 'ui_ux', label: 'UI/UX', color: '#6757e8' },
  { id: 'docs', label: 'Docs', color: '#0d8a6a' },
  { id: 'chore', label: 'Chore', color: '#5f6874' },
  { id: 'research', label: 'Research', color: '#d97706' },
]

const mocks = vi.hoisted(() => ({
  uiState: {
    activeModal: null as MockActiveModal,
    activeProjectId: 'project-1' as string | null,
    closeModal: vi.fn(),
    showToast: vi.fn(),
  },
  taskState: {
    taskCategoryCatalog: [] as MockTaskLabel[],
    taskCategoryCatalogLoaded: true,
    tasks: [] as Array<never>,
    projects: [{ id: 'project-1', name: 'Project One' }],
    createRootTask: vi.fn(),
    createWorktree: vi.fn(),
    saveTaskLabelTypes: vi.fn(),
    resetTaskLabelTypes: vi.fn(),
  },
}))

vi.mock('../../store/ui-store', () => ({
  useUIStore: (selector: (state: MockUIState) => unknown) => selector(mocks.uiState),
}))

vi.mock('../../store/task-store', () => ({
  useTaskStore: (selector: (state: MockTaskState) => unknown) => selector(mocks.taskState),
}))

import { NewTaskModal } from '../../components/modals/NewTaskModal'
import { NewWorktreeModal } from '../../components/modals/NewWorktreeModal'
import { TaskLabelsModal } from '../../components/modals/TaskLabelsModal'

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function replaceInputValue(input: HTMLInputElement, value: string) {
  const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  valueSetter?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('TaskLabelsModal', () => {
  let host: HTMLDivElement
  let root: Root | undefined

  beforeEach(() => {
    mocks.uiState.activeModal = null
    mocks.uiState.activeProjectId = 'project-1'
    mocks.uiState.closeModal.mockReset()
    mocks.uiState.showToast.mockReset()
    mocks.taskState.taskCategoryCatalog = defaultLabels.map((label) => ({ ...label }))
    mocks.taskState.taskCategoryCatalogLoaded = true
    mocks.taskState.projects = [{ id: 'project-1', name: 'Project One' }]
    mocks.taskState.createRootTask.mockReset().mockResolvedValue(undefined)
    mocks.taskState.createWorktree.mockReset().mockResolvedValue(undefined)
    mocks.taskState.saveTaskLabelTypes.mockReset().mockResolvedValue(defaultLabels)
    mocks.taskState.resetTaskLabelTypes.mockReset().mockResolvedValue(defaultLabels)

    host = document.createElement('div')
    document.body.append(host)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0)
      return 1
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
  })

  afterEach(() => {
    if (root) {
      act(() => root?.unmount())
      root = undefined
    }
    host.remove()
    vi.restoreAllMocks()
  })

  function renderTaskLabelsModal() {
    mocks.uiState.activeModal = 'manage_task_labels'
    root = createRoot(host)
    act(() => root?.render(<TaskLabelsModal />))
  }

  it('renders one editable row for each of the six stable task label types', () => {
    renderTaskLabelsModal()

    expect(host.querySelector('[role="dialog"]')).not.toBeNull()
    expect(host.querySelectorAll('.task-label-row')).toHaveLength(6)
    expect(host.querySelectorAll('input[aria-label^="Title for"]')).toHaveLength(6)
    expect(host.textContent).toContain('Manage Task Labels')
  })

  it('waits for persisted preferences before mounting an editable draft', () => {
    mocks.taskState.taskCategoryCatalogLoaded = false
    renderTaskLabelsModal()

    expect(host.querySelector('[role="dialog"]')).toBeNull()
    expect(host.querySelectorAll('.task-label-row')).toHaveLength(0)
  })

  it('saves edited titles and colors, then closes the modal', async () => {
    renderTaskLabelsModal()

    const titleInput = host.querySelector<HTMLInputElement>('[aria-label="Title for bug task label"]')!
    const colorInput = host.querySelector<HTMLInputElement>('[aria-label="Hex color for bug task label"]')!

    act(() => replaceInputValue(titleInput, 'Defect'))
    act(() => replaceInputValue(colorInput, '#123456'))

    const preview = host.querySelector<HTMLElement>('.task-label-preview')!
    const previewDot = preview.querySelector<HTMLElement>('.task-label-preview__dot')!
    expect(preview.textContent).toContain('Defect')
    expect(previewDot.style.backgroundColor).toBe('rgb(18, 52, 86)')

    const form = host.querySelector<HTMLFormElement>('.task-label-form')!
    act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(mocks.taskState.saveTaskLabelTypes).toHaveBeenCalledTimes(1)
    expect(mocks.taskState.saveTaskLabelTypes).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: 'bug', label: 'Defect', color: '#123456' }),
      ]),
    )
    expect(mocks.uiState.closeModal).toHaveBeenCalledTimes(1)
  })

  it('shows duplicate-title feedback and prevents saving invalid settings', () => {
    renderTaskLabelsModal()

    const titleInput = host.querySelector<HTMLInputElement>('[aria-label="Title for bug task label"]')!
    act(() => replaceInputValue(titleInput, 'Feature'))

    const feedback = host.querySelector<HTMLElement>('[role="status"]')!
    const submitButton = host.querySelector<HTMLButtonElement>('button[type="submit"]')!
    const form = host.querySelector<HTMLFormElement>('.task-label-form')!

    expect(feedback.textContent).toContain('Task label titles must be unique.')
    expect(submitButton.disabled).toBe(true)

    act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))

    expect(mocks.taskState.saveTaskLabelTypes).not.toHaveBeenCalled()
    expect(mocks.uiState.closeModal).not.toHaveBeenCalled()
  })

  it('persists and previews restored defaults without closing the modal', async () => {
    mocks.taskState.taskCategoryCatalog = defaultLabels.map((label) =>
      label.id === 'bug' ? { ...label, label: 'Defect', color: '#123456' } : label,
    )
    renderTaskLabelsModal()

    const resetButton = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent === 'Reset defaults',
    )!
    act(() => resetButton.click())
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(mocks.taskState.resetTaskLabelTypes).toHaveBeenCalledTimes(1)
    expect(host.querySelector<HTMLInputElement>('[aria-label="Title for bug task label"]')?.value).toBe('Bug')
    expect(host.querySelector('[role="dialog"]')).not.toBeNull()
    expect(mocks.uiState.closeModal).not.toHaveBeenCalled()
  })

  it('uses customized task label titles in task and worktree category options', () => {
    mocks.uiState.activeModal = 'new_task'
    mocks.taskState.taskCategoryCatalog = defaultLabels.map((label) =>
      label.id === 'bug' ? { ...label, label: 'Defect', color: '#123456' } : label,
    )

    const taskMarkup = renderToStaticMarkup(<NewTaskModal />)
    mocks.uiState.activeModal = 'new_worktree'
    const worktreeMarkup = renderToStaticMarkup(<NewWorktreeModal />)

    expect(taskMarkup).toContain('<option value="bug">Defect</option>')
    expect(worktreeMarkup).toContain('<option value="bug">Defect</option>')
    expect(taskMarkup).not.toContain('<option value="bug">Bug</option>')
    expect(worktreeMarkup).not.toContain('<option value="bug">Bug</option>')
  })
})
