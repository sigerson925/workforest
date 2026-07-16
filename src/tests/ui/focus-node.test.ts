import { afterEach, describe, expect, it, vi } from 'vitest'
import { focusNode } from '../../utils/focus-node'

describe('focusNode', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('dispatches a camera center event without native scrolling', () => {
    const scrollIntoView = vi.fn()
    const dispatchEvent = vi.fn()
    const nodeRefs = new Map([
      ['task-1', { scrollIntoView }],
    ])
    class TestCustomEvent<T = unknown> {
      type: string
      detail?: T

      constructor(type: string, init?: { detail?: T }) {
        this.type = type
        this.detail = init?.detail
      }
    }

    vi.stubGlobal('window', { dispatchEvent })
    vi.stubGlobal('CustomEvent', TestCustomEvent)

    const focused = focusNode('task-1', nodeRefs, { source: 'task-click' })

    expect(focused).toBe(true)
    expect(scrollIntoView).not.toHaveBeenCalled()
    expect(dispatchEvent).toHaveBeenCalledOnce()
    expect(dispatchEvent.mock.calls[0]?.[0]).toMatchObject({
      type: 'workforest:center-node',
      detail: {
        taskId: 'task-1',
        behavior: 'smooth',
        source: 'task-click',
      },
    })
  })

  it('returns false when the node is not registered', () => {
    const focused = focusNode('missing', new Map())

    expect(focused).toBe(false)
  })
})
