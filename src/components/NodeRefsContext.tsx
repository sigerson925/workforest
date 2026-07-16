import { useRef, useCallback, useMemo, useState } from 'react'
import { NodeRegistryContext, NodeRevisionContext } from './node-refs'

export function NodeRefsProvider({ children }: { children: React.ReactNode }) {
  const nodeRefsMap = useRef(new Map<string, HTMLElement>())
  const [revision, setRevision] = useState(0)

  const registerNode = useCallback((taskId: string, element: HTMLElement | null) => {
    const current = nodeRefsMap.current.get(taskId)
    if (element === current || (!element && !current)) return

    if (element) {
      nodeRefsMap.current.set(taskId, element)
    } else {
      nodeRefsMap.current.delete(taskId)
    }
    setRevision((current) => current + 1)
  }, [])

  const unregisterNode = useCallback((taskId: string) => {
    if (!nodeRefsMap.current.has(taskId)) return
    nodeRefsMap.current.delete(taskId)
    setRevision((current) => current + 1)
  }, [])

  const getNodeRefs = useCallback(() => nodeRefsMap.current, [])
  const registry = useMemo(
    () => ({ registerNode, unregisterNode, getNodeRefs }),
    [getNodeRefs, registerNode, unregisterNode],
  )

  return (
    <NodeRegistryContext.Provider value={registry}>
      <NodeRevisionContext.Provider value={revision}>{children}</NodeRevisionContext.Provider>
    </NodeRegistryContext.Provider>
  )
}
