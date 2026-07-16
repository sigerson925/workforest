mod shell;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .manage(shell::SharedShellState::default())
    .setup(|app| {
      if let (Some(icon), Some(main_window)) = (
        app.default_window_icon().cloned(),
        app.get_webview_window("main"),
      ) {
        main_window.set_icon(icon)?;
      }

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      shell::initialize_shell,
      shell::set_shell_page,
      shell::enter_island_mode,
      shell::expand_island_preview,
      shell::collapse_island_preview,
      shell::restore_queue_from_island,
      shell::restore_expanded_shell,
      shell::set_always_on_top,
      shell::save_active_project,
      shell::close_workforest,
      shell::start_custom_window_drag,
      shell::update_custom_window_drag,
      shell::end_custom_window_drag,
      shell::start_island_drag,
      shell::update_island_drag,
      shell::end_island_drag,
      shell::start_vertical_resize,
      shell::update_vertical_resize,
      shell::end_vertical_resize,
      shell::start_tree_width_resize,
      shell::update_tree_width_resize,
      shell::end_tree_width_resize
    ])
    .run(tauri::generate_context!())
    .expect("error while running WorkForest");
}
