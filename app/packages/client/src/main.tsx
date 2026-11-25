import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/pixelify-sans/latin-400.css";
import "@fontsource/pixelify-sans/latin-500.css";
import "@fontsource/pixelify-sans/latin-700.css";
import "@fontsource/pixelify-sans/latin-ext-400.css";
import "@xterm/xterm/css/xterm.css";
import "./styles.css";
import { App } from "./App";
import { installTestApi } from "./testapi";
import { TEST_API } from "./testflag";
import { MANUALS, uiText } from "./content";
import { ManualPage } from "./ui/Manual";
import { applyFont, loadFont } from "./ui/prefs";

applyFont(loadFont());
const manualId = new URLSearchParams(window.location.search).get("manual");
if (manualId === null) {
  if (TEST_API) installTestApi();
} else {
  const manual = MANUALS.get(manualId);
  document.title = manual ? uiText("manual_title", { name: manual.name }) : uiText("manual_not_found");
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {manualId === null ? <App /> : <ManualPage id={manualId} />}
  </StrictMode>,
);
