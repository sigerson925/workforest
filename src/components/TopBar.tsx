import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { WorkspaceSearchResult } from '../domain/logic/workspace-search'
import { buildWorkspaceSearchResults, normalizeSearchQuery } from '../domain/logic/workspace-search'
import { useTaskStore } from '../store/task-store'
import { useUIStore } from '../store/ui-store'
import { focusNode } from '../utils/focus-node'
import { closeWorkForest, startWindowDrag } from '../utils/desktop-window'
import { getNextSearchIndex, isSearchShortcut } from '../utils/search-interactions'
import { focusTaskInTree } from '../utils/task-focus-flow'
import { useOptionalNodeRegistry } from './node-refs'
import { BellIcon, CloseIcon, MenuIcon, MinimizeIcon, MoreIcon, SearchIcon, TagIcon, ToolbarListModeIcon, ToolbarPinTopIcon, ToolbarTreeModeIcon, WorkForestMarkIcon } from './icons/workforest-icons'



const SEARCH_LISTBOX_ID = 'topbar-search-results'

function getResultElementId(result: WorkspaceSearchResult): string {
  return `search-result-${result.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`
}

export function TopBar() {
  const activePage = useUIStore((state) => state.activePage)
  const alwaysOnTop = useUIStore((state) => state.alwaysOnTop)
  const openEventsDrawer = useUIStore((state) => state.openEventsDrawer)
  const openModal = useUIStore((state) => state.openModal)
  const expandProject = useUIStore((state) => state.expandProject)
  const pulseFocus = useUIStore((state) => state.pulseFocus)
  const toggleAlwaysOnTop = useUIStore((state) => state.toggleAlwaysOnTop)
  const enterIslandMode = useUIStore((state) => state.enterIslandMode)
  const setActivePage = useUIStore((state) => state.setActivePage)
  const closeDetailPanel = useUIStore((state) => state.closeDetailPanel)
  const openWorktreesDrawer = useUIStore((state) => state.openWorktreesDrawer)
  const topbarSearchOpen = useUIStore((state) => state.topbarSearchOpen)
  const openTopbarSearch = useUIStore((state) => state.openTopbarSearch)
  const closeTopbarSearch = useUIStore((state) => state.closeTopbarSearch)
  const projects = useTaskStore((state) => state.projects)
  const tasks = useTaskStore((state) => state.tasks)
  const taskCategoryCatalog = useTaskStore((state) => state.taskCategoryCatalog)
  const taskCategoryCatalogLoaded = useTaskStore((state) => state.taskCategoryCatalogLoaded) ?? true
  const selectTaskAndLoad = useTaskStore((state) => state.selectTaskAndLoad)
  const nodeRefs = useOptionalNodeRegistry()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchRootRef = useRef<HTMLDivElement>(null)
  const topbarOverflowRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [topbarOverflowOpen, setTopbarOverflowOpen] = useState(false)
  const [activeResultIndex, setActiveResultIndex] = useState(-1)
  const normalizedQuery = normalizeSearchQuery(query)
  const results = useMemo(
    () => buildWorkspaceSearchResults({ query, tasks, projects, agents: [], taskCategoryCatalog }),
    [projects, query, taskCategoryCatalog, tasks],
  )
  const hasSearchQuery = normalizedQuery.length > 0
  const showSearchPopover = isSearchOpen && hasSearchQuery
  const resolvedActiveResultIndex =
    results.length === 0 ? -1 : activeResultIndex >= 0 && activeResultIndex < results.length ? activeResultIndex : 0
  const activeResult = resolvedActiveResultIndex >= 0 ? results[resolvedActiveResultIndex] : undefined
  const activeDescendant = showSearchPopover && activeResult ? getResultElementId(activeResult) : undefined
  const taskResults = results.filter((result) => result.kind === 'task')

  useEffect(() => {
    function handleGlobalKeyDown(event: globalThis.KeyboardEvent) {
      if (!isSearchShortcut(event)) return

      event.preventDefault()
      setTopbarOverflowOpen(false)
      if (activePage === 'queue') {
        openTopbarSearch()
      }
      setIsSearchOpen(true)
      window.setTimeout(() => {
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
      }, 0)
    }

    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [activePage, openTopbarSearch])

  useEffect(() => {
    if (!isSearchOpen) return

    function handleDocumentMouseDown(event: globalThis.MouseEvent) {
      if (!searchRootRef.current?.contains(event.target as Node)) {
        setIsSearchOpen(false)
      }
    }

    document.addEventListener('mousedown', handleDocumentMouseDown)
    return () => document.removeEventListener('mousedown', handleDocumentMouseDown)
  }, [isSearchOpen])

  useEffect(() => {
    if (!topbarOverflowOpen) return

    function handleDocumentMouseDown(event: globalThis.MouseEvent) {
      if (!topbarOverflowRef.current?.contains(event.target as Node)) {
        setTopbarOverflowOpen(false)
      }
    }

    function handleDocumentKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setTopbarOverflowOpen(false)
      }
    }

    document.addEventListener('mousedown', handleDocumentMouseDown)
    document.addEventListener('keydown', handleDocumentKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleDocumentMouseDown)
      document.removeEventListener('keydown', handleDocumentKeyDown)
    }
  }, [topbarOverflowOpen])

  const activateResult = async (result: WorkspaceSearchResult) => {
    setIsSearchOpen(false)
    closeTopbarSearch()

    if (result.kind === 'task') {
      await focusTaskInTree({
        taskId: result.taskId,
        projectId: result.projectId,
        expandProject,
        selectTaskAndLoad,
        focusTaskNode: (taskId) => (nodeRefs ? focusNode(taskId, nodeRefs.getNodeRefs(), { source: 'search' }) : false),
        pulseFocus,
      })
    }
  }

  const runTopbarAction = (action: () => void) => {
    setTopbarOverflowOpen(false)
    closeDetailPanel()
    action()
  }

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setIsSearchOpen(true)
      setActiveResultIndex((currentIndex) =>
        getNextSearchIndex({
          currentIndex,
          resultCount: results.length,
          direction: event.key === 'ArrowDown' ? 1 : -1,
        }),
      )
      return
    }

    if (event.key === 'Enter') {
      if (!showSearchPopover || results.length === 0) return

      event.preventDefault()
      const result = results[resolvedActiveResultIndex >= 0 ? resolvedActiveResultIndex : 0]
      if (result) {
        void activateResult(result)
      }
      return
    }

    if (event.key === 'Escape' && isSearchOpen) {
      event.preventDefault()
      setIsSearchOpen(false)
    }
  }

  const handleResultMouseDown = (
    event: MouseEvent<HTMLButtonElement>,
    result: WorkspaceSearchResult,
  ) => {
    event.preventDefault()
    void activateResult(result)
  }

  const renderResult = (result: WorkspaceSearchResult) => {
    const resultIndex = results.findIndex((item) => item.id === result.id)
    const isActive = resultIndex === resolvedActiveResultIndex

    return (
      <button
        key={result.id}
        id={getResultElementId(result)}
        type="button"
        role="option"
        aria-selected={isActive}
        className={`search-result${isActive ? ' active' : ''}`}
        onMouseEnter={() => setActiveResultIndex(resultIndex)}
        onMouseDown={(event) => handleResultMouseDown(event, result)}
      >
        <span className="search-result__main">
          <span className="search-result__title">{result.title}</span>
          <span className="search-result__subtitle">{result.subtitle}</span>
        </span>
        <span className={`search-result__badge search-result__badge--${result.kind}`}>{result.badge}</span>
      </button>
    )
  }

  const renderResultGroup = (label: string, groupResults: WorkspaceSearchResult[]) => {
    if (groupResults.length === 0) return null

    return (
      <div className="search-result-group">
        <div className="search-result-group__label">{label}</div>
        {groupResults.map(renderResult)}
      </div>
    )
  }

  return (
    <header className={`top-bar top-bar--docked top-bar--${activePage}`}>
      {activePage === 'tree' ? (
        <button
          type="button"
          className="icon-btn top-bar__worktrees"
          onClick={() => runTopbarAction(openWorktreesDrawer)}
          aria-label="Open worktrees"
          title="My Worktrees"
        >
          <MenuIcon />
        </button>
      ) : null}
      <button
        type="button"
        className="top-bar__drag"
        data-tauri-drag-region
        onPointerDown={(event) => {
          void startWindowDrag(event)
        }}
        aria-label="Drag WorkForest panel"
        title="Drag WorkForest"
      >
        <span className="brand">
          <span className="brand-mark brand-mark--compact">
            <WorkForestMarkIcon />
          </span>
          <span className="brand-title">WorkForest</span>
        </span>
      </button>

      <div className="top-bar__view-switch" aria-label="WorkForest views">
        <button
          type="button"
          className={`icon-btn${activePage === 'queue' ? ' active' : ''}`}
          onClick={() => runTopbarAction(() => {
            setIsSearchOpen(false)
            setActivePage('queue')
          })}
          aria-pressed={activePage === 'queue'}
          aria-label="Show Active Leaf Tasks"
          title="Active Leaf Tasks"
        >
          <ToolbarListModeIcon />
        </button>
        <button
          type="button"
          className={`icon-btn${activePage === 'tree' ? ' active' : ''}`}
          onClick={() => runTopbarAction(() => {
            setIsSearchOpen(false)
            setActivePage('tree')
          })}
          aria-pressed={activePage === 'tree'}
          aria-label="Show tree view"
          title="Tree view"
        >
          <ToolbarTreeModeIcon />
        </button>
      </div>

      <div className="top-actions">
        {activePage === 'tree' || topbarSearchOpen ? (
          <div className={`command-search-wrap${topbarSearchOpen ? ' command-search-wrap--overlay' : ''}`} ref={searchRootRef}>
            <label className="command-search">
              <SearchIcon />
              <input
                ref={searchInputRef}
                autoFocus={topbarSearchOpen}
                type="search"
                role="combobox"
                placeholder="Search tasks..."
                aria-label="Search tasks"
                aria-autocomplete="list"
                aria-expanded={showSearchPopover}
                aria-controls={SEARCH_LISTBOX_ID}
                aria-activedescendant={activeDescendant}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setIsSearchOpen(true)
                  setActiveResultIndex(0)
                }}
                onFocus={(event) => {
                  setIsSearchOpen(true)
                  if (topbarSearchOpen) event.currentTarget.select()
                }}
                onKeyDown={handleSearchKeyDown}
              />
              {topbarSearchOpen ? (
                <button
                  type="button"
                  className="command-search__close"
                  onClick={() => {
                    setIsSearchOpen(false)
                    closeTopbarSearch()
                  }}
                  aria-label="Close search"
                >
                  <CloseIcon />
                </button>
              ) : null}
              <span className="kbd">Ctrl K</span>
            </label>
            {showSearchPopover ? (
              <div id={SEARCH_LISTBOX_ID} role="listbox" className="search-popover">
                {results.length === 0 ? (
                  <div className="search-empty">No matching tasks.</div>
                ) : (
                  renderResultGroup('Tasks', taskResults)
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        {activePage === 'queue' ? (
          <div className="topbar-overflow" ref={topbarOverflowRef}>
            <button
              type="button"
              className={`icon-btn topbar-overflow__trigger${topbarOverflowOpen ? ' active' : ''}`}
              onClick={() => setTopbarOverflowOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={topbarOverflowOpen}
              aria-label="More actions"
              title="More actions"
            >
              <MoreIcon />
            </button>
            <div className="topbar-overflow__menu" role="menu" hidden={!topbarOverflowOpen}>
              <button
                type="button"
                role="menuitem"
                onClick={() => runTopbarAction(() => {
                  setIsSearchOpen(true)
                  openTopbarSearch()
                })}
              >
                <span>Search tasks</span>
              </button>
              <button type="button" role="menuitem" onClick={() => runTopbarAction(openEventsDrawer)}>
                <span>Recent Events</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!taskCategoryCatalogLoaded}
                onClick={() => runTopbarAction(() => openModal('manage_task_labels'))}
              >
                <span>Manage Task Labels</span>
              </button>
              <button type="button" role="menuitem" onClick={() => runTopbarAction(() => openModal('new_worktree'))}>
                <span>New Worktree</span>
              </button>
              <button type="button" role="menuitem" onClick={() => runTopbarAction(() => openModal('new_task'))}>
                <span>New Task</span>
              </button>
            </div>
          </div>
        ) : null}

        {activePage === 'tree' ? (
          <div className="top-actions__creation" aria-label="Create work items">
            <button
              type="button"
              className="pill-btn top-action-create"
              onClick={() => runTopbarAction(() => openModal('new_worktree'))}
              aria-label="New Worktree"
              title="New Worktree"
            >
              <span className="top-action-create__label">New Worktree</span>
            </button>
            <button
              type="button"
              className="pill-btn primary top-action-create"
              onClick={() => runTopbarAction(() => openModal('new_task'))}
              aria-label="New Task"
              title="New Task"
            >
              <span className="top-action-create__label">New Task</span>
            </button>
          </div>
        ) : null}

        <div className="top-actions__utility" aria-label="Window controls">
          {activePage === 'tree' ? (
            <>
              <button type="button" className="icon-btn" disabled={!taskCategoryCatalogLoaded} onClick={() => runTopbarAction(() => openModal('manage_task_labels'))} aria-label="Manage Task Labels" title="Manage Task Labels">
                <TagIcon />
              </button>
              <button type="button" className="icon-btn" onClick={() => runTopbarAction(openEventsDrawer)} aria-label="Recent Events" title="Recent Events">
                <BellIcon />
              </button>
            </>
          ) : null}
          <button
            type="button"
            className={`icon-btn${alwaysOnTop ? ' active' : ''}`}
            onClick={() => runTopbarAction(toggleAlwaysOnTop)}
            aria-pressed={alwaysOnTop}
            aria-label={alwaysOnTop ? 'Disable always on top' : 'Enable always on top'}
            title={alwaysOnTop ? 'Always on top' : 'Pin on top'}
          >
            <ToolbarPinTopIcon />
          </button>
          <button type="button" className="icon-btn" onClick={() => runTopbarAction(enterIslandMode)} aria-label="Minimize to island" title="Island">
            <MinimizeIcon />
          </button>
          <button type="button" className="icon-btn" onClick={() => runTopbarAction(() => void closeWorkForest())} aria-label="Close WorkForest" title="Close">
            <CloseIcon />
          </button>
        </div>
      </div>
    </header>
  )
}
