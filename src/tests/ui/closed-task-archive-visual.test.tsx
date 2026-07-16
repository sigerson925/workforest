import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ClosedTaskArchiveSection } from '../../components/ClosedTaskArchive'
import type { ClosedTaskArchiveView } from '../../domain/models'

const archive: ClosedTaskArchiveView = {
  closedCount: 2,
  roots: [
    {
      taskId: 'closed-parent',
      projectId: 'project-1',
      projectName: 'Project One',
      taskTitle: 'Closed Parent',
      category: {
        id: 'docs',
        label: 'Docs',
        className: 'task-category--docs',
        textColor: '#5856d6',
        backgroundColor: 'rgba(88, 86, 214, 0.08)',
        borderColor: 'transparent',
      },
      dueDate: '2026-06-21',
      dueDateLabel: 'Jun 21',
      dueDateTone: 'closed',
      progressEntryCount: 2,
      closedAt: '2026-06-22T00:00:00.000Z',
      closedAtLabel: 'Jun 22',
      depth: 0,
      searchableText: 'closed parent',
      children: [
        {
          taskId: 'closed-child',
          projectId: 'project-1',
          projectName: 'Project One',
          taskTitle: 'Closed Child',
          category: {
            id: 'ui_ux',
            label: 'UI/UX',
            className: 'task-category--ui-ux',
            textColor: '#6757e8',
            backgroundColor: 'rgba(103, 87, 232, 0.10)',
            borderColor: 'transparent',
          },
          dueDate: undefined,
          dueDateLabel: 'Infinite',
          dueDateTone: 'infinite',
          progressEntryCount: 0,
          closedAt: '2026-06-22T00:00:00.000Z',
          closedAtLabel: 'Jun 22',
          depth: 1,
          searchableText: 'closed child',
          children: [],
        },
      ],
    },
  ],
}

describe('ClosedTaskArchiveSection', () => {
  it('renders a default-open archive with count and closed hierarchy rows', () => {
    const markup = renderToStaticMarkup(
      <ClosedTaskArchiveSection
        archive={archive}
        selectedTaskId="closed-child"
        isOpen
        onToggle={() => undefined}
        onSelectTask={() => undefined}
      />,
    )

    expect(markup).toContain('Closed Tasks Archive')
    expect(markup).toContain('2')
    expect(markup).toContain('Closed Parent')
    expect(markup).toContain('Closed Child')
    expect(markup).not.toContain('AGT-')
    expect(markup).toContain('selected')
    expect(markup).toContain('closed-archive-tree-node')
    expect(markup).toContain('closed-archive-checkbox')
    expect(markup).toContain('closed-archive-content')
    expect(markup).toContain('closed-archive-title-row')
    expect(markup).toContain('closed-archive-meta')
    expect(markup).toContain('closed-archive-tree-node--last')
    expect(markup).toContain('--archive-depth:1')
    expect(markup).toContain('--closed-checkbox-fill:#5856d6')
    expect(markup).toContain('--closed-checkbox-check:#ffffff')
    expect(markup).toContain('--closed-checkbox-fill:#6757e8')
    expect(markup).toContain('>Docs<')
    expect(markup).toContain('>UI/UX<')
  })

  it('renders an empty archive state', () => {
    const markup = renderToStaticMarkup(
      <ClosedTaskArchiveSection
        archive={{ closedCount: 0, roots: [] }}
        selectedTaskId={null}
        isOpen
        onToggle={() => undefined}
        onSelectTask={() => undefined}
      />,
    )

    expect(markup).toContain('No completed tasks yet.')
  })

  it('renders completed archive task titles with a readable strikethrough treatment', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8')

    expect(styles).not.toMatch(/\.branch-card\.closed\s+\.branch-title\s*\{[^}]*line-through/s)
    expect(styles).toMatch(/\.closed-archive-title\s*\{[^}]*text-decoration:\s*line-through/s)
    expect(styles).toMatch(/\.closed-archive-title\s*\{[^}]*text-decoration-color:\s*#d1d5db/s)
  })

  it('uses category variables for completed archive checkbox colors', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8')

    expect(styles).toMatch(/\.closed-archive-checkbox\s*\{[^}]*background:\s*var\(--closed-checkbox-fill,\s*#eef1f3\)/s)
    expect(styles).toMatch(
      /\.closed-archive-checkbox\s*\{[^}]*border-color:\s*var\(--closed-checkbox-fill,\s*rgba\(83,\s*96,\s*111,\s*0\.28\)\)/s,
    )
    expect(styles).toMatch(/\.closed-archive-checkbox\s*\{[^}]*color:\s*var\(--closed-checkbox-check,\s*var\(--closed\)\)/s)
    expect(styles).toMatch(/\.closed-archive-checkbox svg\s*\{[^}]*width:\s*10px/s)
    expect(styles).toMatch(/\.closed-archive-checkbox svg\s*\{[^}]*height:\s*10px/s)
    expect(styles).toMatch(/\.closed-archive-checkbox svg\s*\{[^}]*stroke-width:\s*3/s)
  })
})
