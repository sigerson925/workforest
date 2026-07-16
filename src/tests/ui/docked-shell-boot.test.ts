import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const appShellSource = readFileSync('src/components/layout/AppShell.tsx', 'utf8')

describe('docked shell boot synchronization', () => {
  it('does not sync the default page to the desktop window before initialization finishes', () => {
    expect(appShellSource).toContain('const [desktopShellReady, setDesktopShellReady] = useState(false)')
    expect(appShellSource).toContain('if (!desktopShellReady) return')
    expect(appShellSource).toContain('setDesktopShellReady(true)')
  })

  it('marks the document window mode so island transparent regions stay visually empty', () => {
    expect(appShellSource).toContain('data-workforest-window-mode')
    expect(appShellSource).toContain("document.documentElement.dataset.workforestWindowMode = windowMode")
    expect(appShellSource).toContain("document.body.dataset.workforestWindowMode = windowMode")
  })

  it('debounces island pointer leave events caused by native resize during hover expand', () => {
    expect(appShellSource).toContain('ISLAND_EXPAND_STABILIZE_MS')
    expect(appShellSource).toContain('ISLAND_COLLAPSE_DELAY_MS')
    expect(appShellSource).toContain('expandStartedAtRef')
    expect(appShellSource).toContain('getIslandPointerLeaveCollapseDelay')
    expect(appShellSource).toContain('islandButtonRef')
    expect(appShellSource).toContain("matches(':hover')")
    expect(appShellSource).toContain('getIslandHoverNow()')
    expect(appShellSource).toContain('collapseTimerRef.current = window.setTimeout')
    expect(appShellSource).toContain('elapsedSinceExpandMs')
    expect(appShellSource).toContain('stabilizeMs: ISLAND_EXPAND_STABILIZE_MS')
    expect(appShellSource).toContain('collapseDelayMs: ISLAND_COLLAPSE_DELAY_MS')
    expect(appShellSource).not.toContain(`clearCollapseTimer()
        collapseIslandPreviewState()
        void collapseIslandPreview()`)
  })
})
