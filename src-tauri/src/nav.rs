//! Keeps the main webview on the app itself: a link, form or reload that would
//! navigate elsewhere is refused instead of replacing the editor (and unsaved tabs).

use tauri::plugin::{Builder, TauriPlugin};
use tauri::{Runtime, Url};

pub fn is_allowed_navigation(url: &Url) -> bool {
    match (url.scheme(), url.host_str(), url.port_or_known_default()) {
        ("tauri", Some("localhost"), _) => true,
        ("http" | "https", Some("tauri.localhost"), _) => true,
        // The Vite dev server, only in debug builds.
        ("http", Some("localhost"), Some(1420)) => cfg!(debug_assertions),
        _ => false,
    }
}

pub fn plugin<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("nav-guard")
        .on_navigation(|_, url| is_allowed_navigation(url))
        .build()
}

#[cfg(test)]
mod tests {
    use super::*;
    use tauri::Url;

    fn ok(s: &str) -> bool {
        is_allowed_navigation(&Url::parse(s).unwrap())
    }

    #[test]
    fn app_origins_are_allowed() {
        assert!(ok("http://tauri.localhost/"));
        assert!(ok("https://tauri.localhost/index.html"));
        assert!(ok("tauri://localhost/"));
        assert!(ok("http://localhost:1420/"));
    }

    #[test]
    fn everything_else_is_blocked() {
        assert!(!ok("https://example.com/"));
        assert!(!ok("http://localhost:8080/"));
        assert!(!ok("file:///C:/Windows/"));
        assert!(!ok("http://tauri.localhost.evil.com/"));
    }
}
