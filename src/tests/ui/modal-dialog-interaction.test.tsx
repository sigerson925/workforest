/** @vitest-environment jsdom */

import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ModalDialog } from '../../components/modals/ModalDialog'

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function ModalHarness() {
  const [open, setOpen] = useState(false)

  return (
    <div data-testid="app-shell">
      <button type="button" data-testid="trigger" onClick={() => setOpen(true)}>
        Open dialog
      </button>
      <button type="button" data-testid="fallback">
        More actions
      </button>
      {open ? (
        <ModalDialog
          title="Edit task"
          closeLabel="Close task editor"
          onClose={() => setOpen(false)}
          initialFocusSelector="[data-testid='field']"
          fallbackFocusSelector="[data-testid='fallback']"
        >
          <input data-testid="field" aria-label="Task title" />
          <button type="button" data-testid="save">
            Save
          </button>
        </ModalDialog>
      ) : null}
    </div>
  )
}

describe('ModalDialog interaction contract', () => {
  let host: HTMLDivElement
  let root: Root

  beforeEach(() => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0)
      return 1
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)

    act(() => root.render(<ModalHarness />))
  })

  afterEach(() => {
    act(() => root.unmount())
    host.remove()
    vi.restoreAllMocks()
  })

  function openDialog() {
    const trigger = host.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!
    trigger.focus()
    act(() => trigger.click())
    return trigger
  }

  it('labels the dialog, focuses the preferred field, and makes background siblings inert', () => {
    openDialog()

    const dialog = host.querySelector<HTMLElement>('[role="dialog"]')!
    const field = host.querySelector<HTMLInputElement>('[data-testid="field"]')!
    const trigger = host.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!

    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy()
    expect(document.activeElement).toBe(field)
    expect(trigger.inert).toBe(true)
  })

  it('traps Tab navigation at both ends of the dialog', () => {
    openDialog()

    const close = host.querySelector<HTMLButtonElement>('[aria-label="Close task editor"]')!
    const save = host.querySelector<HTMLButtonElement>('[data-testid="save"]')!

    save.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(close)

    close.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(save)
  })

  it('closes on Escape and restores focus to the trigger', () => {
    const trigger = openDialog()

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })

    expect(host.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)
    expect(trigger.inert).not.toBe(true)
  })

  it('uses a visible fallback when the original trigger becomes hidden', () => {
    const trigger = openDialog()
    const fallback = host.querySelector<HTMLButtonElement>('[data-testid="fallback"]')!
    trigger.hidden = true

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })

    expect(document.activeElement).toBe(fallback)
  })

  it('closes only when the backdrop itself is pressed', () => {
    const trigger = openDialog()
    const dialog = host.querySelector<HTMLElement>('[role="dialog"]')!
    const backdrop = host.querySelector<HTMLElement>('.modal-backdrop')!

    act(() => dialog.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })))
    expect(host.querySelector('[role="dialog"]')).not.toBeNull()

    act(() => backdrop.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })))
    expect(host.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })
})
