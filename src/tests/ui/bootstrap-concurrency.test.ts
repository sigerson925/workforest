import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  listProjects: vi.fn(),
  createProject: vi.fn(),
  listAgents: vi.fn(),
  createAgent: vi.fn(),
  ensureDefaultAgents: vi.fn(),
  createTask: vi.fn(),
  addProgress: vi.fn(),
  closeTask: vi.fn(),
  dbOpen: vi.fn(),
}))

vi.mock('../../domain/services', () => ({
  addProgress: mocks.addProgress,
  closeTask: mocks.closeTask,
  createTask: mocks.createTask,
  listProjects: mocks.listProjects,
}))

vi.mock('../../domain/services/agent-service', () => ({
  createAgent: mocks.createAgent,
  ensureDefaultAgents: mocks.ensureDefaultAgents,
  listAgents: mocks.listAgents,
}))

vi.mock('../../domain/services/project-service', () => ({
  createProject: mocks.createProject,
}))

vi.mock('../../persistence/db', () => ({
  db: {
    open: mocks.dbOpen,
  },
}))

describe('bootstrapDemoWorkspace concurrency', () => {
  beforeEach(() => {
    vi.resetModules()
    mocks.listProjects.mockReset()
    mocks.createProject.mockReset()
    mocks.listAgents.mockReset()
    mocks.createAgent.mockReset()
    mocks.ensureDefaultAgents.mockReset()
    mocks.createTask.mockReset()
    mocks.addProgress.mockReset()
    mocks.closeTask.mockReset()
    mocks.dbOpen.mockReset()

    mocks.listProjects.mockResolvedValue([])
    mocks.createProject.mockResolvedValue({
      id: 'project-1',
      name: 'WorkForest Demo',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })
    mocks.listAgents.mockResolvedValue([])
    mocks.createAgent.mockResolvedValue({})
    mocks.ensureDefaultAgents.mockResolvedValue([])
    mocks.createTask.mockImplementation(async (input: { title: string; parentId?: string | null }) => ({
      id: input.title.toLowerCase().replaceAll(' ', '-'),
      title: input.title,
      parentId: input.parentId ?? null,
    }))
    mocks.addProgress.mockResolvedValue({})
    mocks.closeTask.mockResolvedValue({ closedTask: { id: 'agent-dock' }, autoClosedAncestors: [] })
    mocks.dbOpen.mockResolvedValue(undefined)
  })

  it('shares one seed operation across concurrent callers', async () => {
    const { bootstrapDemoWorkspace } = await import('../../app/bootstrap')

    await Promise.all([bootstrapDemoWorkspace(), bootstrapDemoWorkspace()])

    expect(mocks.createProject).toHaveBeenCalledTimes(1)
  })

  it('uses WorkForest naming for new demo workspace seed data', async () => {
    const { bootstrapDemoWorkspace } = await import('../../app/bootstrap')

    await bootstrapDemoWorkspace()

    expect(mocks.createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'WorkForest Demo',
        categoryId: 'feature',
        dueDate: '2026-06-30',
        priority: 'P0',
      }),
    )
    expect(mocks.createTask).not.toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Build WorkForest MVP',
      }),
    )
    expect(mocks.createTask.mock.calls[0]?.[0]).toMatchObject({
      title: 'Core Logic',
    })
    expect(mocks.createTask.mock.calls[0]?.[0]).not.toHaveProperty('parentId')
  })
})
