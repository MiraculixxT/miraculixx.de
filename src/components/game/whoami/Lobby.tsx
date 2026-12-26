"use client";

import { useState } from "react";
import { Button, Logo, Pill } from "../ui";
import { Avatar } from "../activity/Avatar";
import type { LobbyView, Send } from "./types";

const STEPS = [
  ["Schreiben", "Jeder bekommt zufällig einen Mitspieler und 120 Sekunden, um sich für ihn eine Figur oder Person auszudenken."],
  ["Ankleben", "Alle Zettel landen auf der Stirn. Du siehst jeden, nur deinen eigenen nicht."],
  ["Fragen", "Wer dran ist, stellt laut Ja-Nein-Fragen. Bei einem Nein gibt der Host weiter."],
  ["Überleben", "Wer es errät, röstet Marshmallows. Wer als Letzter übrig bleibt, wird geholt."],
];

export default function Lobby({ state, send }: { state: LobbyView; send: Send }) {
  const online = state.players.filter((p) => p.online).length;
  const problem = online < 2 ? "Noch 1 Spieler fehlt" : null;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/game/whoami/${state.code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-5 py-7 md:px-12">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <Logo name="WER BIN ICH?" tag="LOBBY" />
        <div className="wb-box flex items-center gap-3 py-2 pl-5 pr-2">
          <span className="text-sm text-white/70">Code</span>
          <span className="wb-display text-3xl tracking-[0.3em] text-[#ffd08a]">{state.code}</span>
          <Button variant="light" onClick={copy}>{copied ? "Kopiert!" : "Einladungslink kopieren"}</Button>
        </div>
      </header>

      <section className="fx-enter grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([title, text], i) => (
          <div key={title} className="wb-paper p-5" style={{ rotate: `${[-1.2, 0.8, -0.6, 1.3][i]}deg` }}>
            <h2 className="wb-hand text-3xl">{title}</h2>
            <p className="mt-1 text-sm font-semibold leading-relaxed">{text}</p>
          </div>
        ))}
      </section>

      <section className="fx-enter wb-box p-5" style={{ animationDelay: "80ms" }}>
        <h2 className="wb-display mb-3 text-2xl">{state.players.length} von 8 Plätzen am Feuer besetzt</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.players.map((p) => (
            <div key={p.id} className="fx-pop flex items-center gap-3 rounded-2xl bg-black/30 px-4 py-2.5">
              <Avatar player={{ ...p, color: "#a8713f" }} src={p.avatar} size={44} />
              <span className="flex-1 truncate font-semibold">{p.name}{p.id === state.you && <span className="ml-2 text-sm font-normal text-white/70">(du)</span>}</span>
              {!p.online && <span className="text-xs text-white/70">offline</span>}
              {p.id === state.host && <Pill className="bg-show-gold text-show-bg">HOST</Pill>}
            </div>
          ))}
        </div>
      </section>

      <section className="fx-enter flex flex-col items-center" style={{ animationDelay: "160ms" }}>
        {state.you === state.host ? (
          <button type="button" disabled={!!problem} onClick={() => send({ t: "start" })} className="wb-btn wb-gold w-full max-w-md text-lg">
            {problem ?? `Feuer anzünden · ${online} Spieler`}
          </button>
        ) : <p className="wb-box w-full max-w-md py-4 text-center font-semibold">{problem ?? "Warte auf den Host…"}</p>}
      </section>
    </main>
  );
}
