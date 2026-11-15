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

/** Trainee avatar ids (see game/gfx/characters.ts AVATARS). */
export const AVATAR_IDS = ["player", "trainee0", "trainee1", "trainee2", "trainee3", "trainee4", "trainee5"] as const;
/** A ready-made look, or one made in the character editor: "custom-" + one base-36 digit per choice (game/gfx/characters.ts CUSTOM_FIELDS). */
export type AvatarId = (typeof AVATAR_IDS)[number] | `custom-${string}`;
export const AVATAR_KEY = "ttt.avatar";
/** The last look made in the editor, kept when a ready-made one is picked instead. */
export const CUSTOM_AVATAR_KEY = "ttt.avatarCustom";
const CUSTOM_AVATAR_RE = /^custom-[0-9a-z]{4,24}$/;

export function isAvatarId(v: unknown): v is AvatarId {
  return typeof v === "string" && ((AVATAR_IDS as readonly string[]).includes(v) || CUSTOM_AVATAR_RE.test(v));
}

export function loadAvatar(): AvatarId {
  try {
    const v = localStorage.getItem(AVATAR_KEY);
    if (isAvatarId(v)) return v;
  } catch {
    /* storage unavailable */
  }
  return "player";
}

export function loadCustomAvatar(): string | null {
  try {
    const v = localStorage.getItem(CUSTOM_AVATAR_KEY);
    if (v && CUSTOM_AVATAR_RE.test(v)) return v;
  } catch {
    /* storage unavailable */
  }
  return null;
}

export function saveAvatar(v: AvatarId): void {
  try {
    localStorage.setItem(AVATAR_KEY, v);
    if (v.startsWith("custom-")) localStorage.setItem(CUSTOM_AVATAR_KEY, v);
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

/** The player's team: a name and a colour, chosen on the title screen. */
export const TEAM_KEY = "ttt.team";
export function loadTeam(): { name: string; color: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem(TEAM_KEY) ?? "null") as { name?: unknown; color?: unknown } | null;
    if (v && typeof v.name === "string" && typeof v.color === "string" && /^#[0-9a-f]{6}$/i.test(v.color)) return { name: v.name, color: v.color };
  } catch {
    /* storage unavailable */
  }
  return null;
}
export function saveTeam(v: { name: string; color: string }): void {
  try {
    localStorage.setItem(TEAM_KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}

/** Interface font: the pixel font of the game, or a plain system font (easier for some readers). */
export type UiFont = "pixel" | "plain";
export const FONT_KEY = "ttt.font";

export function loadFont(): UiFont {
  try {
    if (localStorage.getItem(FONT_KEY) === "plain") return "plain";
  } catch {
    /* storage unavailable */
  }
  return "pixel";
}

/** Apply the font choice to the page (a class on <html>, read by styles.css). */
export function applyFont(v: UiFont): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("font-plain", v === "plain");
}

export function saveFont(v: UiFont): void {
  try {
    localStorage.setItem(FONT_KEY, v);
  } catch {
    /* storage unavailable */
  }
  applyFont(v);
}
