import { loadContent } from "@ttt/content";
import { partsBefore, t, type Guide, type Manual, type MicroscopeScene, type Room, type Sequence, type Speaker, type Station, type TerminalConsole } from "@ttt/shared";

export const CONTENT = loadContent();

const byId = <T extends { id: string }>(xs: T[]) => new Map(xs.map((x) => [x.id, x]));
export const ROOMS: Map<string, Room> = byId(CONTENT.rooms);
export const STATIONS: Map<string, Station> = byId(CONTENT.stations);
export const SEQUENCES: Map<string, Sequence> = byId(CONTENT.sequences);
export const SPEAKERS: Map<string, Speaker> = byId(CONTENT.speakers);
export const SCENES: Map<string, MicroscopeScene> = byId(CONTENT.microscope);
export const CONSOLES: Map<string, TerminalConsole> = byId(CONTENT.terminal);
export const MANUALS: Map<string, Manual> = byId(CONTENT.manuals);
export const GUIDES: Map<string, Guide> = byId(CONTENT.guides);

/** Fill the `{name}` placeholders of a content text. */
export function fill(text: string, vars: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in vars ? String(vars[key]) : whole));
}

/** A short text of the interface (ui.yaml), with its `{name}` placeholders filled. */
export function uiText(id: string, vars: Record<string, string | number> = {}): string {
  const text = CONTENT.ui[id];
  if (text === undefined) throw new Error(`ui.yaml has no text "${id}"`);
  return fill(t(text), vars);
}

/** The stations that share a sequence: the character who explains and the computer with the work (either can be missing). */
export function stationsOf(sequenceId: string): { talk?: Station; work?: Station; all: Station[] } {
  const all = CONTENT.stations.filter((st) => st.sequence === sequenceId);
  return { talk: all.find((st) => st.part === "talk"), work: all.find((st) => st.part === "work"), all };
}

/** The parts a jump to a checkpoint's station records as done: the talk that must come first (`after`; Dr. Vega's, before the tubes). */
export function partsBeforeCheckpoint(checkpoint: string): string[] {
  const seq = CONTENT.sequences.find((s) => s.completes === checkpoint);
  return seq ? partsBefore(seq, SEQUENCES) : [];
}
