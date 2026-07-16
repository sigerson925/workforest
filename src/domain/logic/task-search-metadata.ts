import type { Task } from '../models'

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function stripOwnerTermsFromSearchText(text: string, task: Task): string {
  const terms = new Set<string>()

  if (task.ownerName) terms.add(task.ownerName)
  if (task.ownerId) {
    task.ownerId
      .split(/[^a-z0-9]+/i)
      .filter((part) => part.length > 2 && part !== 'builtin' && part !== 'default')
      .forEach((part) => terms.add(part))
  }
  if (task.ownerType === 'agent') terms.add('agent')
  if (!task.ownerId && !task.ownerName) terms.add('unassigned')

  return [...terms]
    .map((term) => term.trim().toLowerCase())
    .filter(Boolean)
    .reduce((searchText, term) => searchText.replace(new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi'), ''), text)
    .replace(/\s+/g, ' ')
    .trim()
}

export function buildActiveLeafSearchableText({
  task,
  projectName,
  categoryLabel,
  dueDateLabel,
}: {
  task: Task
  projectName: string
  categoryLabel?: string
  dueDateLabel: string
}): string {
  const searchableText = [task.title, projectName, categoryLabel, dueDateLabel]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  return stripOwnerTermsFromSearchText(searchableText, task)
}
