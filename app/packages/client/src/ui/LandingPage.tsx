import { useAccount } from "../account";
import { uiText } from "../content";
import crew from "../assets/landing/crew.webp";
import deck from "../assets/landing/deck.webp";
import docking from "../assets/landing/docking.webp";
import drive from "../assets/landing/drive.webp";
import lab from "../assets/landing/lab.webp";
import microscope from "../assets/landing/microscope.webp";
import pipeline from "../assets/landing/pipeline.webp";
import qc from "../assets/landing/qc.webp";
import results from "../assets/landing/results.webp";
import terminal from "../assets/landing/terminal.webp";
import "./landing.css";

/** In the order of the trail. The pictures are made by `pnpm -C app screenshots` (e2e/screenshots.spec.ts). */
const previews = [
  { id: "crew", image: crew },
  { id: "lab", image: lab },
  { id: "microscope", image: microscope },
  { id: "drive", image: drive },
  { id: "qc", image: qc },
  { id: "terminal", image: terminal },
  { id: "pipeline", image: pipeline },
  { id: "deck", image: deck },
  { id: "results", image: results },
] as const;

export function LandingPage() {
  const status = useAccount((s) => s.status);
  const failed = new URLSearchParams(location.search).get("sign-in") === "failed";
  return (
    <main className="landing" data-testid="landing">
      <div className="landing-wrap">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-intro">
            <p className="landing-kicker">{uiText("landing_kicker")}</p>
            <h1 id="landing-title" aria-label={uiText("game_title")}>
              {uiText("landing_station")}
              <span>{uiText("landing_trail")}</span>
            </h1>
            <p className="landing-lede">{uiText("landing_lede")}</p>
            {status === "signed-out" && (
              <a className="landing-sign-in" href="/api/account/login" data-testid="sign-in">
                {uiText("account_sign_in")}
              </a>
            )}
            <p className="landing-account-note" role="status">
              {uiText(status === "loading" ? "account_loading" : status === "unavailable" ? "account_unavailable" : failed ? "account_sign_in_failed" : "landing_account_note")}
            </p>
          </div>
          <figure className="landing-docking">
            <img src={docking} alt={uiText("landing_docking_alt")} width={1280} height={800} fetchPriority="high" />
            <figcaption>{uiText("landing_docking_caption")}</figcaption>
          </figure>
        </section>

        <section className="landing-gallery" aria-labelledby="inside-title">
          <div className="landing-gallery-head">
            <h2 id="inside-title">{uiText("landing_inside")}</h2>
            <p>{uiText("landing_inside_intro")}</p>
          </div>
          <div className="landing-previews">
            {previews.map(({ id, image }) => (
              <article className="landing-preview" key={id}>
                <img src={image} alt={uiText(`landing_${id}_alt`)} width={840} height={420} loading="lazy" decoding="async" />
                <h3>{uiText(`landing_${id}_title`)}</h3>
                <p>{uiText(`landing_${id}_body`)}</p>
              </article>
            ))}
          </div>
        </section>

        <footer className="landing-footer">
          <p>
            {uiText("landing_source")}{" "}
            <a href={uiText("landing_source_url")} data-testid="source-link">
              {uiText("landing_source_link")}
            </a>
          </p>
        </footer>
      </div>
    </main>
  );
}
