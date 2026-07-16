import { useState } from 'react'
import { useTaskStore } from '../../store/task-store'
import { useUIStore } from '../../store/ui-store'
import { ModalDialog } from './ModalDialog'

export function AddProgressModal() {
  const activeModal = useUIStore((state) => state.activeModal)
  const closeModal = useUIStore((state) => state.closeModal)
  const detail = useTaskStore((state) => state.selectedTaskDetail)
  const addProgress = useTaskStore((state) => state.addProgress)
  const [actorName, setActorName] = useState('Human Owner')
  const [content, setContent] = useState('')

  if (activeModal !== 'add_progress') return null

  const canAddProgress = Boolean(detail?.permissions.canAddProgress)

  return (
    <ModalDialog title="Add Progress" closeLabel="Close add progress" onClose={closeModal} initialFocusSelector="textarea[required]">
        <p className="modal-note">{detail?.task.title ?? 'Select a task before adding progress.'}</p>
        <form
          className="modal-form"
          onSubmit={async (event) => {
            event.preventDefault()
            if (!detail || !canAddProgress) {
              closeModal()
              return
            }

            await addProgress({
              taskId: detail.task.id,
              actorType: 'user',
              actorName,
              content,
            })

            setContent('')
            closeModal()
          }}
        >
          <label>
            <span>Actor</span>
            <input value={actorName} onChange={(event) => setActorName(event.target.value)} />
          </label>
          <label>
            <span>Notes</span>
            <textarea value={content} onChange={(event) => setContent(event.target.value)} required />
          </label>
          <div className="modal-actions">
            <button type="button" className="button" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="button button--primary" disabled={!canAddProgress}>
              Add Update
            </button>
          </div>
        </form>
    </ModalDialog>
  )
}
