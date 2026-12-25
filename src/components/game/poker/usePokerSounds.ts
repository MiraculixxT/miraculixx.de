"use client";

import { useEffect, useRef } from "react";
import { playSfx, preloadSfx, startMusic, type Sfx } from "../activity/sound";
import { me, type Action, type LobbyView } from "./types";

const CLOCK_AT = 10_000;
const ACTION_SFX: Record<Action, Sfx> = { fold: "wrong", check: "click", call: "plop", bet: "plop", raise: "plop", allin: "correct" };

const answered = (v: LobbyView) => v.players.filter((p) => p.answered).length;
const move = (v: LobbyView) => JSON.stringify([v.last, v.turn, v.stage]);

/** Every client plays the effects from state changes */
export function usePokerSounds(state: LobbyView | null, now: () => number) {
  const prev = useRef<LobbyView | null>(null);
  const clockFor = useRef<number | null>(null);

  useEffect(() => {
    preloadSfx();
    return startMusic();
  }, []);

  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (!state || !p) return;
    if (state.phase === "lobby" && state.players.length > p.players.length) playSfx("plop");
    if (state.phase === "answer" && state.round !== p.round) playSfx("start_round");
    if (state.phase === "answer" && p.phase === "answer" && answered(state) > answered(p)) playSfx("click");
    if (state.phase !== p.phase && (state.phase === "result" || state.phase === "end")) playSfx("finish");
    if (state.last && p.turn && move(state) !== move(p)) playSfx(ACTION_SFX[state.last.action]);
    if (state.phase === "bet" && state.stage > p.stage) playSfx("correct2");
    if (state.phase === "bet" && state.turn === state.you && p.turn !== state.you) playSfx("select");
  }, [state]);

  // Last 10 seconds of the player's own answer or turn
  const own = !!state && (state.phase === "answer" ? !me(state).answered && !me(state).out : state.turn === state.you);
  const endsAt = own ? state?.endsAt : undefined;
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => {
      const left = endsAt - now();
      if (left > CLOCK_AT || clockFor.current === endsAt) return;
      clockFor.current = endsAt;
      if (left > CLOCK_AT - 1500) playSfx("clock");
    }, 200);
    return () => clearInterval(id);
  }, [endsAt, now]);
}
