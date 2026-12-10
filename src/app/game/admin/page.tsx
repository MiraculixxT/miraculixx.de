"use client";

import { useEffect, useState, type FormEvent } from "react";
import { gameCall } from "@/components/game/api";
import { useGameAccess } from "@/components/game/GameGate";
import { Button, Logo, Panel } from "@/components/game/ui";

type Entry = { id: string; note?: string };
type Config = { whitelist?: Entry[] };

export default function GameAdminPage() {
  const { admin } = useGameAccess();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [saved, setSaved] = useState("");
  const [id, setId] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!admin) return;
    gameCall("game/admin/whitelist")
      .then((text) => {
        const list = (JSON.parse(text) as Config).whitelist ?? [];
        setEntries(list);
        setSaved(JSON.stringify(list));
      })
      .catch((e) => setMessage({ ok: false, text: (e as Error).message }));
  }, [admin]);

  if (!admin) return <main className="mx-auto w-full max-w-3xl p-8"><Panel title="Nur für Admins">Diese Seite kann nur Miraculixx öffnen.</Panel></main>;

  const validId = /^\d{15,20}$/.test(id.trim());
  const dirty = entries !== null && JSON.stringify(entries) !== saved;

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!validId || !entries) return;
    if (entries.some((x) => x.id === id.trim())) return setMessage({ ok: false, text: "Diese ID steht schon auf der Liste" });
    setEntries([...entries, { id: id.trim(), note: note.trim() }]);
    setId("");
    setNote("");
    setMessage(null);
  };

  const save = async () => {
    if (!entries) return;
    setBusy(true);
    try {
      const list = (JSON.parse(await gameCall("game/admin/whitelist", "PUT", { whitelist: entries })) as Config).whitelist ?? [];
      setEntries(list);
      setSaved(JSON.stringify(list));
      setMessage({ ok: true, text: `Gespeichert, ${list.length} Einträge` });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-8">
      <header className="flex items-center justify-between gap-4"><Logo tag="ADMIN" /></header>
      <Panel title="Gästeliste">
        <p>Discord-IDs, die /game nutzen dürfen. Admins haben immer Zugang.</p>
        <form onSubmit={add} className="mt-4 flex flex-wrap gap-3">
          <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-xs font-semibold text-show-muted">
            Discord-ID
            <input value={id} onChange={(e) => setId(e.target.value)} inputMode="numeric" placeholder="341998118574751745" className="rounded-xl border border-white/10 bg-show-bg px-3 py-3 text-sm text-show-text outline-none focus:border-show-gold" />
          </label>
          <label className="flex min-w-[160px] flex-1 flex-col gap-1 text-xs font-semibold text-show-muted">
            Notiz
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} placeholder="Name" className="rounded-xl border border-white/10 bg-show-bg px-3 py-3 text-sm text-show-text outline-none focus:border-show-gold" />
          </label>
          <Button type="submit" variant="light" disabled={!validId} className="self-end">Hinzufügen</Button>
        </form>
      </Panel>
      <Panel title={`${entries?.length ?? 0} freigeschaltet`}>
        {!entries ? <p>Lädt…</p> : entries.length === 0 ? <p>Noch niemand auf der Liste.</p> : (
          <ul className="flex flex-col">
            {entries.map((x) => (
              <li key={x.id} className="flex items-center gap-3 border-t border-white/10 py-3 first:border-t-0">
                <span className="flex-1 font-mono text-sm text-show-text">{x.id}</span>
                <span className="flex-1 truncate text-sm">{x.note}</span>
                <Button onClick={() => setEntries(entries.filter((o) => o.id !== x.id))} className="px-3 py-2 text-xs">Entfernen</Button>
              </li>
            ))}
          </ul>
        )}
        {message && <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-show-green/15 text-show-green" : "bg-show-coral/15 text-[#ff8a9a]"}`}>{message.text}</p>}
        <div className="mt-4 flex justify-end">
          <Button variant="gold" onClick={save} disabled={!dirty || busy}>{busy ? "Speichert…" : "Speichern"}</Button>
        </div>
      </Panel>
    </main>
  );
}
