import { describe, expect, it, vi } from 'vitest'
import { focusTaskInTree } from '../../utils/task-focus-flow'

describe('task focus flow', () => {
  it('expands the project, selects the task, then defers node focus and pulse feedback', async () => {
    const deferred: Array<() => void> = []
    const expandProject = vi.fn()
    const selectTaskAndLoad = vi.fn().mockResolvedValue(undefined)
    const focusTaskNode = vi.fn().mockReturnValue(true)
    const pulseFocus = vi.fn()

    await focusTaskInTree({
      taskId: 'task-1',
      projectId: 'project-1',
      expandProject,
      selectTaskAndLoad,
      focusTaskNode,
      pulseFocus,
      defer: (callback) => {
        deferred.push(callback)
      },
    })

    expect(expandProject).toHaveBeenCalledWith('project-1')
    expect(selectTaskAndLoad).toHaveBeenCalledWith('task-1')
    expect(focusTaskNode).not.toHaveBeenCalled()

    deferred[0]()

    expect(focusTaskNode).toHaveBeenCalledWith('task-1')
    expect(pulseFocus).toHaveBeenCalledTimes(1)
  })

  it('still selects the task when the node cannot be focused', async () => {
    const deferred: Array<() => void> = []
    const selectTaskAndLoad = vi.fn().mockResolvedValue(undefined)
    const pulseFocus = vi.fn()

    await focusTaskInTree({
      taskId: 'task-1',
      projectId: 'project-1',
      expandProject: vi.fn(),
      selectTaskAndLoad,
      focusTaskNode: vi.fn().mockReturnValue(false),
      pulseFocus,
      defer: (callback) => {
        deferred.push(callback)
      },
    })
    deferred[0]()

    expect(selectTaskAndLoad).toHaveBeenCalledWith('task-1')
    expect(pulseFocus).not.toHaveBeenCalled()
  })
})
