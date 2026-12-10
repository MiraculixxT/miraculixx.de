"use client";

import { useEffect, useRef } from "react";
import { emitFx, setStageFast } from "../fx";
import { playSfx, preloadSfx, startMusic } from "./sound";
import type { LobbyView } from "./types";

const CLOCK_AT = 10_000;

/** Every client plays the effects from state changes, so all players hear them at the same moment */
export function useGameSounds(state: LobbyView | null, now: () => number) {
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
    const turn = state.turn, before = p.turn;

    if (state.phase !== p.phase) {
      if (state.phase === "turn" || (state.phase === "choose" && p.phase === "lobby")) playSfx("start_round");
      if (state.phase === "review" || state.phase === "end") playSfx("finish");
    }
    if (state.phase === "choose" && state.turnNumber !== p.turnNumber && turn?.player === state.you) {
      setTimeout(() => playSfx("select"), p.phase === "lobby" ? 1200 : 0);
    }

    if (state.phase === "lobby" && p.phase === "lobby") {
      if (state.players.length > p.players.length) playSfx("plop");
      const teams = (v: LobbyView) => v.players.map((x) => `${x.id}:${x.team}`).join();
      if (teams(state) !== teams(p) || JSON.stringify(state.settings) !== JSON.stringify(p.settings)) playSfx("click");
    }

    if (state.phase === "turn" && p.phase === "turn" && turn && before && turn.results.length > before.results.length) {
      const ok = turn.results[turn.results.length - 1].ok;
      playSfx(ok ? "correct" : "wrong");
      emitFx(ok ? "ok" : "skip");
    }

    if (state.phase === "review" && p.phase === "review" && turn && before) {
      const changed = turn.results.findIndex((r, i) => before.results[i] && r.ok !== before.results[i].ok);
      if (changed >= 0) playSfx(turn.results[changed].ok ? "correct2" : "click");
    }
  }, [state]);

  // Last 10 seconds: short clock once per turn (skipped when joining later than that) and a faster stage
  const endsAt = state?.phase === "turn" ? state.turn?.endsAt : undefined;
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => {
      const left = endsAt - now();
      setStageFast(left <= CLOCK_AT && left > 0);
      if (left > CLOCK_AT || clockFor.current === endsAt) return;
      clockFor.current = endsAt;
      if (left > CLOCK_AT - 1500) playSfx("clock");
    }, 200);
    return () => {
      clearInterval(id);
      setStageFast(false);
    };
  }, [endsAt, now]);
}
