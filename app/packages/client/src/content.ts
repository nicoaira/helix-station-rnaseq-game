import { loadContent } from "@ttt/content";
import type { BenchItem, Card, Guide, Manual, MicroscopeScene, Quiz, Room, Sequence, Speaker, Station, TerminalConsole } from "@ttt/shared";

export const CONTENT = loadContent();

const byId = <T extends { id: string }>(xs: T[]) => new Map(xs.map((x) => [x.id, x]));
export const ROOMS: Map<string, Room> = byId(CONTENT.rooms);
export const STATIONS: Map<string, Station> = byId(CONTENT.stations);
export const SEQUENCES: Map<string, Sequence> = byId(CONTENT.sequences);
export const CARDS: Map<string, Card> = byId(CONTENT.cards);
export const QUIZZES: Map<string, Quiz> = byId(CONTENT.quizzes);
export const SPEAKERS: Map<string, Speaker> = byId(CONTENT.speakers);
export const SCENES: Map<string, MicroscopeScene> = byId(CONTENT.microscope);
export const CONSOLES: Map<string, TerminalConsole> = byId(CONTENT.terminal);
export const MANUALS: Map<string, Manual> = byId(CONTENT.manuals);
export const GUIDES: Map<string, Guide> = byId(CONTENT.guides);
export const BENCH: Map<string, BenchItem> = byId(CONTENT.bench);
