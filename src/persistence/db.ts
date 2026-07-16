import Dexie, { type Table } from 'dexie'
import type {
  AgentProfile,
  ID,
  ProgressEntry,
  Project,
  Task,
  TaskCategoryId,
  TaskEvent,
  TaskLabelTypePreference,
} from '../domain/models'

/**
 * Generate deterministic fallback color from name hash
 */
function generateFallbackColor(name: string): string {
  const colors = ['#007aff', '#34c759', '#ff9500', '#af52de', '#ff2d55', '#5856d6']
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

/**
 * Truncate text to max length with ellipsis
 */
function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

export class AgentWorkTreeDB extends Dexie {
  projects!: Table<Project, ID>
  tasks!: Table<Task, ID>
  progressEntries!: Table<ProgressEntry, ID>
  taskEvents!: Table<TaskEvent, ID>
  agents!: Table<AgentProfile, ID>
  taskLabelTypePreferences!: Table<TaskLabelTypePreference, TaskCategoryId>

  constructor() {
    super('AgentWorkTreeDB')

    this.version(1).stores({
      projects: 'id, name, updatedAt',
      tasks: 'id, projectId, parentId, status, ownerId, priority, updatedAt, closedAt',
      progressEntries: 'id, taskId, roundIndex, createdAt',
      taskEvents: 'id, projectId, taskId, type, createdAt',
      agents: 'id, name, updatedAt',
    })

    // Version 2: Add AgentProfile.avatarColor field
    this.version(2)
      .stores({
        projects: 'id, name, updatedAt',
        tasks: 'id, projectId, parentId, status, ownerId, priority, updatedAt, closedAt',
        progressEntries: 'id, taskId, roundIndex, createdAt',
        taskEvents: 'id, projectId, taskId, type, createdAt',
        agents: 'id, name, updatedAt',
      })
      .upgrade((trans) => {
        // Generate default avatarColor for existing agents
        return trans
          .table('agents')
          .toCollection()
          .modify((agent) => {
            agent.avatarColor = generateFallbackColor(agent.name)
          })
      })

    // Version 3: Add ProgressEntry.summary field
    this.version(3)
      .stores({
        projects: 'id, name, updatedAt',
        tasks: 'id, projectId, parentId, status, ownerId, priority, updatedAt, closedAt',
        progressEntries: 'id, taskId, roundIndex, createdAt',
        taskEvents: 'id, projectId, taskId, type, createdAt',
        agents: 'id, name, updatedAt',
      })
      .upgrade((trans) => {
        // Generate default summary from truncated content for existing progress entries
        return trans
          .table('progressEntries')
          .toCollection()
          .modify((entry) => {
            entry.summary = truncate(entry.content, 50)
          })
      })

    // Version 4: Add optional Task.categoryId for fixed task classification.
    this.version(4).stores({
      projects: 'id, name, updatedAt',
      tasks: 'id, projectId, parentId, status, ownerId, priority, categoryId, updatedAt, closedAt',
      progressEntries: 'id, taskId, roundIndex, createdAt',
      taskEvents: 'id, projectId, taskId, type, createdAt',
      agents: 'id, name, updatedAt',
    })

    // Version 5: Add optional Task.dueDate for date-only task deadlines.
    this.version(5).stores({
      projects: 'id, name, updatedAt',
      tasks: 'id, projectId, parentId, status, ownerId, priority, categoryId, dueDate, updatedAt, closedAt',
      progressEntries: 'id, taskId, roundIndex, createdAt',
      taskEvents: 'id, projectId, taskId, type, createdAt',
      agents: 'id, name, updatedAt',
    })

    // Version 6: Project records become the visible worktree/root node.
    // Existing root task records are kept for history and hidden from current workspace views.
    this.version(6)
      .stores({
        projects: 'id, name, updatedAt',
        tasks: 'id, projectId, parentId, status, ownerId, priority, categoryId, dueDate, updatedAt, closedAt',
        progressEntries: 'id, taskId, roundIndex, createdAt',
        taskEvents: 'id, projectId, taskId, type, createdAt',
        agents: 'id, name, updatedAt',
      })
      .upgrade(async (trans) => {
        const projectsTable = trans.table<Project, ID>('projects')
        const tasksTable = trans.table<Task, ID>('tasks')
        const [projects, tasks] = await Promise.all([
          projectsTable.toArray(),
          tasksTable.toArray(),
        ])
        const childCountByTaskId = new Map<ID, number>()

        tasks.forEach((task) => {
          if (!task.parentId) return
          childCountByTaskId.set(task.parentId, (childCountByTaskId.get(task.parentId) ?? 0) + 1)
        })

        for (const project of projects) {
          const rootTask = tasks
            .filter((task) => task.projectId === project.id && task.parentId === null && !task.isProjectRoot)
            .sort((a, b) => {
              const childCountDelta = (childCountByTaskId.get(b.id) ?? 0) - (childCountByTaskId.get(a.id) ?? 0)
              return childCountDelta || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
            })[0]

          if (!rootTask) continue

          const descriptionParts = [
            project.description,
            rootTask.description && rootTask.description !== project.description ? rootTask.description : undefined,
            rootTask.title !== project.name ? `Former root task: ${rootTask.title}` : undefined,
          ].filter(Boolean)

          await projectsTable.put({
            ...project,
            description: descriptionParts.join('\n\n') || project.description,
            categoryId: rootTask.categoryId ?? project.categoryId,
            dueDate: rootTask.dueDate ?? project.dueDate,
            priority: rootTask.priority ?? project.priority,
            closedAt: rootTask.closedAt ?? project.closedAt,
            updatedAt: rootTask.updatedAt > project.updatedAt ? rootTask.updatedAt : project.updatedAt,
          })

          await tasksTable.update(rootTask.id, {
            isProjectRoot: true,
          })

          const directChildren = tasks.filter((task) => task.parentId === rootTask.id)
          await Promise.all(
            directChildren.map((child) =>
              tasksTable.update(child.id, {
                parentId: null,
              }),
            ),
          )
        }
      })
    // Version 7: Add optional Project.hiddenAt for reversible worktree hiding.
    this.version(7).stores({
      projects: 'id, name, updatedAt, hiddenAt',
      tasks: 'id, projectId, parentId, status, ownerId, priority, categoryId, dueDate, updatedAt, closedAt',
      progressEntries: 'id, taskId, roundIndex, createdAt',
      taskEvents: 'id, projectId, taskId, type, createdAt',
      agents: 'id, name, updatedAt',
    })

    // Version 8: Persist user-configurable titles and colors for the fixed task label types.
    this.version(8).stores({
      projects: 'id, name, updatedAt, hiddenAt',
      tasks: 'id, projectId, parentId, status, ownerId, priority, categoryId, dueDate, updatedAt, closedAt',
      progressEntries: 'id, taskId, roundIndex, createdAt',
      taskEvents: 'id, projectId, taskId, type, createdAt',
      agents: 'id, name, updatedAt',
      taskLabelTypePreferences: 'id',
    })
  }
}

export const db = new AgentWorkTreeDB()
