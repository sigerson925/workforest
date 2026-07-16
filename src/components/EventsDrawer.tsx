import { useEffect, useRef } from 'react'
import { useTaskStore } from '../store/task-store'
import { useUIStore } from '../store/ui-store'
import { CloseIcon } from './icons/workforest-icons'

export function EventsDrawer() {
  const eventsDrawerOpen = useUIStore((state) => state.eventsDrawerOpen)
  const closeEventsDrawer = useUIStore((state) => state.closeEventsDrawer)
  const recentEventViews = useTaskStore((state) => state.recentEventViews)
  const drawerRef = useRef<HTMLElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && eventsDrawerOpen) {
        closeEventsDrawer()
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [closeEventsDrawer, eventsDrawerOpen])

  useEffect(() => {
    if (!eventsDrawerOpen) return
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const frame = window.requestAnimationFrame(() => {
      drawerRef.current?.querySelector<HTMLButtonElement>('button[aria-label="Close recent events"]')?.focus()
    })

    return () => {
      window.cancelAnimationFrame(frame)
      const previousFocus = previousFocusRef.current
      previousFocusRef.current = null
      if (previousFocus?.isConnected) {
        previousFocus.focus()
      }
    }
  }, [eventsDrawerOpen])

  return (
    <aside
      ref={drawerRef}
      className={`events-drawer${eventsDrawerOpen ? ' open' : ''}`}
      aria-hidden={!eventsDrawerOpen}
      inert={!eventsDrawerOpen}
    >
      <header className="events-header">
        <h2>Recent Events</h2>
        <button type="button" className="subtle-icon" onClick={closeEventsDrawer} aria-label="Close recent events">
          <CloseIcon />
        </button>
      </header>
      <div className="events-content">
        {recentEventViews.length === 0 ? (
          <p className="empty-state">No events yet.</p>
        ) : (
          recentEventViews.map((event) => (
            <article key={event.eventId} className="timeline-item">
              <span className={`timeline-dot ${event.dotStyle}`} />
              <h3 className="event-title truncate" title={event.displayText}>
                {event.displayText}
              </h3>
              <div className="event-meta">{event.createdAtRelative}</div>
            </article>
          ))
        )}
      </div>
    </aside>
  )
}
