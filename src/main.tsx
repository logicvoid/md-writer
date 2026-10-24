import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/ubuntu-mono/400.css";
import "@fontsource/ubuntu-mono/700.css";
import "./theme/tokens.css";
import { applyTheme } from "./theme/theme";
import App from "./App";

// Paint with the system theme right away; App replaces it once saved settings load.
applyTheme(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
