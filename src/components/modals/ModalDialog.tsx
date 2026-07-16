import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react'
import { CloseIcon } from '../icons/workforest-icons'

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !element.hidden && element.getAttribute('aria-hidden') !== 'true',
  )
}

export function ModalDialog({
  title,
  closeLabel,
  onClose,
  children,
  wide = false,
  initialFocusSelector,
  fallbackFocusSelector,
  className,
}: {
  title: string
  closeLabel: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
  initialFocusSelector?: string
  fallbackFocusSelector?: string
  className?: string
}) {
  const titleId = useId()
  const backdropRef = useRef<HTMLDivElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const backdrop = backdropRef.current
    const parent = backdrop?.parentElement
    const inertSiblings = parent
      ? Array.from(parent.children).filter((element): element is HTMLElement => element instanceof HTMLElement && element !== backdrop)
      : []
    const previousInertValues = inertSiblings.map((element) => element.inert)

    inertSiblings.forEach((element) => {
      element.inert = true
    })

    const frame = window.requestAnimationFrame(() => {
      const dialog = dialogRef.current
      if (!dialog) return
      const preferred = initialFocusSelector ? dialog.querySelector<HTMLElement>(initialFocusSelector) : null
      ;(preferred ?? getFocusableElements(dialog)[0] ?? dialog).focus()
    })

    const handleKeyDown = (event: KeyboardEvent) => {
      const dialog = dialogRef.current
      if (!dialog) return

      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
        return
      }

      if (event.key !== 'Tab') return
      const focusable = getFocusableElements(dialog)
      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('keydown', handleKeyDown, true)
      inertSiblings.forEach((element, index) => {
        element.inert = previousInertValues[index]
      })
      const previousFocusIsAvailable =
        previousFocus?.isConnected &&
        !previousFocus.hidden &&
        !previousFocus.closest('[hidden], [aria-hidden="true"], [inert]')
      const fallbackFocus = fallbackFocusSelector
        ? document.querySelector<HTMLElement>(fallbackFocusSelector)
        : null
      ;(previousFocusIsAvailable ? previousFocus : fallbackFocus)?.focus()
    }
  }, [fallbackFocusSelector, initialFocusSelector, onClose])

  const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  return (
    <div ref={backdropRef} className="modal-backdrop" onMouseDown={handleBackdropMouseDown}>
      <div
        ref={dialogRef}
        className={`modal-card${wide ? ' modal-card--wide' : ''}${className ? ` ${className}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="modal-card__header">
          <h3 id={titleId}>{title}</h3>
          <button type="button" className="subtle-icon" onClick={onClose} aria-label={closeLabel}>
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
