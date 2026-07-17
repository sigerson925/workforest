# Changelog

All notable changes to this project will be documented in this file.

The entries are ordered from newest to oldest.

## [Unreleased]

### Added

- GitHub Pages deployment for the standalone product landing page in `landing/`.

## [0.1.1] - 2026-07-16

### Changed

- Relicensed WorkForest releases from v0.1.1 onward under GNU GPL v3 only (`GPL-3.0-only`).
- Updated repository metadata and the product landing page to state the current GPLv3 license and published-source status.
- Added a lockfile-derived inventory of JavaScript and Rust dependency licenses.
- Kept v0.1.0 under the MIT License that accompanied that release.

## [0.1.0] - 2026-07-16

### Added

- Custom titles, colors, and ordering for the six stable task label types, including a dedicated settings modal and reset-to-default flow.
- Dexie schema version 8 for local task label presentation preferences without changing labels already assigned to tasks.
- A standalone product landing page in `landing/index.html` with local-only interactive workflow and label demos.
- Final Active Leaf Tasks queue UI in the right sidebar, including toolbar count, search, category/priority filters, category grouping, sort controls, selected-task focus, dense rows, close checkbox, progress log count, priority badge, assignee avatar, and overflow affordance.
- Optional single task category classification with a fixed catalog for `bug`, `feature`, `ui_ux`, `docs`, `chore`, and `research`.
- Dexie schema version 4 with a `categoryId` index on the `tasks` store.
- Service-layer category validation for task create, split, and update flows, including category clearing and `TASK_CATEGORY_CHANGED` events.
- Category selection in the new task modal, split task drawer, and task detail drawer.
- Active leaf queue utilities for local search, filter, group, sort, and drag-reorder eligibility.
- Focused tests for category validation, category service behavior, Dexie schema indexing, active leaf queue transforms, row rendering, modal controls, detail editing, and drag reorder constraints.
- Documentation for active leaf queue behavior, task categories, and drag-and-drop priority ordering.
- **Drag-and-Drop Priority Ordering**: Active leaf tasks in the right sidebar can now be reordered via drag-and-drop. List position automatically maps to priority (position 1 -> P0, position 2 -> P1, position 3 -> P2, position 4+ -> P3). Priority changes save immediately to the database.
- `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` dependencies for drag-and-drop functionality.
- `batchUpdateTaskPriorities()` service method for atomic priority updates.
- Visual drag feedback: drag handle, drop indicators, and dragging state styling.
- WorkForest user-facing branding and in-app worktree creation.

### Changed

- Replaced the previous active leaf dock-card sidebar presentation with the compact final queue row layout.
- Active leaf queue view data now omits derived task display codes and includes category display metadata, progress entry count, updated labels, and searchable text.
- Drag priority reordering is now constrained to the default/manual queue view and disabled in search, filtered, grouped, or non-manual sorted views.
- Tree and dock progress bars now use the same task progress calculation as the detail drawer after reopen, so active leaf tasks with progress logs no longer show 0% on the canvas.
- Closed task workflow controls now reflect the two-state task state machine: Add Progress and Close Task are disabled, Split Task is replaced by Reopen Task, and reopening also reopens closed ancestors while leaving descendants unchanged.
- Active Leaf Sidebar now supports drag-and-drop interaction for priority management.
- Task priority can be set via drag-and-drop in addition to manual selection in task forms.

### Fixed

- Split Task child descriptions are now scoped per child task instead of applying one shared description to every created child.

## [2026-06-07] - M4 to M7 implementation

### Added

- Zustand stores for UI, task, and agent state.
- AppShell with top bar, three-column layout, recent events bar, and toast feedback.
- WorkForest tree, Active Leaves, Task Detail, and Agent Dock panels.
- New Task, Add Progress, Split Task, and Close Task dialogs.
- Demo workspace bootstrap so the UI opens with sample data.

### Changed

- Replaced the placeholder landing page with a functional interactive application shell.
- Connected UI actions to service-layer operations and reload flows.
- Added project selection, task selection, agent filtering, and sort controls in the top bar.
- Updated README to reflect the current usage and interactive UI.

## [2026-06-07]

### Added

- Domain models for Project, Task, ProgressEntry, TaskEvent, AgentProfile, and view models.
- Core task-tree logic for Active Leaves, task path, ancestors, descendants, children progress, and invariants.
- Closure helper for auto-close ancestor evaluation.
- Dexie IndexedDB schema and repository layer for projects, tasks, progress entries, task events, and agents.
- Service layer for project, task, progress, query, and agent operations.
- Domain error model and shared runtime helpers.
- Unit tests covering active leaves, task tree logic, and invariants.
- Vite type declaration for CSS imports.

### Changed

- Upgraded active leaf calculation to an O(n) children-count map approach.
- Added projectId to TaskEvent to support recent-events queries.
- Added build and test validation to the current implementation baseline.
