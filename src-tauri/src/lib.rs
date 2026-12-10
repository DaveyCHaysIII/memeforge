//! Native side of MemeForge. Kept deliberately small: file dialogs, clipboard
//! and filesystem access land here in M6. All image work happens in the webview.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running MemeForge");
}
