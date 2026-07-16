use std::{
  env,
  fs,
  path::{Path, PathBuf},
};

fn number(config: &serde_json::Value, key: &str) -> f64 {
  config
    .get(key)
    .and_then(serde_json::Value::as_f64)
    .unwrap_or_else(|| panic!("shell-layout.json is missing numeric key `{key}`"))
}

fn rust_f64(config: &serde_json::Value, key: &str) -> String {
  let value = number(config, key);
  if value.fract() == 0.0 {
    format!("{value:.1}")
  } else {
    value.to_string()
  }
}

fn write_shell_layout_constants() {
  let manifest_dir = PathBuf::from(env::var("CARGO_MANIFEST_DIR").expect("CARGO_MANIFEST_DIR is set"));
  let config_path = manifest_dir.join("../src/shared/shell-layout.json");
  let config_text = fs::read_to_string(&config_path).expect("read shared shell layout config");
  let config: serde_json::Value = serde_json::from_str(&config_text).expect("parse shared shell layout config");
  let out_dir = PathBuf::from(env::var("OUT_DIR").expect("OUT_DIR is set"));
  let generated_path = out_dir.join("shell_layout_constants.rs");
  let generated = format!(
    r#"pub const QUEUE_WINDOW_WIDTH: f64 = {queue_window_width};
pub const DEFAULT_TREE_WINDOW_WIDTH: f64 = {default_tree_window_width};
pub const MIN_TREE_WINDOW_WIDTH: f64 = {min_tree_window_width};
pub const WORK_AREA_WIDTH_MARGIN: f64 = {work_area_width_margin};
pub const DEFAULT_EXPANDED_HEIGHT: f64 = {default_expanded_height};
pub const MIN_EXPANDED_HEIGHT: f64 = {min_expanded_height};
pub const WORK_AREA_HEIGHT_MARGIN: f64 = {work_area_height_margin};
pub const ISLAND_COLLAPSED_WIDTH: f64 = {island_collapsed_width};
pub const ISLAND_COLLAPSED_VISIBLE_WIDTH: f64 = {island_collapsed_visible_width};
pub const ISLAND_COLLAPSED_HEIGHT: f64 = {island_collapsed_height};
pub const ISLAND_PREVIEW_WIDTH: f64 = {island_preview_width};
pub const ISLAND_PREVIEW_HEIGHT: f64 = {island_preview_height};
pub const SNAP_THRESHOLD: f64 = {snap_threshold};
"#,
    queue_window_width = rust_f64(&config, "queueWindowWidth"),
    default_tree_window_width = rust_f64(&config, "defaultTreeWindowWidth"),
    min_tree_window_width = rust_f64(&config, "minTreeWindowWidth"),
    work_area_width_margin = rust_f64(&config, "windowWidthMargin"),
    default_expanded_height = rust_f64(&config, "defaultExpandedHeight"),
    min_expanded_height = rust_f64(&config, "minExpandedHeight"),
    work_area_height_margin = rust_f64(&config, "windowHeightMargin"),
    island_collapsed_width = rust_f64(&config, "islandCollapsedWidth"),
    island_collapsed_visible_width = rust_f64(&config, "islandCollapsedVisibleWidth"),
    island_collapsed_height = rust_f64(&config, "islandCollapsedHeight"),
    island_preview_width = rust_f64(&config, "islandPreviewWidth"),
    island_preview_height = rust_f64(&config, "islandPreviewHeight"),
    snap_threshold = rust_f64(&config, "snapThreshold"),
  );

  fs::write(&generated_path, generated).expect("write generated shell layout constants");
  println!("cargo:rerun-if-changed={}", path_for_cargo(&config_path));
}

fn path_for_cargo(path: &Path) -> String {
  path.to_string_lossy().replace('\\', "/")
}

fn main() {
  write_shell_layout_constants();
  tauri_build::build()
}
