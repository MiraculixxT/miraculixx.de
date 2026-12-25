"use client";

import { Logo } from "../ui";
import { Avatar } from "../activity/Avatar";
import { fmt, playerOf, type LobbyView, type Send } from "./types";

export default function EndView({ state, send }: { state: LobbyView; send: Send }) {
  const ranking = state.ranking.map((id) => playerOf(state, id)!);
  const winner = ranking[0];
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-7 px-5 py-7 text-center">
      <header className="self-start"><Logo name="TRIVIA POKER" /></header>
      <p className="pk-kicker">Endstand nach {state.round} {state.round === 1 ? "Runde" : "Runden"}</p>
      <div className="fx-pop"><Avatar player={{ ...winner, color: "#f0c04c" }} src={winner.avatar} size={140} /></div>
      <h1 className="pk-display pk-glow text-6xl md:text-7xl">{winner.name} gewinnt!</h1>
      <ol className="pk-box flex w-full flex-col gap-2 p-4 text-left">
        {ranking.map((p, i) => (
          <li key={p.id} className={`fx-enter flex items-center gap-4 rounded-2xl px-4 py-2.5 ${i === 0 ? "bg-[#f0c04c]/20" : "bg-black/30"}`} style={{ animationDelay: `${200 + i * 100}ms` }}>
            <span className="pk-display w-8 text-2xl text-[#ffe08a]">{i + 1}.</span>
            <Avatar player={{ ...p, color: "#c9a24a" }} src={p.avatar} size={40} />
            <span className="flex-1 truncate font-semibold">{p.name}</span>
            <span className="text-sm text-white/70">{p.stack > 0 ? `${fmt(p.stack)} Chips` : "Pleite"}</span>
          </li>
        ))}
      </ol>
      {state.you === state.host
        ? <button type="button" onClick={() => send({ t: "reset" })} className="pk-btn pk-gold text-base">Zurück in die Lobby</button>
        : <p className="text-white/70">Der Host kann ein neues Spiel starten.</p>}
    </main>
  );
}
