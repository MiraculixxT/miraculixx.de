// Mirrors ThisOrThatProtocol.kt in miraculixx-api. Null fields are omitted on the wire
export type Phase = "lobby" | "guess" | "reveal" | "end";
export type Category = "trolley" | "ethics" | "ai" | "slider";
export type Choice = "A" | "B";
export type Model = "claude" | "gemini" | "gpt" | "grok" | "qwen";
export type Choices = Partial<Record<Model, Choice>>;

/** sprite and count = what stands on this side's track, only for trolley questions */
export type Side = { title: string; sub?: string; sprite?: string; count: number };
/** Slider questions: 0 = a, 100 = b */
export type Question = { id: string; category: Category; topic?: string; text: string; a: Side; b: Side };
export type Answer = { choice?: Choice; why?: string; value?: number };
/** choices and value of the others are only set during the reveal */
export type Player = { id: string; name: string; avatar: string; online: boolean; locked: boolean; score: number; choices?: Choices; value?: number };

/** models = who answered this question, in reveal order. step = revealed models of an A/B question, for the slider 0 = average and 1 = single models */
export type LobbyView = {
  code: string;
  you: string;
  host: string;
  phase: Phase;
  now: number;
  category: Category;
  count: number;
  ready: Record<Category, number>;
  index: number;
  total: number;
  endsAt?: number;
  question?: Question;
  models: Model[];
  step: number;
  average?: number;
  answers: Partial<Record<Model, Answer>>;
  players: Player[];
};

export type ServerMessage = { t: "state"; state: LobbyView } | { t: "error"; message: string };

export type ClientMessage =
  | { t: "pick"; category: Category }
  | { t: "count"; count: number }
  | { t: "start" }
  | { t: "guess"; choices: Choices }
  | { t: "guess"; value?: number }
  | { t: "next"; index: number; step: number }
  | { t: "finish" }
  | { t: "reset" };

export type Send = (m: ClientMessage) => void;

export const MODELS: { id: Model; name: string }[] = [
  { id: "claude", name: "Claude" },
  { id: "gemini", name: "Gemini" },
  { id: "gpt", name: "GPT" },
  { id: "grok", name: "Grok" },
  { id: "qwen", name: "Qwen" },
];
export const CATEGORIES: Record<Category, string> = { trolley: "Trolley-Probleme", ethics: "Allgemeine Ethik", ai: "KI & Rechenzentren", slider: "Slider" };

const COLORS = ["#ffc83d", "#4fdccb", "#ff9ecb", "#b9e36b", "#ff8a5c", "#9fc1ff", "#e3a8ff", "#f4f2ff"];
/** Players have no color of their own, their seat decides */
export const colorOf = (state: LobbyView, id: string) => COLORS[state.players.findIndex((p) => p.id === id) % COLORS.length];

export const modelsOf = (state: LobbyView) => MODELS.filter((m) => state.models.includes(m.id));
export const me = (state: LobbyView) => state.players.find((p) => p.id === state.you)!;
/** "72 %" towards the closer side */
export const lean = (value: number) => `${value < 50 ? 100 - value : value} %`;

/** Moves positions apart until they keep the gap, inside lo..hi and in the same order */
export function spread(at: number[], gap: number, lo: number, hi: number) {
  const order = at.map((_, i) => i).sort((a, b) => at[a] - at[b]);
  const x = order.map((i) => at[i]);
  for (let round = 0; round < 100; round++) {
    for (let i = 1; i < x.length; i++) {
      const push = (gap - (x[i] - x[i - 1])) / 2;
      if (push > 0) { x[i] += push; x[i - 1] -= push; }
    }
  }
  for (let i = 0; i < x.length; i++) x[i] = Math.max(x[i], lo + i * gap);
  for (let i = x.length - 1; i >= 0; i--) x[i] = Math.min(x[i], hi - (x.length - 1 - i) * gap);
  const result: number[] = [];
  order.forEach((i, k) => { result[i] = x[k]; });
  return result;
}
