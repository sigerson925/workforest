import { useTaskStore } from '../../store/task-store'
import { useUIStore } from '../../store/ui-store'
import { ModalDialog } from './ModalDialog'

export function CloseTaskConfirmation() {
  const activeModal = useUIStore((state) => state.activeModal)
  const closeModal = useUIStore((state) => state.closeModal)
  const detail = useTaskStore((state) => state.selectedTaskDetail)
  const closeTask = useTaskStore((state) => state.closeTask)

  if (activeModal !== 'close_task') return null

  const canClose = Boolean(detail?.permissions.canClose)

  return (
    <ModalDialog title="Close Task" closeLabel="Close confirmation" onClose={closeModal} initialFocusSelector=".modal-actions .button">
        <p className="modal-note">
          {canClose
            ? 'This task will leave the active leaf queue and may auto-close ancestor tasks.'
            : detail?.closeDisabledReason ?? 'This task cannot be closed yet.'}
        </p>
        <div className="modal-actions">
          <button type="button" className="button" onClick={closeModal}>
            Cancel
          </button>
          <button
            type="button"
            className="button button--danger"
            disabled={!canClose || !detail}
            onClick={async () => {
              if (!detail) return
              await closeTask(detail.task.id)
              closeModal()
            }}
          >
            Close Task
          </button>
        </div>
    </ModalDialog>
  )
}
