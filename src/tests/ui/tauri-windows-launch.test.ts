import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Tauri Windows launch entry', () => {
  const shellLayout = JSON.parse(readFileSync(join(process.cwd(), 'src/shared/shell-layout.json'), 'utf8')) as {
    queueWindowWidth: number
  }

  it('uses the Windows GUI subsystem for release builds', () => {
    const main = readFileSync(join(process.cwd(), 'src-tauri/src/main.rs'), 'utf8')

    expect(main).toContain('#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]')
  })

  it('starts the main window at the compact queue width', () => {
    const config = JSON.parse(readFileSync(join(process.cwd(), 'src-tauri/tauri.conf.json'), 'utf8')) as {
      app: { windows: Array<{ label: string; width: number; minWidth: number }> }
    }
    const mainWindow = config.app.windows.find((windowConfig) => windowConfig.label === 'main')

    expect(mainWindow?.width).toBe(shellLayout.queueWindowWidth)
    expect(mainWindow?.minWidth).toBe(shellLayout.queueWindowWidth)
  })
})
