/** Player preferences kept in this browser (no imports: shared by the store, the crawl and the title screen). */
/** Characters per second (0 = instant). */
export const TEXT_SPEEDS = { slow: 26, normal: 50, fast: 100, instant: 0 } as const;
export type TextSpeed = keyof typeof TEXT_SPEEDS;

export const TEXT_SPEED_KEY = "ttt.textSpeed";

export function loadTextSpeed(reducedMotion: boolean): TextSpeed {
  try {
    const v = localStorage.getItem(TEXT_SPEED_KEY);
    if (v && v in TEXT_SPEEDS) return v as TextSpeed;
  } catch {
    /* storage unavailable */
  }
  return reducedMotion ? "instant" : "normal";
}

export function saveTextSpeed(v: TextSpeed): void {
  try {
    localStorage.setItem(TEXT_SPEED_KEY, v);
  } catch {
    /* storage unavailable */
  }
}

/** Illustrated guides: "simple" shows the idea; "advanced" adds detail pages and extra explanation. */
export type GuideLevel = "simple" | "advanced";
export const GUIDE_LEVEL_KEY = "ttt.guideLevel";

export function loadGuideLevel(): GuideLevel {
  try {
    if (localStorage.getItem(GUIDE_LEVEL_KEY) === "advanced") return "advanced";
  } catch {
    /* storage unavailable */
  }
  return "simple";
}

export function saveGuideLevel(v: GuideLevel): void {
  try {
    localStorage.setItem(GUIDE_LEVEL_KEY, v);
  } catch {
    /* storage unavailable */
  }
}
