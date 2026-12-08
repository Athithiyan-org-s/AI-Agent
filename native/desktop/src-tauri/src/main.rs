#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use tauri::webview::NewWindowResponse;
use url::Url;
mod preferences;
#[cfg(feature = "signed-updates")]
mod updates;

fn configured_origin() -> Result<Url, String> {
    let value = std::env::var("THINKFRAME_DESKTOP_WEB_ORIGIN")
        .map_err(|_| "Workspace origin not configured")?;
    let url = Url::parse(&value).map_err(|_| "Invalid workspace origin")?;
    let local = url.scheme() == "http" && url.host_str() == Some("127.0.0.1") &&
        url.port().is_some() && std::env::var("THINKFRAME_DESKTOP_LOCAL_PREVIEW").as_deref() == Ok("true");
    if (!local && url.scheme() != "https") || url.host_str().is_none() ||
        !url.username().is_empty() || url.password().is_some() ||
        url.path() != "/" || url.query().is_some() || url.fragment().is_some() {
        return Err("Only an approved HTTPS or explicit loopback origin is allowed".into());
    }
    Ok(url)
}

fn local_launcher(window: &WebviewWindow) -> Result<(), String> {
    if window.label() != "launcher" {
        return Err("Native bridge is restricted to the launcher".into());
    }
    Ok(())
}

#[tauri::command]
fn workspace_origin(window: WebviewWindow) -> Result<String, String> {
    local_launcher(&window)?;
    Ok(configured_origin()?.origin().ascii_serialization())
}

#[tauri::command]
async fn open_workspace(window: WebviewWindow, app: AppHandle) -> Result<(), String> {
    local_launcher(&window)?;
    #[cfg(feature = "signed-updates")]
    let update_state = app.state::<updates::UpdateState>();
    #[cfg(feature = "signed-updates")]
    let _update_guard = updates::admission(&update_state)?;
    let url = configured_origin()?;
    if let Some(existing) = app.get_webview_window("workspace") {
        existing.set_focus().map_err(|_| "Workspace unavailable")?;
        return Ok(());
    }
    let allowed = url.origin();
    WebviewWindowBuilder::new(&app, "workspace", WebviewUrl::External(url))
        .title("ThinkFrame Workspace")
        .inner_size(1200.0, 820.0)
        .on_navigation(move |destination| destination.origin() == allowed)
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .build().map_err(|_| "Workspace unavailable")?;
    Ok(())
}

#[cfg(not(feature = "signed-updates"))]
#[tauri::command]
fn updates_configured(window: WebviewWindow) -> Result<bool,String> {
    local_launcher(&window)?;
    Ok(false)
}

fn main() {
    let builder = tauri::Builder::default().manage(preferences::PreferencesLock::default());
    #[cfg(feature = "signed-updates")]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(updates::UpdateState::default())
        .invoke_handler(tauri::generate_handler![
            workspace_origin, open_workspace,
            preferences::read_preferences,preferences::save_preferences,preferences::clear_preferences,
            updates::updates_configured,updates::check_release,updates::install_release
        ]);
    #[cfg(not(feature = "signed-updates"))]
    let builder = builder.invoke_handler(tauri::generate_handler![
        workspace_origin,open_workspace,preferences::read_preferences,
        preferences::save_preferences,preferences::clear_preferences,updates_configured
    ]);
    builder.run(tauri::generate_context!()).expect("ThinkFrame desktop runtime unavailable");
}
