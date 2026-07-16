import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  createProject: vi.fn(),
  getProjectById: vi.fn(),
  updateProject: vi.fn(),
  deleteWorktreeData: vi.fn(),
}))

vi.mock('../../domain/services/project-service', () => ({
  createProject: mocks.createProject,
}))

vi.mock('../../persistence/repositories/project-repository', () => ({
  ProjectRepository: vi.fn(function ProjectRepository() {
    return {
      getById: mocks.getProjectById,
      update: mocks.updateProject,
      deleteWorktreeData: mocks.deleteWorktreeData,
    }
  }),
}))

import { createWorktree, deleteWorktree, hideWorktree, unhideWorktree } from '../../domain/services/worktree-service'

const timestamp = '2026-01-01T00:00:00.000Z'
const project = {
  id: 'project-1',
  name: 'Platform Worktree',
  description: 'Coordinate platform work.',
  categoryId: 'feature' as const,
  dueDate: '2026-06-30' as const,
  priority: 'P1' as const,
  createdAt: timestamp,
  updatedAt: timestamp,
}

describe('worktree service', () => {
  beforeEach(() => {
    mocks.createProject.mockReset()
    mocks.getProjectById.mockReset()
    mocks.updateProject.mockReset()
    mocks.deleteWorktreeData.mockReset()
    mocks.createProject.mockResolvedValue(project)
    mocks.getProjectById.mockResolvedValue(project)
    mocks.updateProject.mockImplementation(async (updated) => updated)
  })

  it('creates a project record for a new WorkForest worktree', async () => {
    const result = await createWorktree({
      name: '  Platform Worktree  ',
      description: 'Coordinate platform work.',
      categoryId: 'feature',
      dueDate: '2026-06-30',
      priority: 'P1',
    })

    expect(mocks.createProject).toHaveBeenCalledWith({
      name: 'Platform Worktree',
      description: 'Coordinate platform work.',
      categoryId: 'feature',
      dueDate: '2026-06-30',
      priority: 'P1',
    })
    expect(result.project.id).toBe('project-1')
  })

  it('rejects a blank worktree name before creating records', async () => {
    await expect(
      createWorktree({
        name: '   ',
        priority: 'P2',
      }),
    ).rejects.toMatchObject({
      code: 'EMPTY_WORKTREE_NAME',
    })

    expect(mocks.createProject).not.toHaveBeenCalled()
  })

  it('hides and unhides a worktree by updating project hidden state', async () => {
    const hidden = await hideWorktree('project-1')

    expect(mocks.updateProject).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'project-1',
        hiddenAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    )
    expect(hidden.hiddenAt).toEqual(expect.any(String))

    mocks.getProjectById.mockResolvedValueOnce({ ...project, hiddenAt: hidden.hiddenAt })
    const visible = await unhideWorktree('project-1')

    expect(mocks.updateProject).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: 'project-1',
        hiddenAt: undefined,
        updatedAt: expect.any(String),
      }),
    )
    expect(visible.hiddenAt).toBeUndefined()
  })

  it('rejects lifecycle actions for a missing worktree', async () => {
    mocks.getProjectById.mockResolvedValueOnce(undefined)

    await expect(hideWorktree('missing-project')).rejects.toMatchObject({
      code: 'PROJECT_NOT_FOUND',
    })

    expect(mocks.updateProject).not.toHaveBeenCalled()
  })

  it('deletes project-scoped worktree data after loading the project', async () => {
    await deleteWorktree('project-1')

    expect(mocks.getProjectById).toHaveBeenCalledWith('project-1')
    expect(mocks.deleteWorktreeData).toHaveBeenCalledWith('project-1')
  })
})
