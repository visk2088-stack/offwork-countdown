#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod shell;
mod windows;

#[tauri::command]
async fn open_settings(app: tauri::AppHandle) -> Result<(), String> {
    windows::open_settings(&app)
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            use tauri::Manager;
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .setup(|app| {
            shell::setup(app.handle()).map_err(std::io::Error::other)?;
            windows::init(app.handle()).map_err(std::io::Error::other)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            shell::get_state, shell::patch_state, shell::update_tooltip,
            windows::hide_widget, windows::start_drag, windows::close_settings, open_settings
        ])
        .run(tauri::generate_context!())
        .expect("desktop widget initialization failed");
}
