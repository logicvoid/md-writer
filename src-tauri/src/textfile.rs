//! UTF-8 text file handling: BOM and line-ending detection, and crash-safe writes.

use serde::{Deserialize, Serialize};
use std::io::Write;
use std::path::Path;

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Debug)]
#[serde(rename_all = "lowercase")]
pub enum LineEnding {
    Crlf,
    Lf,
}

/// A decoded file. `content` always uses LF; the original style is kept in `line_ending`.
#[derive(Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Decoded {
    pub content: String,
    pub has_bom: bool,
    pub line_ending: LineEnding,
}

#[derive(Serialize, Debug)]
#[serde(tag = "kind", content = "message")]
pub enum FileError {
    NotUtf8,
    NotFound,
    PermissionDenied,
    Other(String),
}

impl From<std::io::Error> for FileError {
    fn from(e: std::io::Error) -> Self {
        match e.kind() {
            std::io::ErrorKind::NotFound => FileError::NotFound,
            std::io::ErrorKind::PermissionDenied => FileError::PermissionDenied,
            _ => FileError::Other(e.to_string()),
        }
    }
}

const BOM: &[u8] = &[0xEF, 0xBB, 0xBF];

pub fn decode(bytes: &[u8]) -> Result<Decoded, FileError> {
    let (has_bom, body) = match bytes.strip_prefix(BOM) {
        Some(rest) => (true, rest),
        None => (false, bytes),
    };
    let text = std::str::from_utf8(body).map_err(|_| FileError::NotUtf8)?;
    let crlf = text.matches("\r\n").count();
    let lf = text.matches('\n').count() - crlf;
    // Majority wins; ties and files without newlines default to Windows style.
    let line_ending = if lf > crlf { LineEnding::Lf } else { LineEnding::Crlf };
    Ok(Decoded { content: text.replace("\r\n", "\n"), has_bom, line_ending })
}

pub fn encode(content: &str, has_bom: bool, le: LineEnding) -> Vec<u8> {
    let lf = content.replace("\r\n", "\n");
    let body = match le {
        LineEnding::Lf => lf,
        LineEnding::Crlf => lf.replace('\n', "\r\n"),
    };
    let mut out = Vec::with_capacity(body.len() + 3);
    if has_bom {
        out.extend_from_slice(BOM);
    }
    out.extend_from_slice(body.as_bytes());
    out
}

/// Writes to a temp file next to `path`, flushes it, then renames it over `path`,
/// so a crash mid-write never leaves a half-written document.
pub fn atomic_write(path: &Path, bytes: &[u8]) -> Result<(), FileError> {
    let dir = path.parent().ok_or(FileError::NotFound)?;
    let name = path.file_name().ok_or(FileError::NotFound)?.to_string_lossy();
    let nonce = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let tmp = dir.join(format!(".{name}.{}-{nonce}.tmp", std::process::id()));

    let result = (|| -> Result<(), FileError> {
        let mut f = std::fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()?;
        drop(f);
        std::fs::rename(&tmp, path)?;
        Ok(())
    })();
    if result.is_err() {
        let _ = std::fs::remove_file(&tmp);
    }
    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bom_detected_and_stripped() {
        let d = decode(b"\xEF\xBB\xBF# a\r\n").unwrap();
        assert!(d.has_bom);
        assert_eq!(d.content, "# a\n");
        assert_eq!(d.line_ending, LineEnding::Crlf);
    }

    #[test]
    fn lf_file() {
        let d = decode(b"a\nb").unwrap();
        assert!(!d.has_bom);
        assert_eq!(d.content, "a\nb");
        assert_eq!(d.line_ending, LineEnding::Lf);
    }

    #[test]
    fn mixed_picks_majority_and_ties_go_crlf() {
        assert_eq!(decode(b"a\r\nb\nc\n").unwrap().line_ending, LineEnding::Lf);
        assert_eq!(decode(b"a\r\nb\n").unwrap().line_ending, LineEnding::Crlf);
    }

    #[test]
    fn no_newline_defaults_crlf() {
        assert_eq!(decode(b"abc").unwrap().line_ending, LineEnding::Crlf);
    }

    #[test]
    fn big5_is_rejected() {
        assert!(matches!(decode(&[0xA4, 0xA4, 0xA4, 0xE5]), Err(FileError::NotUtf8)));
    }

    #[test]
    fn encode_roundtrip() {
        assert_eq!(encode("a\nb\n", true, LineEnding::Crlf), b"\xEF\xBB\xBFa\r\nb\r\n");
        assert_eq!(encode("a\nb", false, LineEnding::Lf), b"a\nb");
    }

    #[test]
    fn atomic_write_replaces_and_leaves_no_tmp() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("週報 v2.md");
        std::fs::write(&p, "old").unwrap();
        atomic_write(&p, b"new").unwrap();
        assert_eq!(std::fs::read(&p).unwrap(), b"new");
        assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 1);
    }

    #[test]
    fn atomic_write_creates_new_file() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("新檔.md");
        atomic_write(&p, b"x").unwrap();
        assert_eq!(std::fs::read(&p).unwrap(), b"x");
    }

    #[test]
    fn atomic_write_into_missing_dir_fails_cleanly() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("gone").join("a.md");
        assert!(matches!(atomic_write(&p, b"x"), Err(FileError::NotFound)));
    }

    #[test]
    fn readonly_target_keeps_original() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("a.md");
        std::fs::write(&p, "old").unwrap();
        let mut perm = std::fs::metadata(&p).unwrap().permissions();
        perm.set_readonly(true);
        std::fs::set_permissions(&p, perm.clone()).unwrap();
        let result = atomic_write(&p, b"new");
        assert!(matches!(result, Err(FileError::PermissionDenied)), "{result:?}");
        assert_eq!(std::fs::read(&p).unwrap(), b"old");
        assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 1);
        #[allow(clippy::permissions_set_readonly_false)]
        perm.set_readonly(false);
        std::fs::set_permissions(&p, perm).unwrap();
    }
}
