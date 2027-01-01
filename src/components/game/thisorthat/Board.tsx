"use client";

import { useEffect, type ReactNode } from "react";
import { Avatar } from "../activity/Avatar";
import { useSecondsLeft } from "../activity/Round";
import { Logo } from "../ui";
import { CATEGORIES, colorOf, me, type LobbyView, type Send } from "./types";

/** Time to get an unfinished guess to the server before it closes the question */
const SUBMIT_BEFORE = 800;

/** Sends the current draft shortly before the time is up */
export function useAutoSubmit(state: LobbyView, now: () => number, submit: (() => void) | null) {
  const { endsAt } = state;
  useEffect(() => {
    if (!endsAt || !submit) return;
    const id = setTimeout(submit, Math.max(0, endsAt - now() - SUBMIT_BEFORE));
    return () => clearTimeout(id);
  }, [endsAt, now, submit]);
}

/** Header with the scores, the colored field and the dark dock below */
export function Board({ state, now, className, children, dock }: { state: LobbyView; now: () => number; className: string; children: ReactNode; dock: ReactNode }) {
  const left = useSecondsLeft(state.endsAt, now);
  return (
    <main className={`tt ${className} tt-${state.phase}`}>
      <header className="tt-head">
        <Logo name="THIS OR THAT" tag={CATEGORIES[state.category]} />
        <ul className="tt-players">
          {state.players.map((p) => (
            <li key={p.id} title={p.name} className={state.phase === "guess" && !p.locked ? "opacity-50" : ""}>
              <Avatar player={{ ...p, color: colorOf(state, p.id) }} src={p.avatar} size={34} />
              <span className="sr-only">{p.name}{state.phase === "guess" && (p.locked ? " ist fertig" : " überlegt noch")}</span>
              <b key={p.score} className="fx-bump">{p.score}</b>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-5 text-show-muted">
          <span>Frage {state.index + 1} von {state.total}</span>
          {left !== null && <span role="timer" className={`w-12 text-right font-unbounded text-xl font-bold ${left <= 10 ? "text-show-coral" : "text-show-gold"}`}>{left}</span>}
        </div>
      </header>
      {children}
      <section className="tt-dock">{dock}</section>
    </main>
  );
}

/** The button at the end of the dock: lock in, wait or the host's next step */
export function DockAction({ state, send, disabled, hint, onLock, next }: { state: LobbyView; send: Send; disabled?: boolean; hint: string; onLock: () => void; next: string }) {
  const host = state.you === state.host;
  const waiting = state.players.filter((p) => !p.locked && p.online).length;
  if (state.phase === "guess") {
    if (me(state).locked) return <p className="tt-action tt-wait">{waiting > 0 ? `Warte auf ${waiting} Spieler…` : "Gleich geht’s weiter…"}</p>;
    return <button type="button" className="tt-action" disabled={disabled} onClick={onLock}>Einloggen<small>{hint}</small></button>;
  }
  if (!host) return <p className="tt-action tt-wait">Der Host deckt auf…</p>;
  return (
    <div className="tt-host">
      <button type="button" className="tt-action" onClick={() => send({ t: "next", index: state.index, step: state.step })}>{next}</button>
      <button type="button" className="tt-finish" onClick={() => send({ t: "finish" })}>Spiel beenden</button>
    </div>
  );
}
