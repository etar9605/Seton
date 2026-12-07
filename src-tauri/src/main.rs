#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, WebviewWindow, WindowEvent,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};

fn show(win: &WebviewWindow) {
    let _ = win.unminimize();
    let _ = win.show();
    let _ = win.set_focus();
}

fn toggle(win: &WebviewWindow) {
    if win.is_visible().unwrap_or(false) {
        let _ = win.hide();
    } else {
        show(win);
    }
}

// ---- commands called from web/app.js ----
#[tauri::command]
fn set_always_on_top(win: WebviewWindow, flag: bool) {
    let _ = win.set_always_on_top(flag);
}

#[tauri::command]
fn hide_window(win: WebviewWindow) {
    let _ = win.hide();
}

/// Window rectangle in logical pixels: [x, y, width, height].
#[tauri::command]
fn get_bounds(win: WebviewWindow) -> Result<[f64; 4], String> {
    let sf = win.scale_factor().map_err(|e| e.to_string())?;
    let p = win.outer_position().map_err(|e| e.to_string())?.to_logical::<f64>(sf);
    let s = win.outer_size().map_err(|e| e.to_string())?.to_logical::<f64>(sf);
    Ok([p.x, p.y, s.width, s.height])
}

#[tauri::command]
fn set_bounds(win: WebviewWindow, x: f64, y: f64, w: f64, h: f64) {
    let _ = win.set_size(LogicalSize::new(w, h));
    let _ = win.set_position(LogicalPosition::new(x, y));
}

#[tauri::command]
fn get_startup(app: AppHandle) -> bool {
    app.autolaunch().is_enabled().unwrap_or(false)
}

#[tauri::command]
fn set_startup(app: AppHandle, enabled: bool) -> bool {
    let m = app.autolaunch();
    let _ = if enabled { m.enable() } else { m.disable() };
    m.is_enabled().unwrap_or(false)
}

fn main() {
    tauri::Builder::default()
        // Launching again just brings the existing note back.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                show(&w);
            }
        }))
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, None))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            set_always_on_top,
            hide_window,
            get_bounds,
            set_bounds,
            get_startup,
            set_startup
        ])
        .setup(|app| {
            let toggle_i = MenuItem::with_id(app, "toggle", "Ẩn / hiện ghi chú", true, None::<&str>)?;
            let help_i = MenuItem::with_id(app, "help", "Phím tắt", true, None::<&str>)?;
            let magic_i = MenuItem::with_id(app, "magic", "Hello, Etar nè", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Thoát", true, None::<&str>)?;
            let sep = PredefinedMenuItem::separator(app)?;
            let menu = Menu::with_items(app, &[&toggle_i, &help_i, &magic_i, &sep, &quit_i])?;

            let mut tray = TrayIconBuilder::new()
                .tooltip("Seton")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    let Some(win) = app.get_webview_window("main") else { return };
                    match event.id().as_ref() {
                        "toggle" => toggle(&win),
                        id @ ("help" | "magic") => {
                            show(&win);
                            let _ = app.emit("tray-action", id);
                        }
                        "quit" => app.exit(0),
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        if let Some(win) = tray.app_handle().get_webview_window("main") {
                            toggle(&win);
                        }
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;
            Ok(())
        })
        // Closing (Alt+F4) hides the note to the tray; "Thoát" in the tray menu quits.
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Seton");
}
