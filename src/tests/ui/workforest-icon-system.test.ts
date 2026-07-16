/// <reference types="node" />

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const topBarSource = readFileSync('src/components/TopBar.tsx', 'utf8')
const trunkPillSource = readFileSync('src/components/nodes/TrunkPill.tsx', 'utf8')
const activeLeafSidebarSource = readFileSync('src/components/ActiveLeafSidebar.tsx', 'utf8')
const dockCardSource = readFileSync('src/components/DockCard.tsx', 'utf8')
const closedArchiveSource = readFileSync('src/components/ClosedTaskArchive.tsx', 'utf8')
const closedPillSource = readFileSync('src/components/nodes/ClosedPill.tsx', 'utf8')
const worktreesDrawerSource = readFileSync('src/components/WorktreesDrawer.tsx', 'utf8')
const eventsDrawerSource = readFileSync('src/components/EventsDrawer.tsx', 'utf8')
const taskDetailDrawerSource = readFileSync('src/components/TaskDetailDrawer.tsx', 'utf8')
const iconSource = readFileSync('src/components/icons/workforest-icons.tsx', 'utf8')
const indexHtmlSource = readFileSync('index.html', 'utf8')

function expectFileMatchesLightIcon(targetPath: string, sourcePath: string) {
  expect(existsSync(targetPath)).toBe(true)
  expect(readFileSync(targetPath).equals(readFileSync(sourcePath))).toBe(true)
}

describe('WorkForest shared icons', () => {
  it('uses shared polished icons for repeated WorkForest symbols', () => {
    expect(topBarSource).toContain("from './icons/workforest-icons'")
    expect(trunkPillSource).toContain("from '../icons/workforest-icons'")

    const combined = `${topBarSource}\n${trunkPillSource}`
    expect(combined).not.toContain('M12 3v18')
    expect(combined).not.toContain('M7 9V4h10v5l2 4')
    expect(combined).not.toContain('M6 15v-3h12v3')
  })

  it('uses provided WorkForest icon assets for the app mark and favicon', () => {
    expect(iconSource).toContain('src="/workforest_icon_64.png"')
    expect(iconSource).toContain('srcSet="/workforest_icon_32.png 32w, /workforest_icon_64.png 64w, /workforest_icon_128.png 128w"')
    expect(iconSource).toContain('className="workforest-mark-icon"')
    expect(iconSource).not.toContain('M12 4.25v15.5')
    expect(indexHtmlSource).toContain('href="/workforest.ico"')
    expect(indexHtmlSource).toContain('href="/workforest_icon_32.png"')
    expect(indexHtmlSource).toContain('href="/workforest_icon_24.png"')
    expect(indexHtmlSource).toContain('href="/workforest_icon_16.png"')
    expect(indexHtmlSource).toContain('href="/workforest_icon_256.png"')
    expect(existsSync('public/workforest_icon_64.png')).toBe(true)
    expect(existsSync('public/workforest.ico')).toBe(true)
  })

  it('uses the shared toolbar icons for the queue, tree, and pin toolbar buttons', () => {
    expect(iconSource).toContain("from './WorkforestToolbarIcon'")
    expect(iconSource).toContain('export function ToolbarListModeIcon')
    expect(iconSource).toContain('name="list-mode"')
    expect(iconSource).toContain('export function ToolbarTreeModeIcon')
    expect(iconSource).toContain('name="tree-mode"')
    expect(iconSource).toContain('export function ToolbarPinTopIcon')
    expect(iconSource).toContain('name="pin-top"')

    expect(topBarSource).toContain('ToolbarListModeIcon')
    expect(topBarSource).toContain('ToolbarTreeModeIcon')
    expect(topBarSource).toContain('ToolbarPinTopIcon')
    expect(topBarSource).not.toContain('<QueueStackIcon />')
    expect(topBarSource).not.toContain('<WorktreeMapIcon />')
    expect(topBarSource).not.toContain('<PushPinIcon />')
  })

  it('keeps public and Tauri WorkForest icon assets in sync', () => {
    for (const size of [16, 24, 32, 48, 64, 128, 256, 512, 1024]) {
      const publicIcon = join('public', `workforest_icon_${size}.png`)
      expectFileMatchesLightIcon(join('src-tauri', 'icons', `workforest_icon_${size}.png`), publicIcon)
    }

    expectFileMatchesLightIcon(join('src-tauri', 'icons', 'workforest.ico'), join('public', 'workforest.ico'))
    expectFileMatchesLightIcon(join('src-tauri', 'icons', 'icon.ico'), join('public', 'workforest.ico'))
  })

  it('centralizes repeated shell and drawer action icons', () => {
    expect(iconSource).toContain('export function SearchIcon')
    expect(iconSource).toContain('export function BellIcon')
    expect(iconSource).toContain('export function CloseIcon')
    expect(iconSource).toContain('export function EyeIcon')
    expect(iconSource).toContain('export function TrashIcon')
    expect(iconSource).toContain('export function CalendarIcon')
    expect(iconSource).toContain('export function ProgressLogIcon')
    expect(iconSource).toContain('export function ProjectIcon')
    expect(iconSource).toContain('export function CheckIcon')
    expect(iconSource).toContain('export function PushPinIcon')
    expect(iconSource).toContain('M12 3.5v11.5')
    expect(iconSource).toContain('M8 7.5h8')

    expect(topBarSource).toContain('SearchIcon')
    expect(topBarSource).toContain('BellIcon')
    expect(topBarSource).toContain('CloseIcon')
    expect(topBarSource).toContain('MoreIcon')
    expect(activeLeafSidebarSource).toContain("from './icons/workforest-icons'")
    expect(dockCardSource).toContain("from './icons/workforest-icons'")
    expect(closedArchiveSource).toContain("from './icons/workforest-icons'")
    expect(closedPillSource).toContain("from '../icons/workforest-icons'")
    expect(worktreesDrawerSource).toContain("from './icons/workforest-icons'")
    expect(eventsDrawerSource).toContain("from './icons/workforest-icons'")
    expect(taskDetailDrawerSource).toContain("from './icons/workforest-icons'")

    const combined = `${topBarSource}\n${activeLeafSidebarSource}\n${dockCardSource}\n${closedArchiveSource}\n${closedPillSource}\n${worktreesDrawerSource}\n${eventsDrawerSource}\n${taskDetailDrawerSource}`
    expect(combined).not.toContain('function EyeIcon')
    expect(combined).not.toContain('function EyeOffIcon')
    expect(combined).not.toContain('function TrashIcon')
    expect(combined).not.toContain('function MenuIcon')
    expect(combined).not.toContain('function MinimizeIcon')
    expect(combined).not.toContain('M22 12h-4l-3 9L9 3l-3 9H2')
    expect(combined).not.toContain('polyline points="22 12 18 12 15 21 9 3 6 12 2 12"')
  })
})
