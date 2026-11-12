/**
 * The dev/test hooks (window.__TTT__, window.__TTT_TERM__; skill `visual-qa`) exist only on the
 * dev server and in `vite build --mode e2e`. The classroom build never exposes them (app/AGENTS.md):
 * there MODE is the literal "production", so the minifier removes the hooks entirely.
 */
export const TEST_API: boolean = import.meta.env.DEV || import.meta.env.MODE === "e2e";
