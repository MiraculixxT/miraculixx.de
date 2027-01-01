"use client";

import { useState } from "react";
import { Avatar } from "../activity/Avatar";
import { Button, Logo, Pill } from "../ui";
import { Bot } from "./Art";
import { CATEGORIES, MODELS, colorOf, type Category, type LobbyView, type Send } from "./types";

const MORAL: Category[] = ["trolley", "ethics", "ai"];
const COUNTS = [5, 10, 20];

/** Same checks as ThisOrThatLobby on the server */
function startProblem(state: LobbyView) {
  if (state.players.filter((p) => p.online).length < 2) return "Noch 1 Spieler fehlt";
  if (!state.ready[state.category]) return "Hier fehlen noch die Antworten der Modelle";
  return null;
}

export default function Lobby({ state, send }: { state: LobbyView; send: Send }) {
  const host = state.you === state.host;
  const problem = startProblem(state);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/game/thisorthat/${state.code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const row = (key: string, on: boolean, tint: string, name: string, info: string, pick: () => void) => (
    <button key={key} type="button" disabled={!host} aria-pressed={on} onClick={pick} className={`flex min-h-12 items-center justify-between gap-3 rounded-2xl px-4 text-left font-bold transition ${on ? `${tint} text-show-bg` : "bg-show-high text-show-text enabled:hover:brightness-125"}`}>
      <span>{name}</span><span className="shrink-0 text-sm font-semibold">{info}</span>
    </button>
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-5 py-7 md:px-12">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <Logo name="THIS OR THAT" tag="LOBBY" />
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-show-panel/90 py-2 pl-5 pr-2 backdrop-blur-sm">
          <span className="text-sm text-show-muted">Code</span>
          <span className="font-unbounded text-2xl font-bold tracking-[0.3em] text-show-gold">{state.code}</span>
          <Button variant="light" onClick={copy}>{copied ? "Kopiert!" : "Einladungslink kopieren"}</Button>
        </div>
      </header>

      <section className="fx-enter flex flex-wrap items-center justify-between gap-5">
        <h1 className="font-unbounded text-3xl font-extrabold md:text-4xl">Was würde die KI sagen?</h1>
        <div className="flex gap-4">
          {MODELS.map((m) => <div key={m.id} className="flex flex-col items-center gap-1 text-sm font-semibold"><Bot id={m.id} className="tt-bot-lobby" />{m.name}</div>)}
        </div>
      </section>

      <div className="fx-enter grid gap-5 md:grid-cols-2" style={{ animationDelay: "80ms" }}>
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-show-panel/90">
          <div className="grid h-16 grid-cols-2 items-center bg-[linear-gradient(90deg,#ff5a6e_50%,#4d8bff_50%)] px-6 font-unbounded text-2xl font-extrabold text-show-bg"><span>A</span><span className="text-right">B</span></div>
          <div className="flex flex-col gap-2 p-5 md:p-6">
            <h2 className="font-unbounded text-lg font-bold">Moral</h2>
            <p className="mb-2 text-[15px] leading-relaxed text-show-muted">Tippt, was jedes Modell gewählt hat. Die Fragen einer Kategorie kommen der Reihe nach.</p>
            {MORAL.map((c) => row(c, state.category === c, "bg-[#ff8a98]", CATEGORIES[c], `${state.ready[c]} Fragen`, () => send({ t: "pick", category: c })))}
          </div>
        </section>
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-show-panel/90">
          <div className="grid h-16 grid-cols-2 items-center bg-[linear-gradient(90deg,#ffc83d_50%,#a46bff_50%)] px-6 font-unbounded text-2xl font-extrabold text-show-bg"><span>0</span><span className="text-right">100</span></div>
          <div className="flex flex-col gap-2 p-5 md:p-6">
            <h2 className="font-unbounded text-lg font-bold">Slider</h2>
            <p className="mb-2 text-[15px] leading-relaxed text-show-muted">Schätzt den gemeinsamen Durchschnitt aller Modelle. Haustiere, Essen, Wohnen und mehr, komplett gemischt.</p>
            {COUNTS.map((n) => row(`${n}`, state.category === "slider" && state.count === n, "bg-show-gold", `${Math.min(n, state.ready.slider)} Fragen`, "zufällig", () => {
              send({ t: "count", count: n });
              send({ t: "pick", category: "slider" });
            }))}
          </div>
        </section>
      </div>

      <section className="fx-enter grid gap-3 sm:grid-cols-2 lg:grid-cols-4" style={{ animationDelay: "160ms" }}>
        {state.players.map((p) => (
          <div key={p.id} className="fx-pop flex items-center gap-3 rounded-2xl bg-show-panel/90 px-4 py-2.5">
            <Avatar player={{ ...p, color: colorOf(state, p.id) }} src={p.avatar} size={40} />
            <span className="min-w-0 flex-1 truncate font-semibold">{p.name}{p.id === state.you && <span className="ml-2 text-sm font-normal text-show-muted">(du)</span>}</span>
            {!p.online && <span className="text-xs text-show-muted">offline</span>}
            {p.id === state.host && <Pill className="bg-show-gold text-show-bg">HOST</Pill>}
          </div>
        ))}
      </section>

      <section className="flex flex-col items-center pb-20 md:pb-0">
        {host
          ? <Button variant="gold" disabled={!!problem} onClick={() => send({ t: "start" })} className="w-full max-w-md rounded-2xl py-4 font-unbounded text-base">{problem ?? `${CATEGORIES[state.category]} starten`}</Button>
          : <p className="w-full max-w-md rounded-2xl bg-show-panel/90 py-4 text-center font-semibold">{problem ?? "Warte auf den Host…"}</p>}
      </section>
    </main>
  );
}
