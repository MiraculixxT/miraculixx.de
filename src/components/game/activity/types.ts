// Mirrors ActivityProtocol.kt in miraculixx-api. Null fields are omitted on the wire
export type Task = "draw" | "explain" | "mime";
export type Phase = "lobby" | "choose" | "turn" | "review" | "end";

export type Mode = "ffa" | "vs";
export type Settings = { mode: Mode; draw: number; explain: number; mime: number; seconds: number };
/** avatar = Discord picture, drawn ones come as their own message. score is FFA only */
export type Player = { id: string; name: string; avatar: string; color: string; team?: number; online: boolean; draw: number; explain: number; mime: number; score: number };
/** player = who guessed it first, FFA only */
export type WordResult = { word: string; ok: boolean; player?: string };
export type Turn = { player: string; team: number; task?: Task; endsAt?: number; word?: string; tabu?: string[]; results: WordResult[] };

export type LobbyView = {
  code: string;
  you: string;
  host: string;
  phase: Phase;
  now: number;
  settings: Settings;
  players: Player[];
  scores: number[];
  turn?: Turn;
  turnNumber: number;
  totalTurns: number;
};

/** Canvas ops in 800×600 board pixels. l = stroke segment, f = flood fill, c = clear */
export type DrawOp = { k: "l"; c: string; w: number; p: number[] } | { k: "f"; x: number; y: number; c: string } | { k: "c" };

export type ServerMessage =
  | { t: "state"; state: LobbyView }
  | { t: "avatar"; id: string; data: string }
  | { t: "draw"; op: DrawOp }
  | { t: "ops"; ops: DrawOp[] }
  | { t: "error"; message: string };

export type ClientMessage =
  | { t: "team"; team: number }
  | { t: "avatar"; data: string }
  | ({ t: "settings" } & Settings)
  | { t: "start" }
  | { t: "choose"; task: Task }
  | { t: "result"; ok: boolean; player?: string }
  | { t: "draw"; op: DrawOp }
  | { t: "review"; index: number; ok: boolean; player?: string }
  | { t: "next" }
  | { t: "reset" };

export const TEAMS = [
  { name: "Koralle", color: "#ff5a6e", light: "#ff8a9a" },
  { name: "Ozean", color: "#4d8bff", light: "#8db3ff" },
];

export const MODES: Record<Mode, { name: string; text: string }> = {
  vs: { name: "Team-Duell", text: "Zwei Teams raten abwechselnd, die Gegner sehen das Wort. Ab 4 Spielern." },
  ffa: { name: "Jeder gegen Jeden", text: "Einer spielt vor, alle anderen raten um die Wette. Ab 3 Spielern." },
};

export const PALETTE = [
  { label: "Schwarz", hex: "#1d1b3a" }, { label: "Weiß", hex: "#ffffff" }, { label: "Rot", hex: "#ff3b5c" },
  { label: "Orange", hex: "#ff8a3d" }, { label: "Gelb", hex: "#ffc83d" }, { label: "Grün", hex: "#2fd47f" },
  { label: "Hellblau", hex: "#4fc3ff" }, { label: "Blau", hex: "#4d6bff" }, { label: "Lila", hex: "#a46bff" },
  { label: "Braun", hex: "#8d5a3b" },
];

export const SIZES = [{ label: "Klein", w: 4 }, { label: "Mittel", w: 10 }, { label: "Groß", w: 22 }];
export const ERASER_SCALE = 2.5;

/** For the team, in FFA for the active player */
export const points = (results: WordResult[]) => results.reduce((sum, r) => sum + (r.ok ? 2 : -1), 0);
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "±0");
