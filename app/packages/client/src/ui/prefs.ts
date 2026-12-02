/** Player preferences kept in this browser. */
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

/** Which view of a tool manual: only the required task's options, or also those of the optional tasks. */
export type ManualLevel = "basic" | "advanced";
export const MANUAL_LEVEL_KEY = "ttt.manualLevel";

export function loadManualLevel(): ManualLevel {
  try {
    if (localStorage.getItem(MANUAL_LEVEL_KEY) === "advanced") return "advanced";
  } catch {
    /* storage unavailable */
  }
  return "basic";
}

export function saveManualLevel(level: ManualLevel): void {
  try {
    localStorage.setItem(MANUAL_LEVEL_KEY, level);
  } catch {
    /* storage unavailable */
  }
}
