"use client";

import Link from "next/link";
import { useGameAccess } from "@/components/game/GameGate";

export default function GameHub() {
  const { name, admin } = useGameAccess();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-5 py-10 md:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <span className="font-unbounded text-2xl font-extrabold">GAMES</span>
        <div className="flex items-center gap-4 text-sm text-show-muted">
          <span>Hallo {name}</span>
          {admin && <Link href="/game/admin" className="font-semibold text-show-gold hover:text-white">Gästeliste</Link>}
        </div>
      </header>
      <section className="fx-enter text-center">
        <p className="text-sm font-bold tracking-[0.2em] text-show-gold">HEUTE AUF DER BÜHNE</p>
        <h1 className="mt-3 font-unbounded text-4xl font-extrabold md:text-6xl">Spieleabend</h1>
      </section>
      <div className="fx-enter grid gap-5 md:grid-cols-2" style={{ animationDelay: "120ms" }}>
        <Link href="/game/activity" className="group rounded-3xl border border-white/10 bg-show-panel/90 p-6 transition hover:-translate-y-1 hover:border-show-gold/60">
          <div className="flex items-center justify-between">
            <span className="font-unbounded text-2xl font-extrabold">Activity</span>
            <span className="rounded-full bg-show-gold px-2.5 py-1 text-xs font-bold tracking-wider text-show-bg">FFA · 2 TEAMS</span>
          </div>
          <p className="mt-3 text-show-muted">Zeichnen, Tabu-Erklären und Pantomime im Team-Duell oder jeder gegen jeden. Ab 3 Spielern, live im Browser.</p>
          <span className="mt-5 inline-block font-semibold text-show-gold group-hover:text-white">Lobby öffnen →</span>
        </Link>
        <Link href="/game/blocks" className="group rounded-3xl border border-white/10 bg-show-panel/90 p-6 transition hover:-translate-y-1 hover:border-show-gold/60">
          <div className="flex items-center justify-between">
            <span className="font-unbounded text-2xl font-extrabold">Block Match</span>
            <span className="rounded-full bg-show-gold px-2.5 py-1 text-xs font-bold tracking-wider text-show-bg">FFA · 2 TEAMS</span>
          </div>
          <p className="mt-3 text-show-muted">Alle wählen heimlich einen Minecraft-Block, bis jeder denselben hat. Ab 2 Spielern, ohne Reden.</p>
          <span className="mt-5 inline-block font-semibold text-show-gold group-hover:text-white">Lobby öffnen →</span>
        </Link>
        <Link href="/game/poker" className="group rounded-3xl border border-white/10 bg-show-panel/90 p-6 transition hover:-translate-y-1 hover:border-show-gold/60">
          <div className="flex items-center justify-between">
            <span className="font-unbounded text-2xl font-extrabold">Trivia Poker</span>
            <span className="rounded-full bg-show-gold px-2.5 py-1 text-xs font-bold tracking-wider text-show-bg">FFA</span>
          </div>
          <p className="mt-3 text-show-muted">Unmögliche Schätzfragen, geheime Antworten und Poker um den Pot. 2 bis 8 Spieler, Bluffen erlaubt.</p>
          <span className="mt-5 inline-block font-semibold text-show-gold group-hover:text-white">Lobby öffnen →</span>
        </Link>
        <Link href="/game/whoami" className="group rounded-3xl border border-white/10 bg-show-panel/90 p-6 transition hover:-translate-y-1 hover:border-show-gold/60">
          <div className="flex items-center justify-between">
            <span className="font-unbounded text-2xl font-extrabold">Wer bin ich?</span>
            <span className="rounded-full bg-show-gold px-2.5 py-1 text-xs font-bold tracking-wider text-show-bg">FFA</span>
          </div>
          <p className="mt-3 text-show-muted">Zettel auf der Stirn und Fragen am Lagerfeuer. 2 bis 8 Spieler, der Letzte wird geholt.</p>
          <span className="mt-5 inline-block font-semibold text-show-gold group-hover:text-white">Lobby öffnen →</span>
        </Link>
        <Link href="/game/thisorthat" className="group rounded-3xl border border-white/10 bg-show-panel/90 p-6 transition hover:-translate-y-1 hover:border-show-gold/60">
          <div className="flex items-center justify-between">
            <span className="font-unbounded text-2xl font-extrabold">This or That</span>
            <span className="rounded-full bg-show-gold px-2.5 py-1 text-xs font-bold tracking-wider text-show-bg">FFA</span>
          </div>
          <p className="mt-3 text-show-muted">Trolley-Probleme und Geschmacksfragen: Was haben Claude, Gemini, GPT, Grok und Qwen geantwortet? 2 bis 8 Spieler.</p>
          <span className="mt-5 inline-block font-semibold text-show-gold group-hover:text-white">Lobby öffnen →</span>
        </Link>
      </div>
    </main>
  );
}
