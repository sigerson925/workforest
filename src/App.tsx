import { useCallback, useEffect } from 'react'
import { bootstrapDemoWorkspace } from './app/bootstrap'
import { AppShell } from './components/layout/AppShell'
import { ForestCanvas } from './components/ForestCanvas'
import { NodeRefsProvider } from './components/NodeRefsContext'
import { ProjectTree } from './components/ProjectTree'
import { AddProgressModal } from './components/modals/AddProgressModal'
import { CloseTaskConfirmation } from './components/modals/CloseTaskConfirmation'
import { NewTaskModal } from './components/modals/NewTaskModal'
import { NewWorktreeModal } from './components/modals/NewWorktreeModal'
import { SplitTaskDrawer } from './components/modals/SplitTaskDrawer'
import { TaskLabelsModal } from './components/modals/TaskLabelsModal'
import { useAgentStore } from './store/agent-store'
import { useTaskStore } from './store/task-store'
import { useUIStore } from './store/ui-store'
import { persistActiveProject } from './utils/desktop-window'

export default function App() {
  const setActiveProject = useUIStore((state) => state.setActiveProject)
  const activeProjectId = useUIStore((state) => state.activeProjectId)
  const openDetailPanel = useUIStore((state) => state.openDetailPanel)
  const closeDetailPanel = useUIStore((state) => state.closeDetailPanel)
  const selectTask = useUIStore((state) => state.selectTask)
  const loadProjects = useTaskStore((state) => state.loadProjects)
  const loadForestView = useTaskStore((state) => state.loadForestView)
  const loadTaskCategoryCatalog = useTaskStore((state) => state.loadTaskCategoryCatalog)
  const loadAgents = useAgentStore((state) => state.loadAgents)
  const loadDockItems = useAgentStore((state) => state.loadDockItems)
  const tasks = useTaskStore((state) => state.tasks)
  const forestViews = useTaskStore((state) => state.forestViews)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)
  const selectTaskAndLoad = useTaskStore((state) => state.selectTaskAndLoad)
  const pulseFocus = useUIStore((state) => state.pulseFocus)
  const focusPulse = useUIStore((state) => state.focusPulse)
  const detailPanelOpen = useUIStore((state) => state.detailPanelOpen)
  const activePage = useUIStore((state) => state.activePage)
  const activeForestView =
    forestViews.find((forestView) => forestView.project.id === activeProjectId) ?? forestViews[0] ?? null
  const handleBackgroundClick = useCallback(() => {
    selectTask(null)
    closeDetailPanel()
  }, [closeDetailPanel, selectTask])
  const handleProjectClick = useCallback(() => {
    if (!activeForestView) return
    setActiveProject(activeForestView.project.id)
    selectTask(null)
    openDetailPanel()
    pulseFocus()
  }, [activeForestView, openDetailPanel, pulseFocus, selectTask, setActiveProject])
  const handleTaskClick = useCallback(
    (taskId: string) => {
      void selectTaskAndLoad(taskId)
      pulseFocus()
    },
    [pulseFocus, selectTaskAndLoad],
  )

  useEffect(() => {
    let cancelled = false

    void (async () => {
      await bootstrapDemoWorkspace()
      if (cancelled) return

      await loadProjects()
      await loadAgents()
      await loadTaskCategoryCatalog()
      await loadForestView()
    })()

    return () => {
      cancelled = true
    }
  }, [loadAgents, loadForestView, loadProjects, loadTaskCategoryCatalog])

  useEffect(() => {
    if (!activeProjectId) return

    void loadDockItems(activeProjectId)
    void persistActiveProject(activeProjectId)
  }, [activeProjectId, loadDockItems])

  return (
    <NodeRefsProvider>
      <AppShell
        overlay={
          <>
            <NewTaskModal />
            <NewWorktreeModal />
            <AddProgressModal />
            <SplitTaskDrawer />
            <CloseTaskConfirmation />
            <TaskLabelsModal />
          </>
        }
      >
        <ForestCanvas
          resetKey={activeForestView?.project.id ?? 'none'}
          fitRequestKey={activePage === 'tree' ? `tree:${activeForestView?.project.id ?? 'none'}` : 'inactive'}
          onBackgroundClick={handleBackgroundClick}
        >
          {!activeForestView ? (
            <div className="empty-state" style={{ textAlign: 'center', minWidth: 320 }}>
              No worktree selected.
            </div>
          ) : (
            <ProjectTree
              key={activeForestView.project.id}
              forestView={activeForestView}
              allTasks={tasks}
              isProjectSelected={activeProjectId === activeForestView.project.id && selectedTaskId === null}
              selectedTaskId={selectedTaskId}
              focusPulse={focusPulse}
              detailDrawerOpen={detailPanelOpen}
              index={0}
              onProjectClick={handleProjectClick}
              onTaskClick={handleTaskClick}
            />
          )}
        </ForestCanvas>
      </AppShell>
    </NodeRefsProvider>
  )
}
