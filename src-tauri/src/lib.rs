//! Native side of MemeForge. Kept deliberately small: file dialogs, clipboard
//! and filesystem access land here in M6. All image work happens in the webview.

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use tauri::{DragDropEvent, Emitter, Manager, WindowEvent};

/// Event sent to the webview when files are dropped on the window from the desktop.
/// Only used where native drag-and-drop is on (Linux, see tauri.linux.conf.json): there
/// WebKitGTK gives the page no file data for a desktop drop, so the page reads the
/// files through `read_dropped_file` instead.
const FILES_DROPPED: &str = "memeforge://files-dropped";

/// The paths the user has dropped this session. `read_dropped_file` reads only these, so
/// the page can't use it to read arbitrary files.
#[derive(Default)]
struct DroppedFiles(Mutex<HashSet<PathBuf>>);

#[derive(Clone, serde::Serialize)]
struct FilesDropped {
    paths: Vec<PathBuf>,
    /// Drop point in physical pixels, relative to the webview.
    x: f64,
    y: f64,
}

/// Returns the bytes of a file, if it is one the user dropped.
fn read_if_dropped(dropped: &HashSet<PathBuf>, path: &Path) -> Result<Vec<u8>, String> {
    if !dropped.contains(path) {
        return Err(format!("{} was not dropped on the window", path.display()));
    }
    std::fs::read(path).map_err(|e| format!("{}: {e}", path.display()))
}

#[tauri::command]
fn read_dropped_file(path: PathBuf, state: tauri::State<'_, DroppedFiles>) -> Result<tauri::ipc::Response, String> {
    let dropped = state.0.lock().map_err(|e| e.to_string())?.clone();
    read_if_dropped(&dropped, &path).map(tauri::ipc::Response::new)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(DroppedFiles::default())
        .invoke_handler(tauri::generate_handler![read_dropped_file])
        .on_window_event(|window, event| {
            if let WindowEvent::DragDrop(DragDropEvent::Drop { paths, position }) = event {
                if let Ok(mut dropped) = window.state::<DroppedFiles>().0.lock() {
                    dropped.extend(paths.iter().cloned());
                }
                // Record the paths first, then tell the page, so its reads are allowed.
                let payload = FilesDropped { paths: paths.clone(), x: position.x, y: position.y };
                if let Err(err) = window.emit(FILES_DROPPED, payload) {
                    eprintln!("Couldn't send dropped files to the page: {err}");
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running MemeForge");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_only_dropped_files() {
        let dir = std::env::temp_dir().join(format!("memeforge-drop-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let dropped_path = dir.join("dropped.png");
        let other_path = dir.join("other.png");
        std::fs::write(&dropped_path, b"png bytes").unwrap();
        std::fs::write(&other_path, b"secret").unwrap();
        let dropped: HashSet<PathBuf> = [dropped_path.clone()].into();

        assert_eq!(read_if_dropped(&dropped, &dropped_path).unwrap(), b"png bytes");
        assert!(read_if_dropped(&dropped, &other_path).unwrap_err().contains("was not dropped"));
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn reports_a_missing_dropped_file() {
        let path = std::env::temp_dir().join("memeforge-drop-test-missing.png");
        let dropped: HashSet<PathBuf> = [path.clone()].into();
        assert!(read_if_dropped(&dropped, &path).is_err());
    }
}
