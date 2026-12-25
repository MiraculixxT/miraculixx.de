// Mirrors PokerProtocol.kt in miraculixx-api. Null fields are omitted on the wire
export type Phase = "lobby" | "answer" | "bet" | "result" | "end";
export type Action = "fold" | "check" | "call" | "bet" | "raise" | "allin";

/** bet = this betting round, total = whole round. answer is missing for opponents until the round is over */
export type Player = {
  id: string;
  name: string;
  avatar: string;
  online: boolean;
  stack: number;
  bet: number;
  total: number;
  folded: boolean;
  out: boolean;
  answered: boolean;
  answer?: number;
  action?: Action;
};
export type Question = { text: string; unit?: string; year: boolean; hints: string[]; answer?: number };
export type Options = { toCall: number; minRaise?: number; maxRaise?: number };

/** stage 0 = no hint, 1 and 2 = hints, 3 = correct answer revealed */
export type LobbyView = {
  code: string;
  you: string;
  host: string;
  phase: Phase;
  now: number;
  round: number;
  stage: number;
  startStack: number;
  smallBlind: number;
  bigBlind: number;
  blindsIn: number;
  dealer?: string;
  small?: string;
  big?: string;
  turn?: string;
  endsAt?: number;
  seconds: number;
  pot: number;
  currentBet: number;
  question?: Question;
  players: Player[];
  last?: { player: string; action: Action; amount: number };
  options?: Options;
  result?: { showdown: boolean; won: Record<string, number> };
  ranking: string[];
};

export type ServerMessage = { t: "state"; state: LobbyView } | { t: "error"; message: string };

export type ClientMessage =
  | { t: "start" }
  | { t: "answer"; value: number }
  | { t: "fold" }
  | { t: "call" }
  | { t: "raise"; to: number }
  | { t: "next" }
  | { t: "finish" }
  | { t: "reset" };

export type Send = (m: ClientMessage) => void;

export const ACTIONS: Record<Action, string> = { fold: "Fold", check: "Check", call: "Call", bet: "Bet", raise: "Raise auf", allin: "All-in" };

export const me = (state: LobbyView) => state.players.find((p) => p.id === state.you)!;
export const playerOf = (state: LobbyView, id?: string) => state.players.find((p) => p.id === id);

export const fmt = (n: number) => n.toLocaleString("de-DE");
/** Years have no thousands separator */
export const fmtAnswer = (q: Question, n: number) => (q.year ? String(n) : fmt(n));
export const withUnit = (q: Question, n: number) => `${fmtAnswer(q, n)}${q.unit ? ` ${q.unit}` : ""}`;
export const distance = (q: Question, p: Player) => (q.answer === undefined || p.answer === undefined ? undefined : Math.abs(p.answer - q.answer));
