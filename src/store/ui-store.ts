import { create } from 'zustand'
import type { ID } from '../domain/models'
import type { ActivePage, IslandDockEdge, ShellPreferences, WindowMode } from '../utils/docked-window'

type HydrateShellPreferencesOptions = {
  applyActivePage?: boolean
}

export type IslandVisualState = 'collapsed' | 'expandedPreview'

export type ActiveModal =
  | null
  | 'new_task'
  | 'new_worktree'
  | 'add_progress'
  | 'split_task'
  | 'close_task'
  | 'manage_task_labels'

export type SortBy = 'priority' | 'updatedAt'

type UIState = {
  activeProjectId: ID | null
  selectedTaskId: ID | null
  selectedAgentId: ID | null
  expandedTaskIds: Set<ID>
  activeModal: ActiveModal
  sortBy: SortBy
  toastMessage: string | null
  detailPanelOpen: boolean
  detailDrawerOpen: boolean
  activePage: ActivePage
  windowMode: WindowMode
  islandVisualState: IslandVisualState
  islandDockEdge: IslandDockEdge
  islandDockOffsetY: number | null
  islandSuppressRestoreClick: boolean
  lastExpandedPage: ActivePage
  expandedWindowHeight: number | null
  treeExpandedWidth: number | null
  measuredQueueContentHeight: number | null
  alwaysOnTop: boolean
  eventsDrawerOpen: boolean
  worktreesDrawerOpen: boolean
  topbarSearchOpen: boolean
  expandedProjectIds: Set<ID>
  focusPulse: number
  hydrateShellPreferences: (preferences: ShellPreferences, options?: HydrateShellPreferencesOptions) => void
  setActiveProject: (projectId: ID | null) => void
  switchActiveProject: (projectId: ID | null) => void
  selectTask: (taskId: ID | null) => void
  selectAgent: (agentId: ID | null) => void
  toggleExpanded: (taskId: ID) => void
  setExpandedTaskIds: (taskIds: ID[]) => void
  openModal: (modal: Exclude<ActiveModal, null>) => void
  closeModal: () => void
  setSortBy: (sortBy: SortBy) => void
  showToast: (message: string) => void
  clearToast: () => void
  toggleDetailDrawer: () => void
  openDetailDrawer: () => void
  closeDetailDrawer: () => void
  openDetailPanel: () => void
  closeDetailPanel: () => void
  setActivePage: (page: ActivePage) => void
  toggleActivePage: () => void
  enterIslandMode: () => void
  expandIslandPreview: () => void
  collapseIslandPreview: () => void
  setIslandSuppressRestoreClick: (suppress: boolean) => void
  restoreQueueFromIsland: () => void
  restoreExpandedWindow: () => void
  setExpandedWindowHeight: (height: number | null) => void
  setTreeExpandedWidth: (width: number | null) => void
  setMeasuredQueueContentHeight: (height: number | null) => void
  toggleAlwaysOnTop: () => void
  toggleEventsDrawer: () => void
  openEventsDrawer: () => void
  closeEventsDrawer: () => void
  openWorktreesDrawer: () => void
  closeWorktreesDrawer: () => void
  openTopbarSearch: () => void
  closeTopbarSearch: () => void
  toggleProjectExpanded: (projectId: ID) => void
  expandProject: (projectId: ID) => void
  setExpandedProjectIds: (projectIds: ID[]) => void
  pulseFocus: () => void
}

export const useUIStore = create<UIState>((set) => ({
  activeProjectId: null,
  selectedTaskId: null,
  selectedAgentId: null,
  expandedTaskIds: new Set<ID>(),
  activeModal: null,
  sortBy: 'updatedAt',
  toastMessage: null,
  detailPanelOpen: false,
  detailDrawerOpen: false,
  activePage: 'queue',
  windowMode: 'expanded',
  islandVisualState: 'collapsed',
  islandDockEdge: 'right',
  islandDockOffsetY: null,
  islandSuppressRestoreClick: false,
  lastExpandedPage: 'queue',
  expandedWindowHeight: null,
  treeExpandedWidth: null,
  measuredQueueContentHeight: null,
  alwaysOnTop: true,
  eventsDrawerOpen: false,
  worktreesDrawerOpen: false,
  topbarSearchOpen: false,
  expandedProjectIds: new Set<ID>(),
  focusPulse: 0,
  hydrateShellPreferences: (preferences, options = { applyActivePage: true }) =>
    set((state) => {
      const lastExpandedPage = preferences.lastExpandedPage ?? state.lastExpandedPage
      return {
        activePage: options.applyActivePage === false ? state.activePage : lastExpandedPage,
        lastExpandedPage,
        activeProjectId: preferences.activeProjectId ?? state.activeProjectId,
        alwaysOnTop: preferences.alwaysOnTop,
        expandedWindowHeight: preferences.sharedExpandedHeight,
        treeExpandedWidth: preferences.treeExpandedWidth,
        islandDockEdge: preferences.islandDockEdge ?? state.islandDockEdge,
        islandDockOffsetY: preferences.islandDockOffsetY ?? state.islandDockOffsetY,
      }
    }),
  setActiveProject: (projectId) =>
    set((state) => {
      if (state.activeProjectId === projectId) {
        return { activeProjectId: projectId }
      }

      return { activeProjectId: projectId, selectedTaskId: null, selectedAgentId: null }
    }),
  switchActiveProject: (projectId) =>
    set({
      activeProjectId: projectId,
      selectedTaskId: null,
      selectedAgentId: null,
      detailDrawerOpen: false,
      detailPanelOpen: false,
      worktreesDrawerOpen: false,
    }),
  selectTask: (taskId) =>
    set(() => {
      if (!taskId) {
        return { selectedTaskId: null }
      }
      return {
        selectedTaskId: taskId,
        eventsDrawerOpen: false,
        worktreesDrawerOpen: false,
        detailDrawerOpen: true,
        detailPanelOpen: true,
      }
    }),
  selectAgent: (agentId) => set({ selectedAgentId: agentId }),
  toggleExpanded: (taskId) =>
    set((state) => {
      const next = new Set(state.expandedTaskIds)
      if (next.has(taskId)) {
        next.delete(taskId)
      } else {
        next.add(taskId)
      }
      return { expandedTaskIds: next }
    }),
  setExpandedTaskIds: (taskIds) => set({ expandedTaskIds: new Set(taskIds) }),
  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),
  setSortBy: (sortBy) => set({ sortBy }),
  showToast: (message) => set({ toastMessage: message }),
  clearToast: () => set({ toastMessage: null }),
  toggleDetailDrawer: () =>
    set((state) => {
      const detailPanelOpen = !state.detailPanelOpen
      return {
        eventsDrawerOpen: detailPanelOpen ? false : state.eventsDrawerOpen,
        detailDrawerOpen: detailPanelOpen,
        detailPanelOpen,
      }
    }),
  openDetailDrawer: () =>
    set({ detailDrawerOpen: true, detailPanelOpen: true, eventsDrawerOpen: false, worktreesDrawerOpen: false }),
  closeDetailDrawer: () =>
    set({ detailDrawerOpen: false, detailPanelOpen: false }),
  openDetailPanel: () =>
    set({ detailDrawerOpen: true, detailPanelOpen: true, eventsDrawerOpen: false, worktreesDrawerOpen: false }),
  closeDetailPanel: () => set({ detailDrawerOpen: false, detailPanelOpen: false }),
  setActivePage: (page) =>
    set((state) => ({
      activePage: page,
      lastExpandedPage: state.windowMode === 'island' ? state.lastExpandedPage : page,
    })),
  toggleActivePage: () =>
    set((state) => {
      const activePage: ActivePage = state.activePage === 'queue' ? 'tree' : 'queue'
      return {
        activePage,
        lastExpandedPage: state.windowMode === 'island' ? state.lastExpandedPage : activePage,
      }
    }),
  enterIslandMode: () =>
    set((state) => ({
      detailDrawerOpen: false,
      detailPanelOpen: false,
      eventsDrawerOpen: false,
      worktreesDrawerOpen: false,
      topbarSearchOpen: false,
      windowMode: 'island',
      islandVisualState: 'collapsed',
      islandSuppressRestoreClick: false,
      lastExpandedPage: state.activePage,
      expandedWindowHeight:
        state.expandedWindowHeight ?? (typeof window !== 'undefined' ? Math.max(1, window.innerHeight) : null),
    })),
  expandIslandPreview: () => set({ islandVisualState: 'expandedPreview' }),
  collapseIslandPreview: () => set({ islandVisualState: 'collapsed' }),
  setIslandSuppressRestoreClick: (suppress) => set({ islandSuppressRestoreClick: suppress }),
  restoreQueueFromIsland: () =>
    set({
      detailDrawerOpen: false,
      detailPanelOpen: false,
      eventsDrawerOpen: false,
      worktreesDrawerOpen: false,
      topbarSearchOpen: false,
      activePage: 'queue',
      windowMode: 'expanded',
      islandVisualState: 'collapsed',
      islandSuppressRestoreClick: false,
      lastExpandedPage: 'queue',
    }),
  restoreExpandedWindow: () =>
    set((state) => ({
      detailDrawerOpen: false,
      detailPanelOpen: false,
      eventsDrawerOpen: false,
      worktreesDrawerOpen: false,
      topbarSearchOpen: false,
      activePage: state.lastExpandedPage,
      windowMode: 'expanded',
      islandVisualState: 'collapsed',
      islandSuppressRestoreClick: false,
      lastExpandedPage: state.lastExpandedPage,
    })),
  setExpandedWindowHeight: (height) => set({ expandedWindowHeight: height }),
  setTreeExpandedWidth: (width) => set({ treeExpandedWidth: width }),
  setMeasuredQueueContentHeight: (height) => set({ measuredQueueContentHeight: height }),
  toggleAlwaysOnTop: () => set((state) => ({ alwaysOnTop: !state.alwaysOnTop })),
  toggleEventsDrawer: () =>
    set((state) => ({
      eventsDrawerOpen: !state.eventsDrawerOpen,
      detailDrawerOpen: !state.eventsDrawerOpen ? false : state.detailDrawerOpen,
      detailPanelOpen: !state.eventsDrawerOpen ? false : state.detailPanelOpen,
      worktreesDrawerOpen: !state.eventsDrawerOpen ? false : state.worktreesDrawerOpen,
    })),
  openEventsDrawer: () =>
    set({
      eventsDrawerOpen: true,
      detailDrawerOpen: false,
      detailPanelOpen: false,
      worktreesDrawerOpen: false,
    }),
  closeEventsDrawer: () => set({ eventsDrawerOpen: false }),
  openWorktreesDrawer: () =>
    set({
      worktreesDrawerOpen: true,
      detailDrawerOpen: false,
      detailPanelOpen: false,
      eventsDrawerOpen: false,
    }),
  closeWorktreesDrawer: () => set({ worktreesDrawerOpen: false }),

  openTopbarSearch: () => set({ topbarSearchOpen: true }),
  closeTopbarSearch: () => set({ topbarSearchOpen: false }),
  toggleProjectExpanded: (projectId) =>
    set((state) => {
      const next = new Set(state.expandedProjectIds)
      if (next.has(projectId)) {
        next.delete(projectId)
      } else {
        next.add(projectId)
      }
      return { expandedProjectIds: next }
    }),
  expandProject: (projectId) =>
    set((state) => {
      if (state.expandedProjectIds.has(projectId)) return {}
      const next = new Set(state.expandedProjectIds)
      next.add(projectId)
      return { expandedProjectIds: next }
    }),
  setExpandedProjectIds: (projectIds) => set({ expandedProjectIds: new Set(projectIds) }),
  pulseFocus: () => set((state) => ({ focusPulse: state.focusPulse + 1 })),
}))
