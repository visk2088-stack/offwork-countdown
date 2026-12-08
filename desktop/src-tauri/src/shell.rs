use crate::windows;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{
    menu::{CheckMenuItem, MenuBuilder, MenuItem, SubmenuBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager,
};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

const TRAY: &str = "widget-tray";
const TITLE: &str = "下班倒计时";
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase", deny_unknown_fields)]
pub struct WidgetState {
    #[serde(deserialize_with = "read_widget_mode")]
    pub widget_mode: String,
    pub mode: String,
    pub privacy: bool,
    pub always_on_top: bool,
    pub autostart: bool,
    pub content_protected: bool,
    pub shortcut: String,
    pub config: Value,
}
impl Default for WidgetState {
    fn default() -> Self {
        Self {
            widget_mode: "dashboard".into(),
            mode: "standard".into(),
            privacy: false,
            always_on_top: true,
            autostart: false,
            content_protected: false,
            shortcut: "Alt+H".into(),
            config: Value::Null,
        }
    }
}
fn read_widget_mode<'de, D: serde::Deserializer<'de>>(d: D) -> Result<String, D::Error> {
    let v = String::deserialize(d)?;
    match v.as_str() {
        "dashboard" | "pet" => Ok(v),
        _ => Err(serde::de::Error::custom("未知外观模式")),
    }
}
struct AppearanceMenu {
    dashboard: CheckMenuItem<tauri::Wry>,
    pet: CheckMenuItem<tauri::Wry>,
    size: MenuItem<tauri::Wry>,
}
impl AppearanceMenu {
    fn select(&self, mode: &str) -> Result<(), String> {
        self.dashboard
            .set_checked(mode == "dashboard")
            .map_err(err)?;
        self.pet.set_checked(mode == "pet").map_err(err)?;
        self.size.set_enabled(mode == "dashboard").map_err(err)
    }
}
struct Store {
    state: Mutex<WidgetState>,
    path: PathBuf,
}
fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}
fn merged(old: &WidgetState, patch: Value) -> Result<WidgetState, String> {
    let mut value = serde_json::to_value(old).map_err(err)?;
    let fields = patch.as_object().ok_or("patch 必须为对象")?;
    for (k, v) in fields {
        value[k] = v.clone();
    }
    let next: WidgetState = serde_json::from_value(value).map_err(err)?;
    if !matches!(next.mode.as_str(), "standard" | "mini") {
        return Err("未知窗口模式".into());
    }
    if !next.config.is_null() && !next.config.is_object() {
        return Err("config 必须是对象或 null".into());
    }
    Ok(next)
}
fn save(path: &Path, state: &WidgetState) -> Result<(), String> {
    let tmp = path.with_extension("tmp");
    let mut output = fs::File::create(&tmp).map_err(err)?;
    serde_json::to_writer_pretty(&mut output, state).map_err(err)?;
    output.flush().map_err(err)?;
    output.sync_all().map_err(err)?;
    drop(output);
    fs::rename(tmp, path).map_err(err)
}
fn set_autostart(app: &AppHandle, enabled: bool) -> Result<(), String> {
    let launcher = app.autolaunch();
    if enabled {
        launcher.enable()
    } else {
        launcher.disable()
    }
    .map_err(err)
}
fn key(text: &str) -> Result<Option<Shortcut>, String> {
    if text.trim().is_empty() {
        Ok(None)
    } else {
        text.trim().parse().map(Some).map_err(err)
    }
}
fn replace_key(app: &AppHandle, old: &str, new: &str) -> Result<(), String> {
    let (old, new) = (key(old)?, key(new)?);
    if old == new {
        return Ok(());
    }
    if let Some(k) = new {
        app.global_shortcut().register(k).map_err(err)?;
    }
    if let Some(k) = old {
        if let Err(e) = app.global_shortcut().unregister(k) {
            if let Some(k) = new {
                let _ = app.global_shortcut().unregister(k);
            }
            return Err(err(e));
        }
    }
    Ok(())
}
#[tauri::command]
pub fn get_state(app: AppHandle) -> Result<WidgetState, String> {
    let store = app.state::<Store>();
    let current = store.state.lock().map_err(err)?.clone();
    Ok(current)
}
#[tauri::command]
pub fn patch_state(app: AppHandle, patch: Value) -> Result<WidgetState, String> {
    let store = app.state::<Store>();
    let mut old = store.state.lock().map_err(err)?;
    let next = merged(&old, patch)?;
    replace_key(&app, &old.shortcut, &next.shortcut)?;
    let startup_changed = old.autostart != next.autostart;
    let appearance_changed = old.widget_mode != next.widget_mode;
    let window_changed = appearance_changed
        || old.mode != next.mode
        || old.always_on_top != next.always_on_top
        || old.content_protected != next.content_protected
        || old.privacy != next.privacy;
    let result = (|| {
        if startup_changed {
            set_autostart(&app, next.autostart)?;
        }
        if window_changed {
            windows::apply(&app, &next)?;
        }
        if next.privacy {
            set_tooltip(&app, TITLE)?;
        }
        if appearance_changed {
            app.state::<AppearanceMenu>().select(&next.widget_mode)?;
        }
        save(&store.path, &next)
    })();
    if let Err(e) = result {
        let _ = replace_key(&app, &next.shortcut, &old.shortcut);
        if startup_changed {
            let _ = set_autostart(&app, old.autostart);
        }
        if window_changed {
            let _ = windows::apply(&app, &old);
        }
        if appearance_changed {
            let _ = app.state::<AppearanceMenu>().select(&old.widget_mode);
        }
        return Err(e);
    }
    *old = next.clone();
    drop(old);
    app.emit("state-changed", &next).map_err(err)?;
    Ok(next)
}
fn set_tooltip(app: &AppHandle, text: &str) -> Result<(), String> {
    let mut units = 0;
    let short: String = text
        .chars()
        .filter(|&c| c != '\0')
        .take_while(|c| {
            units += c.len_utf16();
            units <= 120
        })
        .collect();
    app.tray_by_id(TRAY)
        .ok_or("托盘尚未创建")?
        .set_tooltip(Some(short.as_str()))
        .map_err(err)
}
#[tauri::command]
pub fn update_tooltip(app: AppHandle, text: String) -> Result<(), String> {
    let current = get_state(app.clone())?;
    set_tooltip(&app, if current.privacy { TITLE } else { &text })
}
fn log_result(result: Result<(), String>) {
    if let Err(e) = result {
        eprintln!("{TITLE}: {e}");
    }
}
fn build_tray(app: &AppHandle) -> Result<(), String> {
    let state = get_state(app.clone())?;
    let is_dashboard = state.widget_mode == "dashboard";
    let dashboard =
        CheckMenuItem::with_id(app, "dashboard", "仪表盘", true, is_dashboard, None::<&str>)
            .map_err(err)?;
    let pet = CheckMenuItem::with_id(app, "pet", "桌宠", true, !is_dashboard, None::<&str>)
        .map_err(err)?;
    let size = MenuItem::with_id(
        app,
        "mode",
        "切换标准 / 迷你模式",
        is_dashboard,
        None::<&str>,
    )
    .map_err(err)?;
    let appearance = SubmenuBuilder::new(app, "外观模式")
        .item(&dashboard)
        .item(&pet)
        .build()
        .map_err(err)?;
    let menu = MenuBuilder::new(app)
        .text("toggle", "显示 / 隐藏挂件")
        .item(&appearance)
        .item(&size)
        .text("privacy", "切换隐私模式")
        .separator()
        .text("settings", "设置")
        .text("quit", "退出")
        .build()
        .map_err(err)?;
    app.manage(AppearanceMenu {
        dashboard,
        pet,
        size,
    });
    let mut tray = TrayIconBuilder::with_id(TRAY)
        .menu(&menu)
        .tooltip(TITLE)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| {
            let result = match event.id.as_ref() {
                "toggle" => windows::toggle_widget(app),
                "settings" => windows::open_settings(app),
                id @ ("dashboard" | "pet") => {
                    // Native check items toggle themselves even when the active item is clicked.
                    let result = patch_state(app.clone(), json!({"widgetMode": id})).map(|_| ());
                    if let Ok(s) = get_state(app.clone()) {
                        log_result(app.state::<AppearanceMenu>().select(&s.widget_mode));
                    }
                    result
                }
                "mode" | "privacy" => get_state(app.clone()).and_then(|s| {
                    let patch = if event.id.as_ref() == "mode" {
                        json!({"mode": if s.mode == "mini" { "standard" } else { "mini" }})
                    } else {
                        json!({"privacy": !s.privacy})
                    };
                    patch_state(app.clone(), patch).map(|_| ())
                }),
                "quit" => {
                    app.exit(0);
                    Ok(())
                }
                _ => Ok(()),
            };
            log_result(result);
        })
        .on_tray_icon_event(|tray, event| {
            if matches!(
                event,
                TrayIconEvent::Click {
                    button: MouseButton::Left,
                    button_state: MouseButtonState::Up,
                    ..
                }
            ) {
                log_result(windows::toggle_widget(tray.app_handle()));
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app).map_err(err)?;
    Ok(())
}
pub fn setup(app: &AppHandle) -> Result<(), String> {
    app.plugin(tauri_plugin_autostart::Builder::new().build())
        .map_err(err)?;
    app.plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(|app, _, event| {
                if event.state() == ShortcutState::Pressed {
                    log_result(windows::toggle_widget(app));
                }
            })
            .build(),
    )
    .map_err(err)?;
    let dir = app.path().app_config_dir().map_err(err)?;
    fs::create_dir_all(&dir).map_err(err)?;
    let path = dir.join("widget-state.json");
    let mut state = match fs::read(&path) {
        Ok(bytes) => serde_json::from_slice(&bytes).map_err(err)?,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => WidgetState::default(),
        Err(e) => return Err(err(e)),
    };
    state.autostart = app.autolaunch().is_enabled().map_err(err)?;
    if let Err(e) = replace_key(app, "", &state.shortcut) {
        eprintln!("快捷键注册失败，可在设置中重新指定：{e}");
        state.shortcut.clear();
    }
    app.manage(Store {
        state: Mutex::new(state.clone()),
        path,
    });
    build_tray(app)?;
    windows::apply(app, &state)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn old_mini_config_defaults_to_dashboard_and_remembers_size() {
        let old: WidgetState =
            serde_json::from_value(json!({"mode":"mini", "privacy":true, "config":{"salary":42}}))
                .unwrap();
        assert_eq!(old.widget_mode, "dashboard");
        let pet = merged(&old, json!({"widgetMode":"pet"})).unwrap();
        let persisted = serde_json::to_value(&pet).unwrap();
        assert_eq!(persisted["widgetMode"], "pet");
        let loaded = serde_json::from_value(persisted).unwrap();
        let dashboard = merged(&loaded, json!({"widgetMode":"dashboard"})).unwrap();
        assert_eq!(dashboard.mode, "mini");
        assert!(dashboard.privacy);
        assert_eq!(dashboard.config, old.config);
    }

    #[test]
    fn appearance_values_and_dashboard_sizes_are_distinct() {
        let old = WidgetState::default();
        assert!(merged(&old, json!({"widgetMode":"mini"})).is_err());
        assert!(merged(&old, json!({"mode":"pet"})).is_err());
        assert!(serde_json::from_value::<WidgetState>(json!({"widgetMode":"bad"})).is_err());
    }
}
