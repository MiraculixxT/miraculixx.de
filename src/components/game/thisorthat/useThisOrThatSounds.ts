"use client";

import { useEffect, useRef } from "react";
import { playSfx, preloadSfx, startMusic, useClockSfx } from "../activity/sound";
import { me, type LobbyView } from "./types";

const locked = (v: LobbyView) => v.players.filter((p) => p.locked).length;

/** Every client plays the effects from state changes */
export function useThisOrThatSounds(state: LobbyView | null, now: () => number) {
  const prev = useRef<LobbyView | null>(null);

  useEffect(() => {
    preloadSfx();
    return startMusic();
  }, []);

  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (!state || !p) return;
    const slider = state.category === "slider";
    if (state.phase === "guess" && (p.phase !== "guess" || p.index !== state.index)) playSfx(p.phase === "lobby" ? "start_round" : "select");
    else if (state.phase === "reveal" && p.phase === "guess") playSfx(slider ? "poker/hint_reveal" : "start_round");
    else if (state.phase === "reveal" && state.step > p.step) {
      const model = state.models[state.step - 1];
      if (slider) playSfx("plop");
      else playSfx(me(state).choices?.[model] === state.answers[model]?.choice ? "correct" : "wrong");
    } else if (state.phase === "end" && p.phase !== "end") playSfx("finish");
    else if (state.phase === "guess" && locked(state) > locked(p)) playSfx("poker/locked_in");
    else if (state.phase === "lobby" && state.players.length > p.players.length) playSfx("plop");
  }, [state]);

  useClockSfx("clock", state && !me(state).locked ? state.endsAt : undefined, now);
}
