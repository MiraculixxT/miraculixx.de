"use client";

import { useState } from "react";
import { Button, Logo, Pill } from "../ui";
import { Avatar } from "../activity/Avatar";
import { TEAMS } from "../activity/types";
import BlockIcon from "./BlockIcon";
import { MODES, me, type ClientMessage, type LobbyView, type Mode, type Player } from "./types";

const TEASER = ["grass_block", "tnt", "diamond_block", "crafting_table", "oak_log", "glowstone"];

/** Same checks as BlocksLobby.startProblem on the server */
function startProblem(state: LobbyView) {
  const online = state.players.filter((p) => p.online);
  if (online.length < 2) return "Noch 1 Spieler fehlt";
  if (state.mode === "vs" && [0, 1].some((t) => online.filter((p) => p.team === t).length < 2)) return "Jedes Team braucht mindestens 2 Spieler";
  return null;
}

export default function Lobby({ state, send }: { state: LobbyView; send: (m: ClientMessage) => void }) {
  const self = me(state);
  const isHost = state.you === state.host;
  const problem = startProblem(state);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/game/blocks/${state.code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-5 py-7 md:px-12">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <Logo name="BLOCK MATCH" tag="LOBBY" />
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-show-panel/90 py-2 pl-5 pr-2 backdrop-blur-sm">
          <span className="text-sm text-show-muted">Code</span>
          <span className="font-unbounded text-2xl font-bold tracking-[0.3em] text-show-gold">{state.code}</span>
          <Button variant="light" onClick={copy}>{copied ? "Kopiert!" : "Einladungslink kopieren"}</Button>
        </div>
      </header>

      <section className="fx-enter flex flex-col items-center gap-4 text-center">
        <div className="flex gap-3">
          {TEASER.map((id, i) => <BlockIcon key={id} id={id} size={64} className="fx-float" style={{ animationDelay: `${i * -0.55}s` }} />)}
        </div>
        <p className="max-w-2xl text-show-muted">
          Jeder wählt heimlich einen Minecraft-Block. Dann wird aufgedeckt, und ihr versucht euch Runde für Runde auf denselben Block zu einigen.
          Kein Reden, kein Block zweimal, {state.seconds} Sekunden pro Runde, höchstens {state.maxRounds} Runden.
        </p>
      </section>

      <section className="fx-enter grid gap-3 md:grid-cols-2" style={{ animationDelay: "80ms" }}>
        {(Object.keys(MODES) as Mode[]).map((m) => {
          const active = state.mode === m;
          return (
            <button
              key={m}
              type="button"
              disabled={!isHost}
              onClick={() => send({ t: "mode", mode: m })}
              className={`rounded-3xl border p-5 text-left transition ${active ? "border-show-gold bg-show-gold/10" : "border-white/10 bg-show-panel/90 enabled:hover:border-white/30"} disabled:cursor-default`}
            >
              <span className={`font-unbounded text-lg font-bold ${active ? "text-show-gold" : ""}`}>{MODES[m].name}</span>
              <span className="mt-1 block text-sm text-show-muted">{MODES[m].text}</span>
            </button>
          );
        })}
      </section>

      {state.mode === "ffa" ? (
        <section className="fx-enter rounded-3xl border border-white/10 bg-show-panel/90 p-5 backdrop-blur-sm" style={{ animationDelay: "120ms" }}>
          <h2 className="mb-3 font-unbounded text-base font-bold">{state.players.length} Spieler</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {state.players.map((p) => <PlayerRow key={p.id} player={p} state={state} />)}
          </div>
        </section>
      ) : (
        <section className="fx-enter grid gap-5 md:grid-cols-2" style={{ animationDelay: "120ms" }}>
          {TEAMS.map((team, t) => {
            const members = state.players.filter((p) => p.team === t);
            return (
              <div key={team.name} className="overflow-hidden rounded-3xl border border-white/10 bg-show-panel/90 backdrop-blur-sm">
                <div className="h-1.5" style={{ background: team.color }} />
                <div className="flex flex-col gap-3 p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-unbounded text-xl font-bold" style={{ color: team.color }}>Team {team.name}</h2>
                    {self.team !== t && <Button variant="ghost" className="rounded-full py-2" onClick={() => send({ t: "team", team: t })}>Beitreten</Button>}
                  </div>
                  {members.length === 0 && <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-show-muted">Noch niemand hier</p>}
                  {members.map((p) => <PlayerRow key={p.id} player={p} state={state} />)}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section className="fx-enter flex flex-col items-center gap-3" style={{ animationDelay: "160ms" }}>
        {isHost ? (
          <Button variant="gold" disabled={!!problem} onClick={() => send({ t: "start" })} className="w-full max-w-md py-4 font-unbounded text-base">
            {problem ?? `Spiel starten · ${state.players.filter((p) => p.online).length} Spieler`}
          </Button>
        ) : (
          <p className="w-full max-w-md rounded-xl bg-show-raised py-4 text-center font-semibold">{problem ?? "Warte auf den Host…"}</p>
        )}
      </section>
    </main>
  );
}

function PlayerRow({ player, state }: { player: Player; state: LobbyView }) {
  return (
    <div className="fx-pop flex items-center gap-4 rounded-2xl bg-show-raised px-4 py-2.5 transition-colors hover:bg-show-high">
      <Avatar player={player} size={44} />
      <span className="flex-1 truncate text-lg font-semibold">{player.name}{player.id === state.you && <span className="ml-2 text-sm font-normal text-show-muted">(du)</span>}</span>
      {!player.online && <span className="text-xs text-show-muted">offline</span>}
      {player.id === state.host && <Pill className="bg-show-gold text-show-bg">HOST</Pill>}
    </div>
  );
}
