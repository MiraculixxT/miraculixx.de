"use client";

import { useEffect, useRef } from "react";
import { playSfxLater, preloadSfx, startMusic, useClockSfx, type Sfx } from "../activity/sound";
import { me, type Action, type LobbyView } from "./types";

const ACTION_SFX: Record<Action, Sfx> = { fold: "poker/fold", check: "poker/check", call: "poker/call", bet: "poker/raise", raise: "poker/raise", allin: "poker/allin" };

/** Drum roll of the correct answer: starts behind the last move, the answer shows up 1.6 s into it */
const ROLL_AT = 400;
export const ANSWER_AT = ROLL_AT + 1600;

const answered = (v: LobbyView) => v.players.filter((p) => p.answered).length;
const move = (v: LobbyView) => JSON.stringify([v.last, v.turn, v.stage]);

/** Every client plays the effects from state changes. One change can be a move, a reveal and the next turn at once, so they follow each other */
export function usePokerSounds(state: LobbyView | null, now: () => number) {
  const prev = useRef<LobbyView | null>(null);

  useEffect(() => {
    preloadSfx("poker");
    return startMusic();
  }, []);

  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (!state || !p) return;
    let delay = 0;
    const queue = (name: Sfx, length: number) => {
      playSfxLater(name, delay);
      delay += length;
    };

    if (state.phase === "lobby" && state.players.length > p.players.length) queue("plop", 0);
    if (state.phase === "answer" && p.phase !== "answer") {
      queue("poker/question", 900);
      if (state.round > 1 && state.bigBlind > p.bigBlind) queue("poker/blinds_up", 0);
    }
    if (state.phase === "answer" && p.phase === "answer" && answered(state) > answered(p)) queue("poker/locked_in", 0);
    if (state.last && p.turn && move(state) !== move(p)) queue(ACTION_SFX[state.last.action], ROLL_AT);
    if (state.phase === "bet" && state.stage > p.stage) {
      if (state.stage === 3) {
        delay = ROLL_AT;
        queue("poker/answer_reveal", 1800);
      } else queue("poker/hint_reveal", 500);
    }
    if (state.phase === "bet" && state.turn === state.you && p.turn !== state.you) queue("poker/your_turn", 0);
    if (state.phase === "result" && p.phase !== "result" && Object.keys(state.result!.won).length > 0) {
      queue("poker/pot_win", 2000);
      if (state.players.some((x) => !x.out && x.stack === 0)) queue("poker/bust", 0);
    }
    if (state.phase === "end" && p.phase !== "end") queue("poker/game_win", 0);
  }, [state]);

  const own = !!state && (state.phase === "answer" ? !me(state).answered && !me(state).out : state.turn === state.you);
  useClockSfx("poker/clock", own ? state.endsAt : undefined, now);
}
