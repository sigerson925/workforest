import { createContext, useContext } from 'react'

export interface NodeRegistryContextValue {
  registerNode: (taskId: string, element: HTMLElement | null) => void
  unregisterNode: (taskId: string) => void
  getNodeRefs: () => Map<string, HTMLElement>
}

export const NodeRegistryContext = createContext<NodeRegistryContextValue | null>(null)
export const NodeRevisionContext = createContext(0)

export function useNodeRegistry() {
  const context = useContext(NodeRegistryContext)
  if (!context) {
    throw new Error('useNodeRegistry must be used within NodeRefsProvider')
  }
  return context
}

export function useNodeRevision() {
  return useContext(NodeRevisionContext)
}

export function useOptionalNodeRegistry() {
  return useContext(NodeRegistryContext)
}
