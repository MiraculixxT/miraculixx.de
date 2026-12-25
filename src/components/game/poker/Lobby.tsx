"use client";

import { useState } from "react";
import { Button, Logo, Pill } from "../ui";
import { Avatar } from "../activity/Avatar";
import { Chip } from "./Table";
import { fmt, type LobbyView, type Send } from "./types";

const STEPS = [
  ["♣", "Schätzen", "Alle tippen heimlich eine Zahl zu einer Frage"],
  ["♦", "Setzen", "Dann wird gepokert: Check, Bet, Raise oder Fold"],
  ["♠", "Hinweise", "Nach jeder Setzrunde kommt ein Hinweis: erst ein grober, dann ein besserer, dann die Lösung."],
  ["♥", "Kassieren", "Nach der letzten Setzrunde gewinnt den Pot, wer noch dabei und am nächsten dran ist."],
];

export default function Lobby({ state, send }: { state: LobbyView; send: Send }) {
  const isHost = state.you === state.host;
  const online = state.players.filter((p) => p.online).length;
  const problem = online < 2 ? "Noch 1 Spieler fehlt" : null;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/game/poker/${state.code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-5 py-7 md:px-12">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <Logo name="TRIVIA POKER" tag="LOBBY" />
        <div className="pk-box flex items-center gap-3 py-2 pl-5 pr-2">
          <span className="text-sm text-white/60">Code</span>
          <span className="pk-display text-3xl tracking-[0.3em] text-[#ffe08a]">{state.code}</span>
          <Button variant="light" onClick={copy}>{copied ? "Kopiert!" : "Einladungslink kopieren"}</Button>
        </div>
      </header>

      <section className="fx-enter grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([suit, title, text]) => (
          <div key={title} className="pk-box p-5">
            <span className={`text-3xl ${"♦♥".includes(suit) ? "text-[#ff5a78]" : "text-[#d8d2bd]"}`} aria-hidden>{suit}{"\uFE0E"}</span>
            <h2 className="pk-display mt-1 text-2xl text-[#ffe08a]">{title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-white/70">{text}</p>
          </div>
        ))}
      </section>

      <section className="fx-enter pk-box p-5" style={{ animationDelay: "80ms" }}>
        <h2 className="pk-display mb-3 text-2xl">{state.players.length} von 8 Plätzen besetzt</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.players.map((p) => (
            <div key={p.id} className="fx-pop flex items-center gap-3 rounded-2xl bg-black/30 px-4 py-2.5">
              <Avatar player={{ ...p, color: "#c9a24a" }} src={p.avatar} size={44} />
              <span className="flex-1 truncate font-semibold">{p.name}{p.id === state.you && <span className="ml-2 text-sm font-normal text-white/60">(du)</span>}</span>
              {!p.online && <span className="text-xs text-white/60">offline</span>}
              {p.id === state.host && <Pill className="bg-show-gold text-show-bg">HOST</Pill>}
            </div>
          ))}
        </div>
      </section>

      <section className="fx-enter flex flex-col items-center gap-5" style={{ animationDelay: "160ms" }}>
        <div className="flex items-center gap-4 text-center text-sm text-white/70">
          <Chip color="#7a3fd1">25</Chip>
          <p>Jeder startet mit {fmt(state.startStack)} Chips. Die Blinds beginnen bei {state.smallBlind}/{state.bigBlind} und verdoppeln sich alle {state.blindsIn} Runden. Wer als Letzter Chips hat, gewinnt.</p>
          <Chip color="#c8203f">♠{"\uFE0E"}</Chip>
        </div>
        {isHost ? (
          <button type="button" disabled={!!problem} onClick={() => send({ t: "start" })} className="pk-btn pk-gold w-full max-w-md text-base">
            {problem ?? `Spiel starten · ${online} Spieler`}
          </button>
        ) : <p className="pk-box w-full max-w-md py-4 text-center font-semibold">{problem ?? "Warte auf den Host…"}</p>}
      </section>
    </main>
  );
}
