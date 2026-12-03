import { useAccount } from "../account";
import { uiText } from "../content";
import docking from "../assets/landing/docking.webp";
import lab from "../assets/landing/lab.webp";
import microscope from "../assets/landing/microscope.webp";
import terminal from "../assets/landing/terminal.webp";
import "./landing.css";

const previews = [
  { id: "lab", image: lab },
  { id: "microscope", image: microscope },
  { id: "terminal", image: terminal },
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
            <details className="landing-account-note" data-testid="account-data-notice">
              <summary>{uiText("account_data_title")}</summary>
              <p>{uiText("account_data_body")}</p>
              <p>{uiText("account_data_retention")}</p>
            </details>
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
      </div>
    </main>
  );
}
