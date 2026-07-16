import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ActiveLeafQueueRowVisual, ClosedTaskArchiveNodeVisual } from '../../components/DockCard'
import { NodeRefsProvider } from '../../components/NodeRefsContext'
import { FocalCard } from '../../components/nodes/FocalCard'
import { PillNode } from '../../components/nodes/PillNode'
import type { ActiveLeafDockCard, ClosedTaskArchiveNode } from '../../domain/models'

const card: ActiveLeafDockCard = {
  taskId: 'task-1',
  projectId: 'project-1',
  projectName: 'WorkForest Demo',
  taskTitle: 'Core Logic',
  category: {
    id: 'bug',
    label: 'Bug',
    className: 'task-category--bug',
    textColor: '#ff3b30',
    backgroundColor: 'rgba(255, 59, 48, 0.08)',
    borderColor: 'transparent',
  },
  priority: 'P0',
  latestProgressSummary: 'Seeded the core logic slice',
  progressEntryCount: 3,
  dueDate: '2026-06-21',
  dueDateLabel: '6 days left',
  dueDateTone: 'upcoming',
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedAtLabel: 'Jan 1',
  updatedAtRelative: '2 days ago',
  searchableText: 'core logic bug workforest demo 6 days left',
}

const closedNode: ClosedTaskArchiveNode = {
  taskId: 'closed-task',
  projectId: 'project-1',
  projectName: 'WorkForest Demo',
  taskTitle: 'Closed Child',
  category: {
    id: 'bug',
    label: 'Bug',
    className: 'task-category--bug',
    textColor: '#ff3b30',
    backgroundColor: 'rgba(255, 59, 48, 0.08)',
    borderColor: 'transparent',
  },
  dueDate: '2026-06-14',
  dueDateLabel: 'Jun 14',
  dueDateTone: 'closed',
  progressEntryCount: 1,
  closedAt: '2026-06-15T00:00:00.000Z',
  closedAtLabel: 'Jun 15',
  depth: 1,
  children: [],
  searchableText: 'agt-closed closed child jun 14',
}

describe('ActiveLeafQueueRowVisual', () => {
  it('renders the compact queue row content from the final reference layout', () => {
    const markup = renderToStaticMarkup(<ActiveLeafQueueRowVisual row={card} isSelected={false} canDrag />)

    expect(markup).toContain('active-leaf-row')
    expect(markup).toContain('active-leaf-row__checkbox')
    expect(markup).not.toContain('AGT-CORE01')
    expect(markup).not.toContain('AGT-')
    expect(markup).toContain('WorkForest Demo')
    expect(markup).toContain('Core Logic')
    expect(markup).toContain('Bug')
    expect(markup).toContain('6 days left')
    expect(markup).toContain('due-date--upcoming')
    expect(markup).toContain('3 Logs')
    expect(markup).not.toContain('Unassigned')
    expect(markup).not.toContain('agent-avatar')
    expect(markup).not.toContain('active-leaf-row__avatar')
    expect(markup).not.toContain('>U<')
    expect(markup).toContain('P0')
    expect(markup).not.toContain('active-leaf-row__more')
  })

  it('omits the category tag for uncategorized rows', () => {
    const markup = renderToStaticMarkup(
      <ActiveLeafQueueRowVisual row={{ ...card, category: undefined }} isSelected={false} canDrag />,
    )

    expect(markup).not.toContain('task-category--bug')
    expect(markup).not.toContain('title="Bug"')
    expect(markup).not.toContain('>Bug<')
  })

  it('keeps the full customized category title available when the badge is visually truncated', () => {
    const longLabel = '这是一个三十二字符以内但非常长的自定义任务标签标题'
    const markup = renderToStaticMarkup(
      <ActiveLeafQueueRowVisual
        row={{ ...card, category: { ...card.category!, label: longLabel } }}
        isSelected={false}
        canDrag
      />,
    )

    expect(markup).toContain(`title="${longLabel}"`)
    expect(markup).toContain(`>${longLabel}<`)
  })

  it('renders a muted closed archive row with hierarchy depth', () => {
    const markup = renderToStaticMarkup(
      <ClosedTaskArchiveNodeVisual node={closedNode} isSelected={false} onClick={() => undefined} />,
    )

    expect(markup).toContain('closed-archive-tree-node')
    expect(markup).toContain('closed-archive-checkbox')
    expect(markup).toContain('closed-archive-content')
    expect(markup).toContain('closed-archive-title-row')
    expect(markup).toContain('--archive-depth:1')
    expect(markup).toContain('--closed-checkbox-fill:#ff3b30')
    expect(markup).toContain('--closed-checkbox-check:#ffffff')
    expect(markup).not.toContain('AGT-CLOSED')
    expect(markup).not.toContain('AGT-')
    expect(markup).toContain('title="Bug"')
    expect(markup).toContain('>Bug<')
    expect(markup).toContain('Closed Child')
    expect(markup).toContain('Jun 14')
    expect(markup).toContain('1 Log')
  })

  it('hides agent identity from tree nodes', () => {
    const markup = renderToStaticMarkup(
      <NodeRefsProvider>
        <FocalCard
          taskId="task-1"
          taskName="Core Logic"
          priority="P0"
          latestProgressSummary={null}
          progressEntryCount={1}
          category={{ label: 'Bug', textColor: '#ff3b30', backgroundColor: 'rgba(255, 59, 48, 0.08)' }}
          onClick={() => undefined}
        />
        <PillNode
          taskId="task-2"
          taskName="Branch Logic"
          category={{ label: 'Feature', textColor: '#007aff', backgroundColor: 'rgba(0, 122, 255, 0.08)' }}
          onClick={() => undefined}
        />
      </NodeRefsProvider>,
    )

    expect(markup).not.toContain('Gemini Studio')
    expect(markup).not.toContain('agent-avatar')
    expect(markup).not.toContain('focal-agent')
  })

  it('uses category accent variables on tree nodes without rendering category labels', () => {
    const markup = renderToStaticMarkup(
      <NodeRefsProvider>
        <FocalCard
          taskId="task-1"
          taskName="Core Logic"
          priority="P0"
          latestProgressSummary={null}
          progressEntryCount={1}
          category={{ label: 'Bug', textColor: '#ff3b30', backgroundColor: 'rgba(255, 59, 48, 0.08)' }}
          onClick={() => undefined}
        />
        <PillNode
          taskId="task-2"
          taskName="Branch Logic"
          category={{ label: 'Feature', textColor: '#007aff', backgroundColor: 'rgba(0, 122, 255, 0.08)' }}
          onClick={() => undefined}
        />
      </NodeRefsProvider>,
    )

    expect(markup).toContain('--node-accent:#ff3b30')
    expect(markup).toContain('--node-accent:#007aff')
    expect(markup).toContain('1 update')
    expect(markup).not.toContain('>Bug<')
    expect(markup).not.toContain('>Feature<')
  })
})
