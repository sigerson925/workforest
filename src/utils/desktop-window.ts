import type { PointerEvent as ReactPointerEvent } from 'react'
import type { ActivePage, DesktopShellState, ShellPreferences } from './docked-window'
import { useUIStore } from '../store/ui-store'

type Invoke = <T = unknown>(command: string, args?: Record<string, unknown>) => Promise<T>

type ApplyShellPreferencesOptions = {
  applyActivePage?: boolean
}

let latestShellRequestId = 0

async function getTauriInvoke(): Promise<Invoke | null> {
  if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) return null

  try {
    const { invoke } = await import('@tauri-apps/api/core')
    return invoke as Invoke
  } catch {
    return null
  }
}

async function invokeDesktop<T>(command: string, args?: Record<string, unknown>): Promise<T | null> {
  const invoke = await getTauriInvoke()
  if (!invoke) return null

  try {
    return await invoke<T>(command, args)
  } catch {
    return null
  }
}

function applyShellPreferences(
  preferences: ShellPreferences | null | undefined,
  options: ApplyShellPreferencesOptions = { applyActivePage: false },
) {
  if (!preferences) return
  useUIStore.getState().hydrateShellPreferences(preferences, options)
}

export async function initializeDockedWindow(): Promise<void> {
  const requestId = ++latestShellRequestId
  const result = await invokeDesktop<{ preferences: ShellPreferences; activePage: ActivePage }>('initialize_shell')
  if (!result || requestId !== latestShellRequestId) return

  useUIStore.getState().hydrateShellPreferences(
    {
      ...result.preferences,
      lastExpandedPage: result.activePage,
    },
    { applyActivePage: true },
  )
}

export async function syncDesktopShellMode(shellState: DesktopShellState): Promise<void> {
  const requestId = ++latestShellRequestId
  if (shellState.windowMode === 'island') {
    await invokeDesktop('enter_island_mode')
    return
  }

  const preferences = await invokeDesktop<ShellPreferences>('set_shell_page', { page: shellState.activePage })
  if (requestId !== latestShellRequestId) return
  applyShellPreferences(preferences, { applyActivePage: false })
}

export async function expandIslandPreview(): Promise<void> {
  await invokeDesktop('expand_island_preview')
}

export async function collapseIslandPreview(): Promise<void> {
  await invokeDesktop('collapse_island_preview')
}

export async function restoreQueueFromIsland(): Promise<void> {
  const requestId = ++latestShellRequestId
  const preferences = await invokeDesktop<ShellPreferences>('restore_queue_from_island')
  if (requestId !== latestShellRequestId) return
  applyShellPreferences(preferences, { applyActivePage: true })
}

export async function startIslandDrag(event?: PointerLike): Promise<void> {
  if (!event || typeof window === 'undefined') return

  await invokeDesktop('start_island_drag', { screenX: event.screenX, screenY: event.screenY })
}

export async function updateIslandDrag(event?: PointerLike): Promise<void> {
  if (!event || typeof window === 'undefined') return

  await invokeDesktop('update_island_drag', { screenX: event.screenX, screenY: event.screenY })
}

export async function endIslandDrag(): Promise<void> {
  applyShellPreferences(await invokeDesktop<ShellPreferences>('end_island_drag'))
}

export async function syncAlwaysOnTop(alwaysOnTop: boolean): Promise<void> {
  applyShellPreferences(await invokeDesktop<ShellPreferences>('set_always_on_top', { alwaysOnTop }))
}

export async function persistActiveProject(activeProjectId: string | null): Promise<void> {
  applyShellPreferences(
    await invokeDesktop<ShellPreferences>('save_active_project', { activeProjectId }),
  )
}

export async function closeWorkForest(): Promise<void> {
  await invokeDesktop('close_workforest')
}

export async function restoreExpandedShell(): Promise<void> {
  const requestId = ++latestShellRequestId
  const preferences = await invokeDesktop<ShellPreferences>('restore_expanded_shell')
  if (requestId !== latestShellRequestId) return
  applyShellPreferences(preferences, { applyActivePage: true })
}

type PointerLike = Pick<PointerEvent | ReactPointerEvent, 'screenX' | 'screenY'>

function addPointerLifecycle(
  update: (event: PointerEvent) => void,
  end: (event: PointerEvent) => void,
) {
  window.addEventListener('pointermove', update)
  window.addEventListener('pointerup', end, { once: true })
  window.addEventListener('pointercancel', end, { once: true })
}

function removePointerLifecycle(
  update: (event: PointerEvent) => void,
  end: (event: PointerEvent) => void,
) {
  window.removeEventListener('pointermove', update)
  window.removeEventListener('pointerup', end)
  window.removeEventListener('pointercancel', end)
}

export async function startWindowDrag(event?: PointerLike): Promise<void> {
  if (!event || typeof window === 'undefined') return

  await invokeDesktop('start_custom_window_drag', { screenX: event.screenX, screenY: event.screenY })

  const update = (pointerEvent: PointerEvent) => {
    void invokeDesktop('update_custom_window_drag', {
      screenX: pointerEvent.screenX,
      screenY: pointerEvent.screenY,
    })
  }
  const end = () => {
    removePointerLifecycle(update, end)
    void invokeDesktop('end_custom_window_drag')
  }
  addPointerLifecycle(update, end)
}

export async function startVerticalResize(direction: 'North' | 'South', event?: PointerLike): Promise<void> {
  if (!event || typeof window === 'undefined') return

  await invokeDesktop('start_vertical_resize', {
    edge: direction === 'North' ? 'north' : 'south',
    screenY: event.screenY,
  })

  const update = (pointerEvent: PointerEvent) => {
    void invokeDesktop('update_vertical_resize', { screenY: pointerEvent.screenY })
  }
  const end = () => {
    removePointerLifecycle(update, end)
    void invokeDesktop<ShellPreferences>('end_vertical_resize').then(applyShellPreferences)
  }
  addPointerLifecycle(update, end)
}

export async function startTreeWidthResize(event?: PointerLike): Promise<void> {
  if (!event || typeof window === 'undefined') return

  await invokeDesktop('start_tree_width_resize', { screenX: event.screenX })

  const update = (pointerEvent: PointerEvent) => {
    void invokeDesktop('update_tree_width_resize', { screenX: pointerEvent.screenX })
  }
  const end = () => {
    removePointerLifecycle(update, end)
    void invokeDesktop<ShellPreferences>('end_tree_width_resize').then(applyShellPreferences)
  }
  addPointerLifecycle(update, end)
}
