"use client";

import { useState } from "react";
import { Button, Logo } from "../ui";
import { AvatarEditor } from "./Avatar";
import { Plate } from "./Plate";
import { MODES, TEAMS, type ClientMessage, type LobbyView, type Mode, type Player, type Settings } from "./types";

type Rule = Exclude<keyof Settings, "mode">;
const RULES: { key: Rule; label: string; min: number; max: number; step: number; unit?: string }[] = [
  { key: "draw", label: "Zeichnen", min: 0, max: 5, step: 1 },
  { key: "explain", label: "Erklären", min: 0, max: 5, step: 1 },
  { key: "mime", label: "Pantomime", min: 0, max: 5, step: 1 },
  { key: "seconds", label: "Zeit pro Zug", min: 30, max: 180, step: 15, unit: "s" },
];

const perPlayerTasks = (s: Settings) => s.draw + s.explain + s.mime;

/** Same checks as ActivityLobby.startProblem on the server */
function startProblem(state: LobbyView) {
  const online = state.players.filter((p) => p.online);
  if (perPlayerTasks(state.settings) < 1) return "Wähle mindestens eine Aufgabe";
  const ffa = state.settings.mode === "ffa";
  const missing = (ffa ? 3 : 4) - online.length;
  if (missing > 0) return missing === 1 ? "Noch 1 Spieler fehlt" : `Noch ${missing} Spieler fehlen`;
  if (ffa) return null;
  if ([0, 1].some((t) => online.filter((p) => p.team === t).length < 2)) return "Jedes Team braucht mindestens 2 Spieler";
  return null;
}

export default function Lobby({ state, avatars, send }: { state: LobbyView; avatars: Record<string, string>; send: (m: ClientMessage) => void }) {
  const me = state.players.find((p) => p.id === state.you)!;
  const isHost = state.you === state.host;
  const problem = startProblem(state);
  const [copied, setCopied] = useState(false);
  const perPlayer = perPlayerTasks(state.settings);
  const ffa = state.settings.mode === "ffa";
  const plate = (p: Player) => <div key={p.id} className="fx-pop"><Plate player={p} drawing={avatars[p.id]} size={13} tag={p.id === state.host ? "Host" : undefined} you={p.id === state.you} /></div>;

  const copy = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/game/activity/${state.code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const change = (key: Rule, delta: number) => {
    const rule = RULES.find((r) => r.key === key)!;
    const value = Math.min(rule.max, Math.max(rule.min, state.settings[key] + delta * rule.step));
    send({ t: "settings", ...state.settings, [key]: value });
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-5 py-7 md:px-12">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <Logo tag="LOBBY" />
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-show-panel/90 py-2 pl-5 pr-2 backdrop-blur-sm">
          <span className="text-sm text-show-muted">Code</span>
          <span className="font-unbounded text-2xl font-bold tracking-[0.3em] text-show-gold">{state.code}</span>
          <Button variant="light" onClick={copy}>{copied ? "Kopiert!" : "Einladungslink kopieren"}</Button>
        </div>
      </header>

      <section className="fx-enter grid gap-5 md:grid-cols-2">
        {(Object.keys(MODES) as Mode[]).map((m) => {
          const active = ffa === (m === "ffa");
          return (
            <button
              key={m}
              type="button"
              aria-pressed={active}
              disabled={!isHost}
              onClick={() => send({ t: "settings", ...state.settings, mode: m })}
              className={`rounded-3xl border p-5 text-left transition ${active ? "border-show-gold bg-show-gold/10" : "border-white/10 bg-show-panel/90 enabled:hover:border-white/30"} disabled:cursor-default`}
            >
              <span className={`font-unbounded text-lg font-bold ${active ? "text-show-gold" : ""}`}>{MODES[m].name}</span>
              <span className="mt-1 block text-sm text-show-muted">{MODES[m].text}</span>
            </button>
          );
        })}
      </section>

      {ffa ? (
        <section className="fx-enter rounded-3xl border border-white/10 bg-show-panel/90 p-5 backdrop-blur-sm">
          <h2 className="mb-4 font-unbounded text-base font-bold">{state.players.length} Spieler</h2>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-6 pb-3">{state.players.map(plate)}</div>
        </section>
      ) : (
        <section className="fx-enter grid gap-5 md:grid-cols-2">
          {TEAMS.map((team, t) => {
            const members = state.players.filter((p) => p.team === t);
            return (
              <div key={team.name} className="overflow-hidden rounded-3xl border border-white/10 bg-show-panel/90 backdrop-blur-sm">
                <div className="h-1.5" style={{ background: team.color }} />
                <div className="flex flex-col gap-3 p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-unbounded text-xl font-bold" style={{ color: team.color }}>Team {team.name}</h2>
                    {me.team !== t && <Button variant="ghost" className="rounded-full py-2" onClick={() => send({ t: "team", team: t })}>Beitreten</Button>}
                  </div>
                  {members.length === 0 && <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-show-muted">Noch niemand hier</p>}
                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-6 pb-3">
                    {members.map(plate)}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section className="fx-enter grid gap-5 md:grid-cols-2" style={{ animationDelay: "120ms" }}>
        <div className="rounded-3xl border border-white/10 bg-show-panel/90 p-5 backdrop-blur-sm">
          <AvatarEditor color={me.color} initial={avatars[me.id]} onChange={(data) => send({ t: "avatar", data })} />
        </div>
        <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-show-panel/90 p-5 backdrop-blur-sm">
          <h2 className="font-unbounded text-base font-bold">Spielregeln {!isHost && <span className="font-inter text-sm font-medium text-show-muted">· stellt der Host ein</span>}</h2>
          <div className="grid grid-cols-2 gap-2.5">
            {RULES.map((r) => (
              <div key={r.key} className="flex flex-col gap-1.5 rounded-2xl bg-show-raised px-3 py-2.5">
                <span className="text-[13px] text-show-muted">{r.label}</span>
                <div className="flex items-center justify-between">
                  {isHost && <Stepper label={`${r.label} weniger`} onClick={() => change(r.key, -1)} disabled={state.settings[r.key] <= r.min}>−</Stepper>}
                  <span className="flex-1 text-center font-unbounded text-lg font-bold">{state.settings[r.key]}{r.unit}</span>
                  {isHost && <Stepper label={`${r.label} mehr`} onClick={() => change(r.key, 1)} disabled={state.settings[r.key] >= r.max}>+</Stepper>}
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm text-show-muted">Jeder spielt {perPlayer} {perPlayer === 1 ? "Aufgabe" : "Aufgaben"}, {ffa ? "Vorspielen +2, zuerst erraten +1" : "Richtig +2"}, Skip −1.</p>
          {isHost ? (
            <Button variant="gold" disabled={!!problem} onClick={() => send({ t: "start" })} className="py-4 font-unbounded text-base">
              {problem ?? `Show starten · ${state.players.filter((p) => p.online).length} Spieler`}
            </Button>
          ) : (
            <p className="rounded-xl bg-show-raised py-4 text-center font-semibold">{problem ?? "Warte auf den Host…"}</p>
          )}
        </div>
      </section>
    </main>
  );
}

function Stepper({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} disabled={disabled} className="h-8 w-8 rounded-lg bg-show-high text-lg transition hover:bg-show-gold hover:text-show-bg disabled:opacity-30 disabled:hover:bg-show-high disabled:hover:text-show-text">
      {children}
    </button>
  );
}
