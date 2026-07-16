import type { ID, Project, TaskCategoryId, TaskPriority } from '../models'
import { DomainError } from '../errors'
import { ProjectRepository } from '../../persistence/repositories'
import { normalizeTaskCategoryId } from '../models/task-category'
import { normalizeTaskDueDate } from '../models/task-due-date'

export type CreateProjectInput = {
  name: string
  description?: string
  categoryId?: TaskCategoryId | null
  dueDate?: string | null
  priority?: TaskPriority
}

export type UpdateProjectInput = {
  projectId: ID
  name?: string
  description?: string
  categoryId?: TaskCategoryId | null
  dueDate?: string | null
  priority?: TaskPriority
}

const projectRepository = new ProjectRepository()

function now(): string {
  return new Date().toISOString()
}

function ensurePriority(priority?: TaskPriority): TaskPriority | undefined {
  if (priority === undefined) return undefined

  if (!['P0', 'P1', 'P2', 'P3'].includes(priority)) {
    throw new DomainError('INVALID_TASK_PRIORITY', 'Invalid task priority', {
      priority,
    })
  }

  return priority
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const name = input.name.trim()
  if (!name) {
    throw new DomainError('EMPTY_PROJECT_NAME', 'Project name is required')
  }

  const timestamp = now()
  const categoryId = normalizeTaskCategoryId(input.categoryId)
  const dueDate = normalizeTaskDueDate(input.dueDate)
  const priority = ensurePriority(input.priority)

  return projectRepository.create({
    id: crypto.randomUUID(),
    name,
    description: input.description,
    categoryId,
    dueDate,
    priority,
    createdAt: timestamp,
    updatedAt: timestamp,
  })
}

export async function updateProject(input: UpdateProjectInput): Promise<Project> {
  const project = await projectRepository.getById(input.projectId)

  if (!project) {
    throw new DomainError('PROJECT_NOT_FOUND', 'Project not found', {
      projectId: input.projectId,
    })
  }

  const nextName = input.name ?? project.name

  if (!nextName.trim()) {
    throw new DomainError('EMPTY_PROJECT_NAME', 'Project name is required')
  }

  const hasCategoryId = Object.prototype.hasOwnProperty.call(input, 'categoryId')
  const hasDueDate = Object.prototype.hasOwnProperty.call(input, 'dueDate')
  const hasPriority = Object.prototype.hasOwnProperty.call(input, 'priority')

  const updated: Project = {
    ...project,
    name: nextName.trim(),
    description: input.description ?? project.description,
    categoryId: hasCategoryId ? normalizeTaskCategoryId(input.categoryId) : project.categoryId,
    dueDate: hasDueDate ? normalizeTaskDueDate(input.dueDate) : project.dueDate,
    priority: hasPriority ? ensurePriority(input.priority) : project.priority,
    updatedAt: now(),
  }

  return projectRepository.update(updated)
}

export async function listProjects(): Promise<Project[]> {
  return projectRepository.list()
}

export async function listVisibleProjects(): Promise<Project[]> {
  return projectRepository.listVisible()
}

export async function getProject(projectId: ID): Promise<Project> {
  const project = await projectRepository.getById(projectId)

  if (!project) {
    throw new DomainError('PROJECT_NOT_FOUND', 'Project not found', {
      projectId,
    })
  }

  return project
}
