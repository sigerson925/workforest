export async function openChildTaskFromDetail(
  selectTaskAndLoad: (taskId: string) => Promise<void>,
  taskId: string,
): Promise<void> {
  await selectTaskAndLoad(taskId)
}

export function openProgressFollowUpFromDetail(
  openModal: (modal: 'add_progress') => void,
): void {
  openModal('add_progress')
}
