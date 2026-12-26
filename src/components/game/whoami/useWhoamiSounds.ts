"use client";

import { useEffect, useRef } from "react";
import { playSfx, playSfxLater, preloadSfx, startAmbience, startMusic, useClockSfx } from "../activity/sound";
import { playerOf, type LobbyView } from "./types";

const count = (v: LobbyView, key: "written" | "solved") => v.players.filter((p) => p[key]).length;

/** Every client plays the effects from state changes, the camp adds the fire and the finale */
export function useWhoamiSounds(state: LobbyView | null, now: () => number) {
  const prev = useRef<LobbyView | null>(null);

  useEffect(() => {
    preloadSfx("whoami");
    const stops = [startMusic(), startAmbience("whoami/night_loop")];
    return () => stops.forEach((stop) => stop());
  }, []);

  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (!state || !p) return;
    const mine = state.phase === "play" && state.turn === state.you;
    if (state.phase !== p.phase) {
      if (state.phase === "write") playSfx("whoami/fire_ignite");
      if (state.phase === "play") playSfx("whoami/label_slap");
      if (state.phase === "eaten") playSfx("whoami/grab");
      if (mine) playSfxLater("whoami/your_turn", 700);
    } else if (state.players.length > p.players.length) playSfx("whoami/join");
    else if (state.phase === "write" && count(state, "written") > count(p, "written")) playSfx("whoami/write_done");
    else if (state.phase === "play" && count(state, "solved") > count(p, "solved")) {
      playSfx("whoami/correct");
      playSfxLater("whoami/marshmallow", 1000);
      if (count(state, "solved") === state.players.length - 1) playSfxLater("whoami/last_one", 2200);
      else if (mine) playSfxLater("whoami/your_turn", 2200);
    } else if (state.turn !== p.turn) playSfx(mine ? "whoami/your_turn" : "whoami/turn_next");
  }, [state]);

  const writing = state?.phase === "write" && !playerOf(state, state.you)!.written;
  useClockSfx("whoami/clock", writing ? state.endsAt : undefined, now);
}
