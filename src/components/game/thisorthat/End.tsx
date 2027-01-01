"use client";

import { Avatar } from "../activity/Avatar";
import { Button, Logo } from "../ui";
import { Bot } from "./Art";
import { CATEGORIES, MODELS, colorOf, type LobbyView, type Send } from "./types";

export default function EndView({ state, send }: { state: LobbyView; send: Send }) {
  const ranking = [...state.players].sort((x, y) => y.score - x.score);
  const best = ranking[0].score;
  const winners = ranking.filter((p) => p.score === best);
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-7 px-5 py-7 text-center">
      <header className="self-start"><Logo name="THIS OR THAT" tag={CATEGORIES[state.category]} /></header>
      <div className="flex gap-2">{MODELS.map((m, i) => <span key={m.id} className="fx-float" style={{ animationDelay: `${i * -0.7}s` }}><Bot id={m.id} className="tt-bot-lobby" /></span>)}</div>
      <h1 className="fx-pop font-unbounded text-3xl font-extrabold md:text-5xl">{winners.length > 1 ? "Gleichstand!" : `${winners[0].name} kennt die KI am besten`}</h1>
      <ol className="flex w-full flex-col gap-2 rounded-3xl border border-white/10 bg-show-panel/90 p-4 text-left">
        {ranking.map((p) => (
          <li key={p.id} className={`flex items-center gap-4 rounded-2xl px-4 py-2.5 ${p.score === best ? "bg-show-gold/20" : "bg-show-bg/60"}`}>
            <span className="w-9 font-unbounded text-xl font-bold text-show-gold">{ranking.findIndex((x) => x.score === p.score) + 1}.</span>
            <Avatar player={{ ...p, color: colorOf(state, p.id) }} src={p.avatar} size={40} />
            <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
            <span className="font-unbounded font-bold">{p.score}</span>
          </li>
        ))}
      </ol>
      {state.you === state.host
        ? <Button variant="gold" onClick={() => send({ t: "reset" })} className="rounded-2xl px-10 py-4 font-unbounded text-base">Zurück in die Lobby</Button>
        : <p className="text-show-muted">Der Host kann ein neues Spiel starten.</p>}
    </main>
  );
}
