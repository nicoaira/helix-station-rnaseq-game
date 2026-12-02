/**
 * Dev-only sheet of Microscope stills (not in the build): /stills.html?scene=polya, or every scene without `scene`.
 * Shows the picture at the end of every step, and frames the ones the class slides keep (`handout` in microscope*.yaml,
 * ADR-0030), to choose them.
 */
import { createRoot } from "react-dom/client";
import { sceneStills, t, type SceneId } from "@ttt/shared";
import { SCENES } from "../content";
import { SceneStill } from "../ui/handout/SceneStill";
import "../styles.css";

const params = new URLSearchParams(location.search);
const only = params.get("scene");
const ids = (only ? [only] : [...SCENES.keys()]) as SceneId[];

function Sheet({ id }: { id: SceneId }) {
  const meta = SCENES.get(id)!;
  const kept = new Set(sceneStills(meta).map((s) => s.at));
  return (
    <section style={{ marginBottom: 28 }} data-testid={`sheet-${id}`}>
      <h2 style={{ color: "#fff", margin: "0 0 8px" }}>
        {id}: {t(meta.title)} — handout {meta.handout ? `[${meta.handout.join(", ")}]` : `default [${[...kept].join(", ")}]`}
      </h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {meta.steps.map((st, k) => (
          <figure key={k} style={{ margin: 0, background: "var(--paper)", padding: 6, outline: kept.has(k + 1) ? "4px solid var(--accent-2)" : "none" }}>
            <div style={{ background: "radial-gradient(circle at 50% 45%, #1b2648 0%, #120f1c 78%)" }}>
              <SceneStill scene={id} at={k + 1} />
            </div>
            <figcaption style={{ fontSize: 13, lineHeight: 1.3 }}>
              <strong>
                {k + 1}. {t(st.title)}
              </strong>{" "}
              {t(st.caption)}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ padding: 16, background: "var(--bg)" }}>
    {ids.map((id) => (
      <Sheet key={id} id={id} />
    ))}
  </div>,
);
