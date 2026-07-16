use serde::{Deserialize, Serialize};
use std::{
  fs,
  path::PathBuf,
  sync::{Arc, Mutex},
};
use tauri::{AppHandle, LogicalPosition, LogicalSize, Manager, Position, Runtime, Size, State, Window};

include!(concat!(env!("OUT_DIR"), "/shell_layout_constants.rs"));

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum ActivePage {
  Queue,
  Tree,
}

impl Default for ActivePage {
  fn default() -> Self {
    Self::Queue
  }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum WindowMode {
  Expanded,
  Island,
}

impl Default for WindowMode {
  fn default() -> Self {
    Self::Expanded
  }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum IslandVisualState {
  Collapsed,
  ExpandedPreview,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum IslandDockEdge {
  Left,
  Right,
}

impl Default for IslandDockEdge {
  fn default() -> Self {
    Self::Right
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShellPreferences {
  pub shared_expanded_height: f64,
  pub tree_expanded_width: f64,
  pub last_expanded_page: ActivePage,
  pub active_project_id: Option<String>,
  pub always_on_top: bool,
  #[serde(default)]
  pub island_dock_edge: IslandDockEdge,
  #[serde(default)]
  pub island_dock_offset_y: Option<f64>,
}

impl Default for ShellPreferences {
  fn default() -> Self {
    Self {
      shared_expanded_height: DEFAULT_EXPANDED_HEIGHT,
      tree_expanded_width: DEFAULT_TREE_WINDOW_WIDTH,
      last_expanded_page: ActivePage::Queue,
      active_project_id: None,
      always_on_top: true,
      island_dock_edge: IslandDockEdge::Right,
      island_dock_offset_y: None,
    }
  }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WorkArea {
  pub x: f64,
  pub y: f64,
  pub width: f64,
  pub height: f64,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ShellLayout {
  pub x: f64,
  pub y: f64,
  pub width: f64,
  pub height: f64,
}

#[derive(Debug, Clone, Copy, PartialEq)]
enum ShellInteraction {
  Idle,
  ProgrammaticSync,
  UserDraggingWindow {
    start_cursor_x: f64,
    start_cursor_y: f64,
    start_window_x: f64,
    start_window_y: f64,
  },
  UserDraggingIsland {
    start_cursor_x: f64,
    start_cursor_y: f64,
    start_window_x: f64,
    start_window_y: f64,
  },
  UserResizingHeight {
    edge: ResizeEdge,
    start_cursor_y: f64,
    start_window_y: f64,
    start_height: f64,
  },
  UserResizingTreeWidth {
    start_cursor_x: f64,
    start_window_x: f64,
    start_width: f64,
  },
  ApplyingIsland,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum ResizeEdge {
  North,
  South,
}

#[derive(Debug, Clone)]
pub struct ShellState {
  pub preferences: ShellPreferences,
  pub active_page: ActivePage,
  pub window_mode: WindowMode,
  pub island_visual_state: IslandVisualState,
  interaction: ShellInteraction,
}

impl Default for ShellState {
  fn default() -> Self {
    let preferences = ShellPreferences::default();
    Self {
      active_page: preferences.last_expanded_page,
      preferences,
      window_mode: WindowMode::Expanded,
      island_visual_state: IslandVisualState::Collapsed,
      interaction: ShellInteraction::Idle,
    }
  }
}

pub type SharedShellState = Arc<Mutex<ShellState>>;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InitializeShellResult {
  pub preferences: ShellPreferences,
  pub active_page: ActivePage,
}

fn clamp(value: f64, min: f64, max: f64) -> f64 {
  value.max(min).min(max.max(min))
}

pub fn clamp_tree_width(width: f64, work_area: WorkArea) -> f64 {
  let max_width = (work_area.width - WORK_AREA_WIDTH_MARGIN).max(1.0);
  let min_width = MIN_TREE_WINDOW_WIDTH.min(max_width);
  clamp(width, min_width, max_width)
}

pub fn clamp_expanded_height(height: f64, work_area: WorkArea) -> f64 {
  clamp(
    height,
    MIN_EXPANDED_HEIGHT.min(work_area.height),
    (work_area.height - WORK_AREA_HEIGHT_MARGIN).max(1.0),
  )
}

pub fn page_width(page: ActivePage, tree_width: f64, work_area: WorkArea) -> f64 {
  match page {
    ActivePage::Queue => QUEUE_WINDOW_WIDTH.min(work_area.width),
    ActivePage::Tree => clamp_tree_width(tree_width, work_area),
  }
}

pub fn expanded_layout(work_area: WorkArea, page: ActivePage, prefs: &ShellPreferences) -> ShellLayout {
  let width = page_width(page, prefs.tree_expanded_width, work_area);
  let height = clamp_expanded_height(prefs.shared_expanded_height, work_area);

  ShellLayout {
    x: work_area.x + work_area.width - width,
    y: work_area.y + ((work_area.height - height) / 2.0).max(0.0),
    width,
    height,
  }
}

pub fn default_island_dock_offset_y(work_area: WorkArea) -> f64 {
  work_area.height / 2.0
}

pub fn clamp_island_dock_offset_y(work_area: WorkArea, island_height: f64, offset_y: Option<f64>) -> f64 {
  let safe_height = island_height.min(work_area.height);
  let min_center = safe_height / 2.0;
  let max_center = (work_area.height - safe_height / 2.0).max(min_center);
  clamp(offset_y.unwrap_or_else(|| default_island_dock_offset_y(work_area)), min_center, max_center)
}

pub fn collapsed_island_layout(work_area: WorkArea, prefs: &ShellPreferences) -> ShellLayout {
  let width = ISLAND_COLLAPSED_WIDTH.min(work_area.width);
  let height = ISLAND_COLLAPSED_HEIGHT.min(work_area.height);
  let visible_width = ISLAND_COLLAPSED_VISIBLE_WIDTH.min(width);
  let center_y = clamp_island_dock_offset_y(work_area, height, prefs.island_dock_offset_y);
  let x = match prefs.island_dock_edge {
    IslandDockEdge::Left => work_area.x - (width - visible_width),
    IslandDockEdge::Right => work_area.x + work_area.width - visible_width,
  };

  ShellLayout {
    x,
    y: work_area.y + (center_y - height / 2.0).max(0.0),
    width,
    height,
  }
}

pub fn expanded_island_preview_layout(work_area: WorkArea, prefs: &ShellPreferences) -> ShellLayout {
  let width = ISLAND_PREVIEW_WIDTH.min(work_area.width);
  let height = ISLAND_PREVIEW_HEIGHT.min(work_area.height);
  let center_y = clamp_island_dock_offset_y(work_area, height, prefs.island_dock_offset_y);
  let x = match prefs.island_dock_edge {
    IslandDockEdge::Left => work_area.x,
    IslandDockEdge::Right => work_area.x + work_area.width - width,
  };

  ShellLayout {
    x,
    y: work_area.y + (center_y - height / 2.0).max(0.0),
    width,
    height,
  }
}

pub fn snap_island_dock_from_layout(work_area: WorkArea, layout: ShellLayout) -> (IslandDockEdge, f64) {
  let center_x = layout.x + layout.width / 2.0;
  let center_y = layout.y + layout.height / 2.0 - work_area.y;
  let edge = if center_x < work_area.x + work_area.width / 2.0 {
    IslandDockEdge::Left
  } else {
    IslandDockEdge::Right
  };
  let offset_y = clamp_island_dock_offset_y(work_area, layout.height, Some(center_y));

  (edge, offset_y)
}

pub fn should_snap_to_right_edge(window_right: f64, work_area_right: f64) -> bool {
  (work_area_right - window_right).abs() <= SNAP_THRESHOLD
}

fn prefs_path<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
  let dir = app
    .path()
    .app_config_dir()
    .map_err(|error| format!("Failed to resolve app config dir: {error}"))?;
  Ok(dir.join("workforest-shell.json"))
}

fn load_preferences<R: Runtime>(app: &AppHandle<R>) -> ShellPreferences {
  let path = match prefs_path(app) {
    Ok(path) => path,
    Err(_) => return ShellPreferences::default(),
  };

  let Ok(contents) = fs::read_to_string(path) else {
    return ShellPreferences::default();
  };

  serde_json::from_str::<ShellPreferences>(&contents).unwrap_or_default()
}

fn save_preferences<R: Runtime>(app: &AppHandle<R>, prefs: &ShellPreferences) -> Result<(), String> {
  let path = prefs_path(app)?;
  if let Some(parent) = path.parent() {
    fs::create_dir_all(parent).map_err(|error| format!("Failed to create config dir: {error}"))?;
  }
  let contents = serde_json::to_string_pretty(prefs)
    .map_err(|error| format!("Failed to serialize shell preferences: {error}"))?;
  fs::write(path, contents).map_err(|error| format!("Failed to write shell preferences: {error}"))
}

fn monitor_work_area<R: Runtime>(window: &Window<R>) -> Result<(WorkArea, f64), String> {
  let monitor = window
    .current_monitor()
    .map_err(|error| format!("Failed to get current monitor: {error}"))?
    .ok_or_else(|| "No current monitor available".to_string())?;
  let scale = monitor.scale_factor();
  let position = monitor.position();
  let size = monitor.size();

  Ok((
    WorkArea {
      x: position.x as f64 / scale,
      y: position.y as f64 / scale,
      width: size.width as f64 / scale,
      height: size.height as f64 / scale,
    },
    scale,
  ))
}

fn apply_layout<R: Runtime>(window: &Window<R>, layout: ShellLayout) -> Result<(), String> {
  window
    .set_size(Size::Logical(LogicalSize {
      width: layout.width,
      height: layout.height,
    }))
    .map_err(|error| format!("Failed to set window size: {error}"))?;
  window
    .set_position(Position::Logical(LogicalPosition {
      x: layout.x,
      y: layout.y,
    }))
    .map_err(|error| format!("Failed to set window position: {error}"))
}

fn apply_width_constraints<R: Runtime>(window: &Window<R>, width: f64) -> Result<(), String> {
  window
    .set_min_size(Some(Size::Logical(LogicalSize { width, height: 1.0 })))
    .map_err(|error| format!("Failed to set min size: {error}"))?;
  window
    .set_max_size(Some(Size::Logical(LogicalSize {
      width,
      height: f64::MAX,
    })))
    .map_err(|error| format!("Failed to set max size: {error}"))
}

fn current_logical_position<R: Runtime>(window: &Window<R>, scale: f64) -> Result<(f64, f64), String> {
  let position = window
    .outer_position()
    .map_err(|error| format!("Failed to get outer position: {error}"))?;
  Ok((position.x as f64 / scale, position.y as f64 / scale))
}

fn current_logical_size<R: Runtime>(window: &Window<R>, scale: f64) -> Result<(f64, f64), String> {
  let size = window
    .outer_size()
    .map_err(|error| format!("Failed to get outer size: {error}"))?;
  Ok((size.width as f64 / scale, size.height as f64 / scale))
}

#[tauri::command]
pub fn initialize_shell<R: Runtime>(
  app: AppHandle<R>,
  window: Window<R>,
  state: State<'_, SharedShellState>,
) -> Result<InitializeShellResult, String> {
  let (work_area, _) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.preferences = load_preferences(&app);
  shell.preferences.shared_expanded_height =
    clamp_expanded_height(shell.preferences.shared_expanded_height, work_area);
  shell.preferences.tree_expanded_width =
    clamp_tree_width(shell.preferences.tree_expanded_width, work_area);
  shell.preferences.island_dock_offset_y = Some(clamp_island_dock_offset_y(
    work_area,
    ISLAND_PREVIEW_HEIGHT.min(work_area.height),
    shell.preferences.island_dock_offset_y,
  ));
  shell.active_page = shell.preferences.last_expanded_page;
  shell.window_mode = WindowMode::Expanded;
  shell.island_visual_state = IslandVisualState::Collapsed;
  shell.interaction = ShellInteraction::ProgrammaticSync;

  let width = page_width(shell.active_page, shell.preferences.tree_expanded_width, work_area);
  apply_width_constraints(&window, width)?;
  apply_layout(&window, expanded_layout(work_area, shell.active_page, &shell.preferences))?;
  window
    .set_always_on_top(shell.preferences.always_on_top)
    .map_err(|error| format!("Failed to set always on top: {error}"))?;
  save_preferences(&app, &shell.preferences)?;
  shell.interaction = ShellInteraction::Idle;

  Ok(InitializeShellResult {
    preferences: shell.preferences.clone(),
    active_page: shell.active_page,
  })
}

#[tauri::command]
pub fn set_shell_page<R: Runtime>(
  app: AppHandle<R>,
  window: Window<R>,
  state: State<'_, SharedShellState>,
  page: ActivePage,
) -> Result<ShellPreferences, String> {
  let (work_area, _) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.active_page = page;
  shell.window_mode = WindowMode::Expanded;
  shell.preferences.last_expanded_page = page;
  shell.preferences.tree_expanded_width =
    clamp_tree_width(shell.preferences.tree_expanded_width, work_area);
  shell.preferences.shared_expanded_height =
    clamp_expanded_height(shell.preferences.shared_expanded_height, work_area);
  shell.interaction = ShellInteraction::ProgrammaticSync;

  let width = page_width(page, shell.preferences.tree_expanded_width, work_area);
  apply_width_constraints(&window, width)?;
  apply_layout(&window, expanded_layout(work_area, page, &shell.preferences))?;
  save_preferences(&app, &shell.preferences)?;
  shell.interaction = ShellInteraction::Idle;

  Ok(shell.preferences.clone())
}

#[tauri::command]
pub fn enter_island_mode<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
) -> Result<(), String> {
  let (work_area, _) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.window_mode = WindowMode::Island;
  shell.island_visual_state = IslandVisualState::Collapsed;
  shell.interaction = ShellInteraction::ApplyingIsland;
  apply_width_constraints(&window, ISLAND_COLLAPSED_WIDTH.min(work_area.width))?;
  apply_layout(&window, collapsed_island_layout(work_area, &shell.preferences))?;
  shell.interaction = ShellInteraction::Idle;
  Ok(())
}

#[tauri::command]
pub fn expand_island_preview<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
) -> Result<(), String> {
  let (work_area, _) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  if shell.window_mode != WindowMode::Island {
    return Ok(());
  }

  shell.island_visual_state = IslandVisualState::ExpandedPreview;
  shell.interaction = ShellInteraction::ApplyingIsland;
  apply_width_constraints(&window, ISLAND_PREVIEW_WIDTH.min(work_area.width))?;
  apply_layout(&window, expanded_island_preview_layout(work_area, &shell.preferences))?;
  shell.interaction = ShellInteraction::Idle;
  Ok(())
}

#[tauri::command]
pub fn collapse_island_preview<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
) -> Result<(), String> {
  let (work_area, _) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  if shell.window_mode != WindowMode::Island {
    return Ok(());
  }

  shell.island_visual_state = IslandVisualState::Collapsed;
  shell.interaction = ShellInteraction::ApplyingIsland;
  apply_width_constraints(&window, ISLAND_COLLAPSED_WIDTH.min(work_area.width))?;
  apply_layout(&window, collapsed_island_layout(work_area, &shell.preferences))?;
  shell.interaction = ShellInteraction::Idle;
  Ok(())
}

#[tauri::command]
pub fn restore_queue_from_island<R: Runtime>(
  app: AppHandle<R>,
  window: Window<R>,
  state: State<'_, SharedShellState>,
) -> Result<ShellPreferences, String> {
  let (work_area, _) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.window_mode = WindowMode::Expanded;
  shell.active_page = ActivePage::Queue;
  shell.island_visual_state = IslandVisualState::Collapsed;
  shell.preferences.last_expanded_page = ActivePage::Queue;
  shell.preferences.shared_expanded_height =
    clamp_expanded_height(shell.preferences.shared_expanded_height, work_area);
  shell.interaction = ShellInteraction::ProgrammaticSync;

  let width = page_width(ActivePage::Queue, shell.preferences.tree_expanded_width, work_area);
  apply_width_constraints(&window, width)?;
  apply_layout(&window, expanded_layout(work_area, ActivePage::Queue, &shell.preferences))?;
  save_preferences(&app, &shell.preferences)?;
  shell.interaction = ShellInteraction::Idle;
  Ok(shell.preferences.clone())
}

#[tauri::command]
pub fn restore_expanded_shell<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
) -> Result<ShellPreferences, String> {
  let (work_area, _) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.window_mode = WindowMode::Expanded;
  shell.active_page = shell.preferences.last_expanded_page;
  shell.island_visual_state = IslandVisualState::Collapsed;
  shell.interaction = ShellInteraction::ProgrammaticSync;
  let width = page_width(shell.active_page, shell.preferences.tree_expanded_width, work_area);
  apply_width_constraints(&window, width)?;
  apply_layout(&window, expanded_layout(work_area, shell.active_page, &shell.preferences))?;
  shell.interaction = ShellInteraction::Idle;
  Ok(shell.preferences.clone())
}

#[tauri::command]
pub fn set_always_on_top<R: Runtime>(
  app: AppHandle<R>,
  window: Window<R>,
  state: State<'_, SharedShellState>,
  always_on_top: bool,
) -> Result<ShellPreferences, String> {
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.preferences.always_on_top = always_on_top;
  window
    .set_always_on_top(always_on_top)
    .map_err(|error| format!("Failed to set always on top: {error}"))?;
  save_preferences(&app, &shell.preferences)?;
  Ok(shell.preferences.clone())
}

#[tauri::command]
pub fn save_active_project<R: Runtime>(
  app: AppHandle<R>,
  state: State<'_, SharedShellState>,
  active_project_id: Option<String>,
) -> Result<ShellPreferences, String> {
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.preferences.active_project_id = active_project_id;
  save_preferences(&app, &shell.preferences)?;
  Ok(shell.preferences.clone())
}

#[tauri::command]
pub fn close_workforest<R: Runtime>(app: AppHandle<R>) {
  app.exit(0);
}

#[tauri::command]
pub fn start_custom_window_drag<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
  screen_x: f64,
  screen_y: f64,
) -> Result<(), String> {
  let (_, scale) = monitor_work_area(&window)?;
  let (x, y) = current_logical_position(&window, scale)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.interaction = ShellInteraction::UserDraggingWindow {
    start_cursor_x: screen_x,
    start_cursor_y: screen_y,
    start_window_x: x,
    start_window_y: y,
  };
  Ok(())
}

#[tauri::command]
pub fn update_custom_window_drag<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
  screen_x: f64,
  screen_y: f64,
) -> Result<(), String> {
  let shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  if let ShellInteraction::UserDraggingWindow {
    start_cursor_x,
    start_cursor_y,
    start_window_x,
    start_window_y,
  } = shell.interaction
  {
    window
      .set_position(Position::Logical(LogicalPosition {
        x: start_window_x + (screen_x - start_cursor_x),
        y: start_window_y + (screen_y - start_cursor_y),
      }))
      .map_err(|error| format!("Failed to drag window: {error}"))?;
  }
  Ok(())
}

#[tauri::command]
pub fn end_custom_window_drag<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
) -> Result<(), String> {
  let (work_area, scale) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  let (x, _) = current_logical_position(&window, scale)?;
  let width = page_width(shell.active_page, shell.preferences.tree_expanded_width, work_area);
  let right = x + width;
  shell.interaction = ShellInteraction::Idle;

  if shell.window_mode == WindowMode::Expanded && should_snap_to_right_edge(right, work_area.x + work_area.width) {
    shell.interaction = ShellInteraction::ProgrammaticSync;
    apply_layout(&window, expanded_layout(work_area, shell.active_page, &shell.preferences))?;
    shell.interaction = ShellInteraction::Idle;
  }
  Ok(())
}

#[tauri::command]
pub fn start_island_drag<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
  screen_x: f64,
  screen_y: f64,
) -> Result<(), String> {
  let (_, scale) = monitor_work_area(&window)?;
  let (x, y) = current_logical_position(&window, scale)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  if shell.window_mode != WindowMode::Island {
    return Ok(());
  }

  shell.interaction = ShellInteraction::UserDraggingIsland {
    start_cursor_x: screen_x,
    start_cursor_y: screen_y,
    start_window_x: x,
    start_window_y: y,
  };
  Ok(())
}

#[tauri::command]
pub fn update_island_drag<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
  screen_x: f64,
  screen_y: f64,
) -> Result<(), String> {
  let shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  if let ShellInteraction::UserDraggingIsland {
    start_cursor_x,
    start_cursor_y,
    start_window_x,
    start_window_y,
  } = shell.interaction
  {
    window
      .set_position(Position::Logical(LogicalPosition {
        x: start_window_x + (screen_x - start_cursor_x),
        y: start_window_y + (screen_y - start_cursor_y),
      }))
      .map_err(|error| format!("Failed to drag island: {error}"))?;
  }
  Ok(())
}

#[tauri::command]
pub fn end_island_drag<R: Runtime>(
  app: AppHandle<R>,
  window: Window<R>,
  state: State<'_, SharedShellState>,
) -> Result<ShellPreferences, String> {
  let (work_area, scale) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  let (x, y) = current_logical_position(&window, scale)?;
  let (width, height) = current_logical_size(&window, scale)?;
  let (edge, offset_y) = snap_island_dock_from_layout(work_area, ShellLayout { x, y, width, height });
  shell.preferences.island_dock_edge = edge;
  shell.preferences.island_dock_offset_y = Some(offset_y);
  shell.interaction = ShellInteraction::ApplyingIsland;

  if shell.window_mode == WindowMode::Island {
    match shell.island_visual_state {
      IslandVisualState::Collapsed => {
        apply_width_constraints(&window, ISLAND_COLLAPSED_WIDTH.min(work_area.width))?;
        apply_layout(&window, collapsed_island_layout(work_area, &shell.preferences))?;
      }
      IslandVisualState::ExpandedPreview => {
        apply_width_constraints(&window, ISLAND_PREVIEW_WIDTH.min(work_area.width))?;
        apply_layout(&window, expanded_island_preview_layout(work_area, &shell.preferences))?;
      }
    }
  }

  save_preferences(&app, &shell.preferences)?;
  shell.interaction = ShellInteraction::Idle;
  Ok(shell.preferences.clone())
}

#[tauri::command]
pub fn start_vertical_resize<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
  edge: ResizeEdge,
  screen_y: f64,
) -> Result<(), String> {
  let (_, scale) = monitor_work_area(&window)?;
  let (_, y) = current_logical_position(&window, scale)?;
  let (_, height) = current_logical_size(&window, scale)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.interaction = ShellInteraction::UserResizingHeight {
    edge,
    start_cursor_y: screen_y,
    start_window_y: y,
    start_height: height,
  };
  Ok(())
}

#[tauri::command]
pub fn update_vertical_resize<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
  screen_y: f64,
) -> Result<(), String> {
  let (work_area, _) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  if let ShellInteraction::UserResizingHeight {
    edge,
    start_cursor_y,
    start_window_y,
    start_height,
  } = shell.interaction
  {
    let delta = screen_y - start_cursor_y;
    let (next_y, next_height) = match edge {
      ResizeEdge::South => (start_window_y, clamp_expanded_height(start_height + delta, work_area)),
      ResizeEdge::North => {
        let unclamped = start_height - delta;
        let next_height = clamp_expanded_height(unclamped, work_area);
        (start_window_y + (start_height - next_height), next_height)
      }
    };
    shell.preferences.shared_expanded_height = next_height;
    let width = page_width(shell.active_page, shell.preferences.tree_expanded_width, work_area);
    window
      .set_size(Size::Logical(LogicalSize {
        width,
        height: next_height,
      }))
      .map_err(|error| format!("Failed to resize window: {error}"))?;
    window
      .set_position(Position::Logical(LogicalPosition { x: work_area.x + work_area.width - width, y: next_y }))
      .map_err(|error| format!("Failed to move window while resizing: {error}"))?;
  }
  Ok(())
}

#[tauri::command]
pub fn end_vertical_resize<R: Runtime>(
  app: AppHandle<R>,
  state: State<'_, SharedShellState>,
) -> Result<ShellPreferences, String> {
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.interaction = ShellInteraction::Idle;
  save_preferences(&app, &shell.preferences)?;
  Ok(shell.preferences.clone())
}

#[tauri::command]
pub fn start_tree_width_resize<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
  screen_x: f64,
) -> Result<(), String> {
  let (_, scale) = monitor_work_area(&window)?;
  let (x, _) = current_logical_position(&window, scale)?;
  let (width, _) = current_logical_size(&window, scale)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.interaction = ShellInteraction::UserResizingTreeWidth {
    start_cursor_x: screen_x,
    start_window_x: x,
    start_width: width,
  };
  Ok(())
}

#[tauri::command]
pub fn update_tree_width_resize<R: Runtime>(
  window: Window<R>,
  state: State<'_, SharedShellState>,
  screen_x: f64,
) -> Result<(), String> {
  let (work_area, _) = monitor_work_area(&window)?;
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  if shell.active_page != ActivePage::Tree {
    return Ok(());
  }
  if let ShellInteraction::UserResizingTreeWidth {
    start_cursor_x,
    start_width,
    ..
  } = shell.interaction
  {
    let next_width = clamp_tree_width(start_width - (screen_x - start_cursor_x), work_area);
    shell.preferences.tree_expanded_width = next_width;
    apply_width_constraints(&window, next_width)?;
    window
      .set_size(Size::Logical(LogicalSize {
        width: next_width,
        height: shell.preferences.shared_expanded_height,
      }))
      .map_err(|error| format!("Failed to resize tree width: {error}"))?;
    window
      .set_position(Position::Logical(LogicalPosition {
        x: work_area.x + work_area.width - next_width,
        y: window
          .outer_position()
          .map_err(|error| format!("Failed to get current position: {error}"))?
          .y as f64
          / monitor_work_area(&window)?.1,
      }))
      .map_err(|error| format!("Failed to anchor tree width resize: {error}"))?;
  }
  Ok(())
}

#[tauri::command]
pub fn end_tree_width_resize<R: Runtime>(
  app: AppHandle<R>,
  state: State<'_, SharedShellState>,
) -> Result<ShellPreferences, String> {
  let mut shell = state.lock().map_err(|_| "Shell state poisoned".to_string())?;
  shell.interaction = ShellInteraction::Idle;
  save_preferences(&app, &shell.preferences)?;
  Ok(shell.preferences.clone())
}

#[cfg(test)]
mod tests {
  use super::*;

  fn work_area() -> WorkArea {
    WorkArea {
      x: 0.0,
      y: 0.0,
      width: 1920.0,
      height: 1040.0,
    }
  }

  #[test]
  fn queue_layout_uses_fixed_width_and_centered_height() {
    let prefs = ShellPreferences::default();
    assert_eq!(
      expanded_layout(work_area(), ActivePage::Queue, &prefs),
      ShellLayout {
        x: work_area().width - QUEUE_WINDOW_WIDTH,
        y: 140.0,
        width: QUEUE_WINDOW_WIDTH,
        height: 760.0,
      }
    );
  }

  #[test]
  fn tree_width_is_clamped_to_screen_margin() {
    let area = WorkArea {
      x: 0.0,
      y: 0.0,
      width: 800.0,
      height: 700.0,
    };

    assert_eq!(clamp_tree_width(1200.0, area), 776.0);
    assert_eq!(clamp_tree_width(300.0, area), 776.0);
  }

  #[test]
  fn height_is_clamped_to_work_area_margin() {
    let area = WorkArea {
      x: 0.0,
      y: 0.0,
      width: 1200.0,
      height: 620.0,
    };

    assert_eq!(clamp_expanded_height(1200.0, area), 572.0);
    assert_eq!(clamp_expanded_height(300.0, area), 520.0);
  }

  #[test]
  fn right_snap_uses_threshold() {
    assert!(should_snap_to_right_edge(1900.0, 1920.0));
    assert!(!should_snap_to_right_edge(1880.0, 1920.0));
  }

  #[test]
  fn default_preferences_include_only_persisted_shell_fields() {
    let prefs = ShellPreferences::default();

    assert_eq!(prefs.shared_expanded_height, DEFAULT_EXPANDED_HEIGHT);
    assert_eq!(prefs.tree_expanded_width, DEFAULT_TREE_WINDOW_WIDTH);
    assert_eq!(prefs.last_expanded_page, ActivePage::Queue);
    assert_eq!(prefs.active_project_id, None);
    assert!(prefs.always_on_top);
    assert_eq!(prefs.island_dock_edge, IslandDockEdge::Right);
    assert_eq!(prefs.island_dock_offset_y, None);
  }

  #[test]
  fn island_layouts_are_edge_anchored_and_offset_clamped() {
    let right_prefs = ShellPreferences {
      island_dock_offset_y: Some(520.0),
      ..ShellPreferences::default()
    };
    assert_eq!(
      collapsed_island_layout(work_area(), &right_prefs),
      ShellLayout {
        x: work_area().width - ISLAND_COLLAPSED_VISIBLE_WIDTH,
        y: 472.0,
        width: ISLAND_COLLAPSED_WIDTH,
        height: ISLAND_COLLAPSED_HEIGHT,
      }
    );
    assert_eq!(
      expanded_island_preview_layout(work_area(), &right_prefs),
      ShellLayout {
        x: work_area().width - ISLAND_PREVIEW_WIDTH,
        y: 472.0,
        width: ISLAND_PREVIEW_WIDTH,
        height: ISLAND_PREVIEW_HEIGHT,
      }
    );

    let left_prefs = ShellPreferences {
      island_dock_edge: IslandDockEdge::Left,
      island_dock_offset_y: Some(20.0),
      ..ShellPreferences::default()
    };
    assert_eq!(
      collapsed_island_layout(work_area(), &left_prefs),
      ShellLayout {
        x: -(ISLAND_COLLAPSED_WIDTH - ISLAND_COLLAPSED_VISIBLE_WIDTH),
        y: 0.0,
        width: ISLAND_COLLAPSED_WIDTH,
        height: ISLAND_COLLAPSED_HEIGHT,
      }
    );
    assert_eq!(
      expanded_island_preview_layout(work_area(), &left_prefs),
      ShellLayout {
        x: 0.0,
        y: 0.0,
        width: ISLAND_PREVIEW_WIDTH,
        height: ISLAND_PREVIEW_HEIGHT,
      }
    );
  }

  #[test]
  fn island_drag_release_snaps_to_nearest_edge() {
    assert_eq!(
      snap_island_dock_from_layout(
        work_area(),
        ShellLayout {
          x: 20.0,
          y: 400.0,
          width: ISLAND_PREVIEW_WIDTH,
          height: ISLAND_PREVIEW_HEIGHT,
        },
      ),
      (IslandDockEdge::Left, 448.0),
    );
    assert_eq!(
      snap_island_dock_from_layout(
        work_area(),
        ShellLayout {
          x: 1700.0,
          y: 1000.0,
          width: ISLAND_PREVIEW_WIDTH,
          height: ISLAND_PREVIEW_HEIGHT,
        },
      ),
      (IslandDockEdge::Right, 992.0),
    );
  }

  #[test]
  fn expanded_layout_preserves_height_while_page_width_changes() {
    let prefs = ShellPreferences {
      shared_expanded_height: 700.0,
      tree_expanded_width: 900.0,
      ..ShellPreferences::default()
    };

    let queue = expanded_layout(work_area(), ActivePage::Queue, &prefs);
    let tree = expanded_layout(work_area(), ActivePage::Tree, &prefs);

    assert_eq!(queue.height, 700.0);
    assert_eq!(tree.height, 700.0);
    assert_eq!(queue.width, QUEUE_WINDOW_WIDTH);
    assert_eq!(tree.width, 900.0);
    assert_eq!(queue.x + queue.width, tree.x + tree.width);
  }
}
