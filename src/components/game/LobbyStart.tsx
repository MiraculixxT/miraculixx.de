"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { gameCall } from "./api";
import { Button, Logo, Panel } from "./ui";

/** Create or join a lobby of /game/<game> */
export default function LobbyStart({ game, name, kicker, title, host }: { game: string; name?: string; kicker: string; title: string; host: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const { code: created } = JSON.parse(await gameCall(`game/${game}/lobby`, "POST")) as { code: string };
      router.push(`/game/${game}/${created}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const join = (e: FormEvent) => {
    e.preventDefault();
    if (code.length === 4) router.push(`/game/${game}/${code}`);
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-5 py-8 md:px-8">
      <header><Logo name={name} /></header>
      <section className="fx-enter text-center">
        <p className="text-sm font-bold tracking-[0.2em] text-show-gold">{kicker}</p>
        <h1 className="mt-3 font-unbounded text-4xl font-extrabold md:text-6xl">{title}</h1>
      </section>
      <div className="fx-enter grid gap-5 md:grid-cols-2" style={{ animationDelay: "120ms" }}>
        <Panel title="Neue Lobby">
          <p>{host}</p>
          <Button variant="gold" onClick={create} disabled={busy} className="mt-5 w-full font-unbounded text-base">{busy ? "Erstellt…" : "Lobby erstellen"}</Button>
          {error && <p className="mt-3 text-sm text-[#ff8a9a]">{error}</p>}
        </Panel>
        <Panel title="Beitreten">
          <form onSubmit={join} className="flex flex-col gap-3">
            <label htmlFor="code">Code aus der Einladung</label>
            <input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4))}
              placeholder="K7QX"
              autoComplete="off"
              className="rounded-xl border border-white/10 bg-show-bg px-4 py-3 text-center font-unbounded text-2xl font-bold tracking-[0.4em] text-show-gold outline-none focus:border-show-gold"
            />
            <Button type="submit" variant="light" disabled={code.length !== 4}>Beitreten</Button>
          </form>
        </Panel>
      </div>
    </main>
  );
}
