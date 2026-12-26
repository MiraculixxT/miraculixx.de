// Mirrors WhoamiProtocol.kt in miraculixx-api. Null fields are omitted on the wire
export type Phase = "lobby" | "write" | "play" | "eaten";

/** written = finished the label for someone else. The viewer's own label is missing until they got it right */
export type Player = { id: string; name: string; avatar: string; online: boolean; written: boolean; solved: boolean; label?: string };

/** target = who the viewer writes for, turn = in the eaten phase the player who was eaten */
export type LobbyView = {
  code: string;
  you: string;
  host: string;
  phase: Phase;
  now: number;
  round: number;
  seconds: number;
  endsAt?: number;
  target?: string;
  turn?: string;
  players: Player[];
};

export type ServerMessage = { t: "state"; state: LobbyView } | { t: "error"; message: string };

export type ClientMessage =
  | { t: "start" }
  | { t: "write"; text: string }
  | { t: "next"; player: string }
  | { t: "correct"; player: string }
  | { t: "end" };

export type Send = (m: ClientMessage) => void;

export const MAX_LABEL = 40;

export const playerOf = (state: LobbyView, id?: string) => state.players.find((p) => p.id === id);
