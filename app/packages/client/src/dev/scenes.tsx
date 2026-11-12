/** Dev-only Microscope scene viewer (not in the build): /scenes.html?scene=ligation[&rm=0] */
import { createRoot } from "react-dom/client";
import type { SceneId } from "@ttt/shared";
import { MicroscopeStep } from "../ui/steps/Microscope";
import { useStore } from "../store";
import "../styles.css";

const params = new URLSearchParams(location.search);
const scene = (params.get("scene") ?? "expression") as SceneId;
useStore.getState().setUi({ reducedMotion: params.get("rm") !== "0" });
createRoot(document.getElementById("root")!).render(
  <div style={{ padding: 16 }}>
    <div className="panel wide" style={{ padding: 16, margin: "0 auto" }}>
      <MicroscopeStep scene={scene} />
    </div>
  </div>,
);
