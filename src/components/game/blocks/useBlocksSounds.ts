"use client";

import { useEffect, useRef } from "react";
import { setStageFast } from "../fx";
import { playSfx, preloadSfx, startMusic } from "../activity/sound";
import type { LobbyView } from "./types";

const CLOCK_AT = 10_000;

/** State driven effects, the reveal plays its own */
export function useBlocksSounds(state: LobbyView | null, now: () => number) {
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
    if (state.phase !== p.phase) {
      if (state.phase === "pick") playSfx("start_round");
      if (state.phase === "end") playSfx("finish");
    }
    if (state.phase === "lobby" && p.phase === "lobby") {
      if (state.players.length > p.players.length) playSfx("plop");
      const teams = (v: LobbyView) => `${v.mode}|${v.players.map((x) => `${x.id}:${x.team}`).join()}`;
      if (teams(state) !== teams(p)) playSfx("click");
    }
    if (state.phase === "pick" && p.phase === "pick" && state.round === p.round) {
      if (state.pick && !p.pick) playSfx("select");
      else if (state.players.filter((x) => x.picked).length > p.players.filter((x) => x.picked).length) playSfx("click");
    }
  }, [state]);

  // Last 10 seconds: short clock once per round (skipped when joining later than that) and a faster stage
  const endsAt = state?.phase === "pick" ? state.endsAt : undefined;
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
