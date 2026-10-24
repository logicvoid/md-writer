use crate::textfile::{atomic_write, decode, encode, Decoded, FileError, LineEnding};
use std::path::Path;
use tauri::{AppHandle, Manager};

#[tauri::command]
pub async fn read_text_file(path: String) -> Result<Decoded, FileError> {
    let bytes = std::fs::read(&path)?;
    decode(&bytes)
}

#[tauri::command]
pub async fn write_text_file(
    path: String,
    content: String,
    has_bom: bool,
    line_ending: LineEnding,
) -> Result<(), FileError> {
    atomic_write(Path::new(&path), &encode(&content, has_bom, line_ending))
}

/// Opens `dir` (recursively) to the asset protocol so the preview can show local images.
#[tauri::command]
pub async fn allow_asset_dir(app: AppHandle, dir: String) -> Result<(), FileError> {
    app.asset_protocol_scope()
        .allow_directory(&dir, true)
        .map_err(|e| FileError::Other(e.to_string()))
}
