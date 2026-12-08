use crate::shell::WidgetState;
use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, sync::mpsc, thread, time::Duration};
use tauri::{
    AppHandle, LogicalSize, Manager, Monitor, PhysicalPosition, PhysicalSize, WebviewUrl,
    WebviewWindow, WebviewWindowBuilder, WindowEvent,
};

static PROTECT_SETTINGS: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

type Outcome = Result<(), String>;
fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}
fn widget(app: &AppHandle) -> Result<WebviewWindow, String> {
    app.get_webview_window("main")
        .ok_or_else(|| "主窗口不存在".into())
}

#[derive(Serialize, Deserialize, Debug, PartialEq)]
struct Placement {
    x: i32,
    y: i32,
    monitor: Option<String>,
    origin_x: i32,
    origin_y: i32,
    scale: f64,
}

fn clamp_axis(value: i64, origin: i32, available: u32, extent: u32) -> i32 {
    value
        .clamp(
            origin as i64,
            origin as i64 + available.saturating_sub(extent) as i64,
        )
        .clamp(i32::MIN as i64, i32::MAX as i64) as i32
}
fn clamp_position(
    p: PhysicalPosition<i32>,
    size: PhysicalSize<u32>,
    m: &Monitor,
) -> PhysicalPosition<i32> {
    let r = m.work_area();
    PhysicalPosition::new(
        clamp_axis(p.x as i64, r.position.x, r.size.width, size.width),
        clamp_axis(p.y as i64, r.position.y, r.size.height, size.height),
    )
}
fn scale_axis(saved: i32, old_origin: i32, new_origin: i32, ratio: f64) -> i32 {
    (new_origin as f64 + (saved as f64 - old_origin as f64) * ratio).round() as i32
}
fn fit(w: &WebviewWindow) -> Outcome {
    let Some(m) = w
        .current_monitor()
        .map_err(err)?
        .or(w.primary_monitor().map_err(err)?)
    else {
        return Ok(());
    };
    let pos = w.outer_position().map_err(err)?;
    let next = clamp_position(pos, w.outer_size().map_err(err)?, &m);
    if pos != next {
        w.set_position(next).map_err(err)?;
    }
    Ok(())
}
fn first_position(
    origin: PhysicalPosition<i32>,
    area: PhysicalSize<u32>,
    scale: f64,
    size: PhysicalSize<u32>,
) -> PhysicalPosition<i32> {
    let envelope = LogicalSize::new(288.0, 192.0).to_physical::<u32>(scale);
    let margin = (24.0 * scale).round() as i64;
    let x = i64::from(origin.x) + i64::from(area.width) - margin - i64::from(envelope.width);
    let frame = PhysicalPosition::new(
        clamp_axis(x, origin.x, area.width, envelope.width),
        clamp_axis(
            i64::from(origin.y) + margin,
            origin.y,
            area.height,
            envelope.height,
        ),
    );
    anchored_position(frame, envelope, size, origin, area)
}
fn restore(w: &WebviewWindow, saved: Option<&Placement>) -> Outcome {
    let monitors = w.available_monitors().map_err(err)?;
    let primary = w.primary_monitor().map_err(err)?;
    let matched = saved.and_then(|p| {
        monitors
            .iter()
            .find(|m| m.name().is_some() && m.name() == p.monitor.as_ref())
    });
    let Some(m) = matched.or(primary.as_ref()).or(monitors.first()) else {
        return Ok(());
    };
    let r = m.work_area();
    let pos = match (matched, saved) {
        (Some(_), Some(p)) if p.scale.is_finite() && p.scale > 0.0 => {
            let ratio = m.scale_factor() / p.scale;
            PhysicalPosition::new(
                scale_axis(p.x, p.origin_x, r.position.x, ratio),
                scale_axis(p.y, p.origin_y, r.position.y, ratio),
            )
        }
        _ => first_position(
            r.position,
            r.size,
            m.scale_factor(),
            w.outer_size().map_err(err)?,
        ),
    };
    // Move to the destination DPI first; the OS can resize a window on monitor entry.
    w.set_position(clamp_position(pos, w.outer_size().map_err(err)?, m))
        .map_err(err)?;
    fit(w)
}
fn persist(w: &WebviewWindow, path: &PathBuf) -> Outcome {
    if w.is_minimized().map_err(err)? {
        return Ok(());
    }
    fit(w)?;
    let Some(m) = w.current_monitor().map_err(err)? else {
        return Ok(());
    };
    let pos = w.outer_position().map_err(err)?;
    let r = m.work_area();
    let value = Placement {
        x: pos.x,
        y: pos.y,
        monitor: m.name().cloned(),
        origin_x: r.position.x,
        origin_y: r.position.y,
        scale: m.scale_factor(),
    };
    let bytes = serde_json::to_vec(&value).map_err(err)?;
    if fs::read(path).ok().as_deref() == Some(bytes.as_slice()) {
        return Ok(());
    }
    let tmp = path.with_extension("tmp");
    fs::write(&tmp, bytes).map_err(err)?;
    fs::rename(tmp, path).map_err(err)
}

pub fn init(app: &AppHandle) -> Outcome {
    let w = widget(app)?;
    let dir = app.path().app_config_dir().map_err(err)?;
    fs::create_dir_all(&dir).map_err(err)?;
    let file = dir.join("widget-position.json");
    let saved = fs::read(&file)
        .ok()
        .and_then(|b| serde_json::from_slice(&b).ok());
    restore(&w, saved.as_ref())?;
    let (tx, rx) = mpsc::sync_channel(1);
    let handle = app.clone();
    thread::Builder::new()
        .name("widget-position".into())
        .spawn(move || {
            while rx.recv().is_ok() {
                loop {
                    match rx.recv_timeout(Duration::from_millis(300)) {
                        Ok(()) => continue,
                        Err(mpsc::RecvTimeoutError::Disconnected) => return,
                        Err(mpsc::RecvTimeoutError::Timeout) => break,
                    }
                }
                if let Ok(win) = widget(&handle) {
                    if let Err(reason) = persist(&win, &file) {
                        eprintln!("保存窗口位置失败: {reason}");
                    }
                }
            }
        })
        .map_err(err)?;
    w.on_window_event(move |event| {
        if matches!(
            event,
            WindowEvent::Moved(_)
                | WindowEvent::Resized(_)
                | WindowEvent::ScaleFactorChanged { .. }
        ) {
            let _ = tx.try_send(());
        }
    });
    w.show().map_err(err)
}

fn logical_extent(widget_mode: &str, mode: &str) -> LogicalSize<f64> {
    match (widget_mode, mode) {
        ("pet", _) => LogicalSize::new(164.0, 192.0),
        (_, "mini") => LogicalSize::new(288.0, 58.0),
        _ => LogicalSize::new(244.0, 98.0),
    }
}

fn anchored_position(
    pos: PhysicalPosition<i32>,
    old: PhysicalSize<u32>,
    new: PhysicalSize<u32>,
    origin: PhysicalPosition<i32>,
    work_size: PhysicalSize<u32>,
) -> PhysicalPosition<i32> {
    // Round each half-width separately so odd-width round trips preserve the same pixel.
    let x = i64::from(pos.x) + i64::from(old.width / 2) - i64::from(new.width / 2);
    let y = i64::from(pos.y) + i64::from(old.height) - i64::from(new.height);
    PhysicalPosition::new(
        clamp_axis(x, origin.x, work_size.width, new.width),
        clamp_axis(y, origin.y, work_size.height, new.height),
    )
}

fn resize_widget(w: &WebviewWindow, logical: LogicalSize<f64>) -> Outcome {
    let current = w.inner_size().map_err(err)?;
    if current == logical.to_physical::<u32>(w.scale_factor().map_err(err)?) {
        return Ok(());
    }
    let pos = w.outer_position().map_err(err)?;
    let old = w.outer_size().map_err(err)?;
    // The last occupied row (not the exclusive lower edge) identifies the anchor's display.
    let cx = f64::from(pos.x) + f64::from(old.width / 2);
    let cy = f64::from(pos.y) + f64::from(old.height.saturating_sub(1));
    let monitor = w
        .monitor_from_point(cx, cy)
        .map_err(err)?
        .or(w.current_monitor().map_err(err)?);
    let Some(m) = monitor else {
        return w.set_size(logical).map_err(err);
    };
    let new = logical.to_physical::<u32>(m.scale_factor()); // main is frameless
    let area = m.work_area();
    let next = anchored_position(pos, old, new, area.position, area.size);
    if next != pos {
        w.set_position(next).map_err(err)?;
    }
    w.set_size(new).map_err(err)?;
    Ok(())
}

pub fn apply(app: &AppHandle, state: &WidgetState) -> Outcome {
    let w = widget(app)?;
    resize_widget(&w, logical_extent(&state.widget_mode, &state.mode))?;
    w.set_always_on_top(state.always_on_top).map_err(err)?;
    w.set_content_protected(state.content_protected)
        .map_err(err)?;
    PROTECT_SETTINGS.store(
        state.content_protected,
        std::sync::atomic::Ordering::Relaxed,
    );
    if let Some(settings) = app.get_webview_window("settings") {
        settings
            .set_content_protected(state.content_protected)
            .map_err(err)?;
    }
    Ok(())
}

pub fn open_settings(app: &AppHandle) -> Outcome {
    let w = if let Some(w) = app.get_webview_window("settings") {
        w
    } else {
        WebviewWindowBuilder::new(
            app,
            "settings",
            WebviewUrl::App("index.html#settings".into()),
        )
        .content_protected(PROTECT_SETTINGS.load(std::sync::atomic::Ordering::Relaxed))
        .title("下班倒计时 · 设置")
        .inner_size(600.0, 650.0)
        .resizable(true)
        .center()
        .build()
        .map_err(err)?
    };
    w.unminimize().map_err(err)?;
    w.show().map_err(err)?;
    w.set_focus().map_err(err)
}
pub fn toggle_widget(app: &AppHandle) -> Outcome {
    let w = widget(app)?;
    if w.is_visible().map_err(err)? && !w.is_minimized().map_err(err)? {
        w.hide().map_err(err)
    } else {
        w.unminimize().map_err(err)?;
        fit(&w)?;
        w.show().map_err(err)
    }
}
#[tauri::command]
pub fn hide_widget(app: AppHandle) -> Result<(), String> {
    widget(&app)?.hide().map_err(err)
}
#[tauri::command]
pub fn start_drag(app: AppHandle) -> Result<(), String> {
    widget(&app)?.start_dragging().map_err(err)
}
#[tauri::command]
pub fn close_settings(app: AppHandle) -> Result<(), String> {
    if let Some(w) = app.get_webview_window("settings") {
        w.close().map_err(err)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn first_launch_modes_share_an_anchor_and_keep_top_right_margin() {
        let origin = PhysicalPosition::new(-1920, 40);
        let area = PhysicalSize::new(1920, 1040);
        for scale in [1.0, 1.25, 1.5] {
            let standard = logical_extent("widget", "standard").to_physical::<u32>(scale);
            let mini = logical_extent("widget", "mini").to_physical::<u32>(scale);
            let pet = logical_extent("pet", "standard").to_physical::<u32>(scale);
            let margin = (24.0 * scale).round() as i32;
            assert_eq!(
                first_position(origin, area, scale, mini).x + mini.width as i32,
                -margin
            );
            assert_eq!(
                first_position(origin, area, scale, pet).y,
                origin.y + margin
            );
            for from in [standard, mini, pet] {
                for to in [standard, mini, pet] {
                    assert_eq!(
                        anchored_position(
                            first_position(origin, area, scale, from),
                            from,
                            to,
                            origin,
                            area
                        ),
                        first_position(origin, area, scale, to)
                    );
                }
            }
        }
    }
    #[test]
    fn pet_takes_priority_and_uses_anchor_display_dpi() {
        assert_eq!(
            logical_extent("pet", "mini").to_physical::<u32>(1.5),
            PhysicalSize::new(246, 288)
        );
        assert_eq!(
            logical_extent("widget", "mini").to_physical::<u32>(1.0),
            PhysicalSize::new(288, 58)
        );
    }
    #[test]
    fn mixed_dpi_round_trip_preserves_the_original_bottom_pixel_center() {
        let pos = PhysicalPosition::new(-700, 330);
        let work = PhysicalPosition::new(-1600, 20);
        let size = PhysicalSize::new(1600, 900);
        let before = PhysicalSize::new(305, 123);
        let pet = PhysicalSize::new(246, 288);
        let next = anchored_position(pos, before, pet, work, size);
        assert_eq!(next, PhysicalPosition::new(-671, 165));
        assert_eq!(anchored_position(next, pet, before, work, size), pos);
        assert_eq!(anchored_position(next, pet, pet, work, size), next);
    }
    #[test]
    fn expanding_near_top_of_left_hand_display_stays_in_work_area() {
        let next = anchored_position(
            PhysicalPosition::new(-1920, 40),
            PhysicalSize::new(288, 58),
            PhysicalSize::new(246, 288),
            PhysicalPosition::new(-1920, 40),
            PhysicalSize::new(1920, 1000),
        );
        assert_eq!(next, PhysicalPosition::new(-1899, 40));
    }
    #[test]
    fn bounds_handle_left_monitor_taskbar_and_oversize() {
        assert_eq!(clamp_axis(-5000, -1920, 1920, 360), -1920);
        assert_eq!(clamp_axis(20, -1920, 1920, 360), -360);
        assert_eq!(clamp_axis(900, 40, 540, 700), 40);
    }
    #[test]
    fn scale_relative_to_monitor_origin() {
        assert_eq!(scale_axis(-1600, -1920, 100, 1.5), 580);
    }
}
