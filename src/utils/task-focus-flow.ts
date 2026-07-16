export type FocusTaskInTreeInput = {
  taskId: string
  projectId: string
  expandProject: (projectId: string) => void
  selectTaskAndLoad: (taskId: string) => Promise<void>
  focusTaskNode: (taskId: string) => boolean
  pulseFocus: () => void
  defer?: (callback: () => void) => void
}

function deferToNextFrame(callback: () => void) {
  window.setTimeout(callback, 0)
}

export async function focusTaskInTree({
  taskId,
  projectId,
  expandProject,
  selectTaskAndLoad,
  focusTaskNode,
  pulseFocus,
  defer = deferToNextFrame,
}: FocusTaskInTreeInput): Promise<void> {
  expandProject(projectId)
  await selectTaskAndLoad(taskId)

  defer(() => {
    if (focusTaskNode(taskId)) {
      pulseFocus()
    }
  })
}
