import { useCallback, useMemo } from 'react'
import type { EnhancedTaskTreeNodeView, ProjectForestView, Task } from '../domain/models'
import { focusNode } from '../utils/focus-node'
import { getActiveConnectorIds, getTaskProjectId } from '../utils/tree-paths'
import { useNodeRegistry } from './node-refs'
import { TrunkPill } from './nodes/TrunkPill'
import { TreeConnectorLayer } from './TreeConnectorLayer'
import { TreeNodeGroup } from './TreeNodeGroup'

interface ProjectTreeProps {
  forestView: ProjectForestView
  allTasks: Task[]
  isProjectSelected: boolean
  selectedTaskId: string | null
  focusPulse: number
  detailDrawerOpen: boolean
  index: number
  onProjectClick: () => void
  onTaskClick: (taskId: string) => void
}

function buildConnectorMaps(projectId: string, children: EnhancedTaskTreeNodeView[]) {
  const parentChildMap = new Map<string, string[]>()
  const depthMap = new Map<string, number>()
  const closedTaskIds = new Set<string>()

  depthMap.set(projectId, 0)

  if (children.length === 0) {
    return { parentChildMap, depthMap, closedTaskIds }
  }

  parentChildMap.set(projectId, children.map((child) => child.task.id))

  const visit = (node: EnhancedTaskTreeNodeView, depth: number) => {
    depthMap.set(node.task.id, depth)

    if (node.task.status === 'closed') {
      closedTaskIds.add(node.task.id)
    }

    if (node.children.length > 0) {
      parentChildMap.set(
        node.task.id,
        node.children.map((child) => child.task.id),
      )
      node.children.forEach((child) => visit(child, depth + 1))
    }
  }

  children.forEach((child) => visit(child, 1))

  return { parentChildMap, depthMap, closedTaskIds }
}

function getTopLevelAncestorId(tasks: Task[], selectedTaskId: string | null): string | null {
  if (!selectedTaskId) return null

  const taskMap = new Map(tasks.map((task) => [task.id, task]))
  let current = taskMap.get(selectedTaskId)
  if (!current) return null

  while (current.parentId) {
    const parent = taskMap.get(current.parentId)
    if (!parent) break
    current = parent
  }

  return current.id
}

export function ProjectTree({
  forestView,
  allTasks,
  isProjectSelected,
  selectedTaskId,
  focusPulse,
  detailDrawerOpen,
  index,
  onProjectClick,
  onTaskClick,
}: ProjectTreeProps) {
  const { getNodeRefs } = useNodeRegistry()
  const selectedProjectId = getTaskProjectId(allTasks, selectedTaskId)
  const isHighlighted = selectedProjectId === forestView.project.id

  const { parentChildMap, depthMap, closedTaskIds } = useMemo(
    () => buildConnectorMaps(forestView.project.id, forestView.children),
    [forestView.project.id, forestView.children],
  )

  const activePathIds = useMemo(() => {
    if (selectedProjectId !== forestView.project.id) return new Set<string>()

    const projectTasks = allTasks.filter((task) => task.projectId === forestView.project.id)
    const connectorIds = getActiveConnectorIds(projectTasks, selectedTaskId)
    const topLevelAncestorId = getTopLevelAncestorId(projectTasks, selectedTaskId)

    if (topLevelAncestorId) {
      connectorIds.add(`${forestView.project.id}-${topLevelAncestorId}`)
    }

    return connectorIds
  }, [allTasks, forestView.project.id, selectedProjectId, selectedTaskId])
  const handleTaskClick = useCallback(
    (taskId: string) => {
      onTaskClick(taskId)
      window.requestAnimationFrame(() => focusNode(taskId, getNodeRefs(), { source: 'task-click' }))
    },
    [getNodeRefs, onTaskClick],
  )

  return (
    <section
      className={`organic-tree-container${forestView.statistics.isSettled ? ' settled' : ''}`}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <TreeConnectorLayer
        parentChildMap={parentChildMap}
        depthMap={depthMap}
        activePathIds={activePathIds}
        closedTaskIds={closedTaskIds}
        animationKey={`${detailDrawerOpen}`}
        flowKey={`${selectedTaskId ?? 'none'}-${focusPulse}`}
      />
      <div className="htree-group">
        <TrunkPill
          projectId={forestView.project.id}
          projectName={forestView.project.name}
          summary={forestView.statistics.summaryStr}
          category={forestView.category}
          isHighlighted={isHighlighted || isProjectSelected}
          onClick={onProjectClick}
        />
        <div className="htree-children-wrapper">
          <div className="htree-children">
            {forestView.children.length > 0 ? (
              forestView.children.map((child) => (
                <TreeNodeGroup
                  key={child.task.id}
                  node={child}
                  selectedTaskId={selectedTaskId}
                  onTaskClick={handleTaskClick}
                />
              ))
            ) : (
              <div className="empty-state">No tasks</div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
