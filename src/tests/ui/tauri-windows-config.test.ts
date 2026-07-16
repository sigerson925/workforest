import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Tauri Windows configuration', () => {
  it('adds package scripts for desktop development and Windows bundling', () => {
    const packageJson = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
      scripts: Record<string, string>
      devDependencies: Record<string, string>
    }

    expect(packageJson.scripts['tauri:dev']).toBe('tauri dev')
    expect(packageJson.scripts['tauri:build']).toBe('tauri build')
    expect(packageJson.devDependencies['@tauri-apps/cli']).toBeTruthy()
  })

  it('configures a borderless always-on-top WorkForest window and NSIS bundle', () => {
    const configPath = join(process.cwd(), 'src-tauri', 'tauri.conf.json')

    expect(existsSync(configPath)).toBe(true)

    const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
      productName: string
      app: {
        windows: Array<{
          title: string
          decorations: boolean
          alwaysOnTop: boolean
        }>
      }
      bundle: {
        targets: string[]
        icon: string[]
        windows: {
          nsis: {
            installerIcon: string
          }
        }
      }
    }

    expect(config.productName).toBe('WorkForest')
    expect(config.app.windows[0]).toMatchObject({
      title: 'WorkForest',
      decorations: false,
      alwaysOnTop: true,
    })
    expect(config.bundle.targets).toContain('nsis')
    expect(config.bundle.icon).toEqual(
      expect.arrayContaining([
        'icons/workforest.ico',
        'icons/workforest_icon_24.png',
        'icons/workforest_icon_32.png',
        'icons/workforest_icon_128.png',
        'icons/workforest_icon_256.png',
      ]),
    )
    expect(config.bundle.windows.nsis.installerIcon).toBe('icons/workforest.ico')
    expect(existsSync(join(process.cwd(), 'src-tauri', 'icons', 'workforest.ico'))).toBe(true)
  })

  it('sets the runtime main window icon from the bundled default icon', () => {
    const libSource = readFileSync(join(process.cwd(), 'src-tauri', 'src', 'lib.rs'), 'utf8')

    expect(libSource).toContain('use tauri::Manager;')
    expect(libSource).toContain('.setup(|app|')
    expect(libSource).toContain('app.default_window_icon().cloned()')
    expect(libSource).toContain('app.get_webview_window("main")')
    expect(libSource).toContain('main_window.set_icon(icon)')
  })

  it('grants the window APIs needed for dock resize, snap, drag, and pin controls', () => {
    const capabilityPath = join(process.cwd(), 'src-tauri', 'capabilities', 'default.json')
    const capability = JSON.parse(readFileSync(capabilityPath, 'utf8')) as {
      permissions: string[]
    }

    expect(capability.permissions).toEqual(
      expect.arrayContaining([
        'core:window:allow-current-monitor',
        'core:window:allow-set-size',
        'core:window:allow-set-min-size',
        'core:window:allow-set-max-size',
        'core:window:allow-set-position',
        'core:window:allow-outer-size',
        'core:window:allow-set-always-on-top',
        'core:window:allow-start-dragging',
        'core:window:allow-start-resize-dragging',
      ]),
    )
  })
})
