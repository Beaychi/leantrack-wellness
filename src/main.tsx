import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { listenForInstall } from "./lib/install";

listenForInstall();

// After an update, a page left open may ask for a file that no longer exists.
// Loading the new version once fixes it; the time check stops a reload loop when offline.
window.addEventListener("vite:preloadError", (event) => {
  const KEY = "leantrack_reloaded_at";
  if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 30_000) return;
  sessionStorage.setItem(KEY, String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById("root")!).render(<App />);
