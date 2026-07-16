import { addProgress, closeTask, createTask, listProjects } from '../domain/services'
import { createAgent, ensureDefaultAgents, listAgents } from '../domain/services/agent-service'
import { createProject } from '../domain/services/project-service'
import { db } from '../persistence/db'

async function ensureAgents(): Promise<void> {
  await ensureDefaultAgents()
  const agents = await listAgents()

  if (!agents.some((agent) => agent.name === 'Code Agent')) {
    await createAgent({
      name: 'Code Agent',
      role: 'Implementation',
      description: 'Builds core task tree logic and service layers.',
      wipLimit: 3,
    })
  }

  if (!agents.some((agent) => agent.name === 'Review Agent')) {
    await createAgent({
      name: 'Review Agent',
      role: 'Validation',
      description: 'Checks task quality, tests, and invariants.',
      wipLimit: 2,
    })
  }
}

let bootstrapPromise: Promise<string> | null = null

async function runBootstrapDemoWorkspace(): Promise<string> {
  const existingProjects = await listProjects()
  if (existingProjects.length > 0) {
    await ensureAgents()
    return existingProjects[0].id
  }

  const project = await createProject({
    name: 'WorkForest Demo',
    description: 'Local-first demo workspace for the WorkForest task tree UI.',
    categoryId: 'feature',
    dueDate: '2026-06-30',
    priority: 'P0',
  })

  await ensureAgents()

  const domainLogic = await createTask({
    projectId: project.id,
    title: 'Core Logic',
    description: 'Task tree, active leaves, closure propagation, and invariants.',
    categoryId: 'bug',
    dueDate: '2026-06-18',
    priority: 'P0',
    actor: { type: 'user', name: 'Human Owner' },
  })

  const uiShell = await createTask({
    projectId: project.id,
    title: 'UI Shell',
    description: 'Three-column layout and panel composition.',
    categoryId: 'ui_ux',
    dueDate: '2026-06-21',
    priority: 'P1',
    actor: { type: 'user', name: 'Human Owner' },
  })

  const agentDock = await createTask({
    projectId: project.id,
    title: 'Agent Dock',
    description: 'Show agent load and WIP limits.',
    categoryId: 'feature',
    dueDate: '2026-06-14',
    priority: 'P2',
    actor: { type: 'user', name: 'Human Owner' },
  })

  const leafCards = await createTask({
    projectId: project.id,
    parentId: uiShell.id,
    title: 'Leaf Task Cards',
    description: 'Present active leaves with progress and actions.',
    categoryId: 'ui_ux',
    dueDate: '2026-06-21',
    priority: 'P1',
    actor: { type: 'user', name: 'Human Owner' },
  })

  await addProgress({
    taskId: domainLogic.id,
    actorType: 'agent',
    actorName: 'Code Agent',
    content: 'Seeded the core logic slice and basic tests.',
    evidence: [],
  })

  await addProgress({
    taskId: leafCards.id,
    actorType: 'agent',
    actorName: 'UI Agent',
    content: 'Prepared card layout and task list interactions.',
    evidence: [],
  })

  await closeTask({
    taskId: agentDock.id,
    actor: { type: 'user', name: 'Human Owner' },
  })

  const archiveParent = await createTask({
    projectId: project.id,
    title: 'Archive Reference Section',
    description: 'Completed archive hierarchy seed for the right sidebar.',
    categoryId: 'ui_ux',
    dueDate: '2026-06-12',
    priority: 'P3',
    actor: { type: 'user', name: 'Human Owner' },
  })

  const archiveChild = await createTask({
    projectId: project.id,
    parentId: archiveParent.id,
    title: 'Closed Archive Row Styling',
    description: 'Muted checked row treatment with hierarchy guides.',
    categoryId: 'ui_ux',
    dueDate: '2026-06-12',
    priority: 'P3',
    actor: { type: 'user', name: 'Human Owner' },
  })

  await addProgress({
    taskId: archiveChild.id,
    actorType: 'agent',
    actorName: 'Review Agent',
    content: 'Verified the compact closed archive row treatment.',
    evidence: [],
  })

  await closeTask({
    taskId: archiveChild.id,
    actor: { type: 'user', name: 'Human Owner' },
  })

  await db.open()
  return project.id
}

export async function bootstrapDemoWorkspace(): Promise<string> {
  bootstrapPromise ??= runBootstrapDemoWorkspace().catch((error: unknown) => {
    bootstrapPromise = null
    throw error
  })

  return bootstrapPromise
}
