import type { TreeNodeCenterSource } from './tree-layout'

type FocusableNode = object

type FocusNodeOptions = {
  behavior?: ScrollBehavior
  source?: TreeNodeCenterSource
}

export function focusNode(
  taskId: string | null,
  nodeRefs: Map<string, FocusableNode>,
  options: ScrollBehavior | FocusNodeOptions = 'smooth',
): boolean {
  if (!taskId) return false

  const node = nodeRefs.get(taskId)
  if (!node) return false

  const behavior = typeof options === 'string' ? options : options.behavior ?? 'smooth'
  const source = typeof options === 'string' ? 'task-focus' : options.source ?? 'task-focus'

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('workforest:center-node', {
        detail: {
          taskId,
          behavior,
          source,
          requestedAt: typeof performance !== 'undefined' ? performance.now() : Date.now(),
        },
      }),
    )
  }

  return true
}
