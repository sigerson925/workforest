import { describe, expect, it } from 'vitest'
import {
  collapseIslandPreview,
  closeWorkForest,
  endIslandDrag,
  expandIslandPreview,
  initializeDockedWindow,
  persistActiveProject,
  restoreQueueFromIsland,
  restoreExpandedShell,
  startIslandDrag,
  syncAlwaysOnTop,
  syncDesktopShellMode,
  updateIslandDrag,
} from '../../utils/desktop-window'

describe('desktop window adapter', () => {
  it('is a no-op in browser-compatible environments without Tauri internals', async () => {
    expect(typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)).toBe(true)

    await expect(initializeDockedWindow()).resolves.toBeUndefined()
    await expect(syncDesktopShellMode({ activePage: 'queue', windowMode: 'expanded' })).resolves.toBeUndefined()
    await expect(syncAlwaysOnTop(true)).resolves.toBeUndefined()
    await expect(persistActiveProject('project-1')).resolves.toBeUndefined()
    await expect(expandIslandPreview()).resolves.toBeUndefined()
    await expect(collapseIslandPreview()).resolves.toBeUndefined()
    await expect(startIslandDrag({ screenX: 10, screenY: 20 })).resolves.toBeUndefined()
    await expect(updateIslandDrag({ screenX: 12, screenY: 24 })).resolves.toBeUndefined()
    await expect(endIslandDrag()).resolves.toBeUndefined()
    await expect(restoreQueueFromIsland()).resolves.toBeUndefined()
    await expect(restoreExpandedShell()).resolves.toBeUndefined()
    await expect(closeWorkForest()).resolves.toBeUndefined()
  })
})
