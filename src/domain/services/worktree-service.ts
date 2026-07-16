import type { ID, Project, TaskCategoryId, TaskPriority } from '../models'
import { DomainError } from '../errors'
import { ProjectRepository } from '../../persistence/repositories/project-repository'
import { createProject } from './project-service'

export type CreateWorktreeInput = {
  name: string
  description?: string
  categoryId?: TaskCategoryId | null
  dueDate?: string | null
  priority?: TaskPriority
}

export type CreateWorktreeResult = {
  project: Project
}

const projectRepository = new ProjectRepository()

function now(): string {
  return new Date().toISOString()
}

function normalizeOptionalText(value?: string): string | undefined {
  const normalized = value?.trim()
  return normalized || undefined
}

async function getExistingWorktree(projectId: ID): Promise<Project> {
  const project = await projectRepository.getById(projectId)

  if (!project) {
    throw new DomainError('PROJECT_NOT_FOUND', 'Project not found', { projectId })
  }

  return project
}

export async function createWorktree(input: CreateWorktreeInput): Promise<CreateWorktreeResult> {
  const name = input.name.trim()

  if (!name) {
    throw new DomainError('EMPTY_WORKTREE_NAME', 'Worktree name is required')
  }

  const description = normalizeOptionalText(input.description)
  const project = await createProject({
    name,
    description,
    categoryId: input.categoryId,
    dueDate: input.dueDate,
    priority: input.priority,
  })

  return { project }
}

export async function hideWorktree(projectId: ID): Promise<Project> {
  const project = await getExistingWorktree(projectId)
  const timestamp = now()

  return projectRepository.update({
    ...project,
    hiddenAt: project.hiddenAt ?? timestamp,
    updatedAt: timestamp,
  })
}

export async function unhideWorktree(projectId: ID): Promise<Project> {
  const project = await getExistingWorktree(projectId)

  return projectRepository.update({
    ...project,
    hiddenAt: undefined,
    updatedAt: now(),
  })
}

export async function deleteWorktree(projectId: ID): Promise<Project> {
  const project = await getExistingWorktree(projectId)
  await projectRepository.deleteWorktreeData(projectId)
  return project
}
