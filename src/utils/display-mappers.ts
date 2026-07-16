export function mapStatusDisplay(status: string): string {
  return status === 'in_progress' ? 'In Progress' : 'Closed'
}

export function mapRoundDisplay(roundIndex: number): string {
  return `Round ${roundIndex}`
}

export function mapPriorityDisplay(priority: string): string {
  return priority
}
