"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { Banner, Logo, Panel, Pill } from "../ui";
import Boombox from "../activity/Boombox";
import { useSecondsLeft } from "../activity/Round";
import { TEAMS } from "../activity/types";
import Lobby from "./Lobby";
import PickView from "./Pick";
import RevealView from "./Reveal";
import EndView from "./End";
import { MODES, me, type LobbyView } from "./types";
import { useBlocks } from "./useBlocks";
import { useBlocksSounds } from "./useBlocksSounds";

export default function BlocksGame({ code }: { code: string }) {
  const { state, connection, notice, send, now } = useBlocks(code);
  useBlocksSounds(state, now);

  if (connection.kind === "closed") {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Panel title={connection.title}>
          <p>{connection.text}</p>
          <Link href="/game/blocks" className="mt-4 inline-block font-semibold text-show-gold hover:text-white">Zur Lobby-Auswahl →</Link>
        </Panel>
      </div>
    );
  }
  if (!state) return <div className="flex flex-1 items-center justify-center text-show-muted">Verbinde mit Lobby {code}…</div>;

  return (
    <>
      {connection.kind === "reconnecting" && <Banner className="bg-show-coral text-show-bg">Verbindung verloren, verbinde neu…</Banner>}
      {notice && <Banner className="bg-show-gold text-show-bg">{notice}</Banner>}
      <Boombox />
      {state.phase === "lobby" ? <Lobby state={state} send={send} /> : (
        <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-6 px-5 py-6 md:px-10">
          <Header state={state} now={now} />
          <div key={`${state.phase}-${state.round}`} className="fx-enter flex flex-1 flex-col">
            {state.phase === "pick" && <PickView state={state} send={send} />}
            {state.phase === "reveal" && <RevealView state={state} send={send} />}
            {state.phase === "end" && <EndView state={state} send={send} />}
          </div>
        </main>
      )}
    </>
  );
}

function Header({ state, now }: { state: LobbyView; now: () => number }) {
  const left = useSecondsLeft(state.phase === "pick" ? state.endsAt : undefined, now);
  const pct = left === null ? 0 : (left / state.seconds) * 100;
  const team = state.mode === "vs" ? TEAMS[me(state).team ?? 0] : null;
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <Logo name="BLOCK MATCH" />
      <div className={`flex items-center gap-4 rounded-full border border-white/10 bg-show-panel/90 p-1.5 pl-6 backdrop-blur-sm ${state.phase === "end" ? "pr-6 py-3" : "pr-1.5"}`}>
        <span className="font-unbounded text-sm font-bold">{state.phase === "end" ? "Finale" : `Runde ${state.round}/${state.maxRounds}`}</span>
        {state.phase !== "end" && <div className={`timer-ring grid h-16 w-16 place-items-center rounded-full ${left !== null && left <= 10 && left > 0 ? "fx-urgent" : ""}`} style={{ "--p": pct } as CSSProperties}>
          <div className={`grid h-[52px] w-[52px] place-items-center rounded-full bg-show-bg font-unbounded text-[15px] font-bold ${left !== null && left <= 10 ? "text-show-coral" : ""}`}>
            {left === null ? "–" : left}
          </div>
        </div>}
      </div>
      <div className="flex items-center gap-2">
        <Pill className="bg-show-raised text-show-text">{MODES[state.mode].name.toUpperCase()}</Pill>
        {team && <Pill className="text-show-bg" style={{ background: team.color }}>TEAM {team.name.toUpperCase()}</Pill>}
      </div>
    </header>
  );
}
