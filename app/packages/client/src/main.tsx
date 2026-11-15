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
import { applyFont, loadFont } from "./ui/prefs";

applyFont(loadFont());
if (TEST_API) installTestApi();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
