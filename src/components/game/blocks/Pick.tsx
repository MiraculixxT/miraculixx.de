"use client";

import { useDeferredValue, useMemo, useState, type FormEvent } from "react";
import { Button } from "../ui";
import { Avatar } from "../activity/Avatar";
import { TEAMS } from "../activity/types";
import BlockIcon from "./BlockIcon";
import { BLOCK, BLOCKS, me, myGroup, playerOf, type ClientMessage, type Group, type LobbyView } from "./types";

export default function PickView({ state, send }: { state: LobbyView; send: (m: ClientMessage) => void }) {
  const group = myGroup(state);
  if (group?.matched) return <Finished state={state} group={group} />;
  return (
    <div className="flex flex-1 flex-wrap gap-6">
      {state.pick ? <Locked state={state} /> : <Picker key={state.round} state={state} send={send} />}
      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
        <Progress state={state} />
        {group && <History state={state} group={group} />}
      </aside>
    </div>
  );
}

function Picker({ state, send }: { state: LobbyView; send: (m: ClientMessage) => void }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const used = useMemo(() => new Set(state.used), [state.used]);
  const deferred = useDeferredValue(query.trim().toLowerCase());
  const results = useMemo(() => (deferred ? BLOCKS.filter((b) => b.search.includes(deferred)) : BLOCKS), [deferred]);
  const block = selected ? BLOCK.get(selected) : undefined;

  const lock = () => selected && !used.has(selected) && send({ t: "pick", block: selected });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (selected) return lock();
    const first = results.find((b) => !used.has(b.id));
    if (first) setSelected(first.id);
  };

  return (
    <section className="flex min-w-0 flex-[999_1_620px] flex-col gap-4">
      <div className="flex flex-wrap items-stretch gap-4">
        <form onSubmit={submit} className="flex min-w-[240px] flex-1 flex-col gap-2">
          <label htmlFor="block-search" className="text-sm font-semibold text-show-muted">Block suchen, Deutsch oder Englisch</label>
          <input
            id="block-search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="z.B. Werkbank, crafting table…"
            autoComplete="off"
            className="rounded-2xl border border-white/10 bg-show-panel/90 px-5 py-4 text-lg text-show-text outline-none backdrop-blur-sm focus:border-show-gold"
          />
          <span className="text-xs text-show-muted">{results.length} {results.length === 1 ? "Block" : "Blöcke"} · Enter wählt den ersten Treffer, nochmal Enter legt fest</span>
        </form>
        <div className={`flex min-w-[260px] flex-1 items-center gap-4 rounded-3xl border p-4 transition ${block ? "border-show-gold/60 bg-show-panel/90" : "border-dashed border-white/15"}`}>
          {block ? (
            <>
              <BlockIcon key={block.id} id={block.id} size={64} className="fx-pop" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-unbounded text-lg font-bold">{block.de}</div>
                <div className="truncate text-sm text-show-muted">{block.en}</div>
              </div>
              <Button variant="gold" onClick={lock} className="font-unbounded">Festlegen</Button>
            </>
          ) : <p className="flex-1 text-center text-show-muted">Wähle deinen Block</p>}
        </div>
      </div>
      <div className="grid max-h-[58vh] grid-cols-[repeat(auto-fill,minmax(60px,1fr))] gap-1.5 overflow-y-auto rounded-3xl border border-white/10 bg-show-panel/90 p-3 backdrop-blur-sm">
        {results.map((b) => {
          const isUsed = used.has(b.id);
          return (
            <button
              key={b.id}
              type="button"
              title={`${b.de} · ${b.en}${isUsed ? " (schon gewählt)" : ""}`}
              disabled={isUsed}
              onClick={() => setSelected(b.id)}
              className={`grid aspect-square place-items-center rounded-xl transition ${selected === b.id ? "bg-show-gold/25 ring-2 ring-show-gold" : "enabled:hover:bg-show-high"} disabled:cursor-not-allowed disabled:opacity-20 disabled:grayscale`}
            >
              <BlockIcon id={b.id} size={48} />
            </button>
          );
        })}
        {results.length === 0 && <p className="col-span-full py-10 text-center text-show-muted">Kein Block gefunden</p>}
      </div>
    </section>
  );
}

function Locked({ state }: { state: LobbyView }) {
  const block = BLOCK.get(state.pick!)!;
  return (
    <section className="flex flex-[999_1_620px] flex-col items-center justify-center gap-5 text-center">
      <div className="fx-pop rounded-[28px] border border-show-gold/50 bg-show-panel/90 p-8 backdrop-blur-sm">
        <BlockIcon id={block.id} size={128} className="fx-float" />
      </div>
      <p className="text-sm font-bold tracking-[0.2em] text-show-gold">DEIN BLOCK IST GESETZT</p>
      <h1 className="font-unbounded text-3xl font-extrabold md:text-4xl">{block.de}</h1>
      <p className="text-show-muted">Psst. Warte, bis alle gewählt haben…</p>
    </section>
  );
}

/** Who still has to pick. The opposing team only shows a count */
function Progress({ state }: { state: LobbyView }) {
  const self = me(state);
  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-show-panel/90 p-5 backdrop-blur-sm">
      {state.groups.map((g) => {
        const members = g.players.map((id) => playerOf(state, id)!).filter(Boolean);
        const done = members.filter((p) => p.picked).length;
        const own = g.players.includes(self.id);
        const title = g.team === undefined ? "Alle" : `Team ${TEAMS[g.team].name}`;
        return (
          <div key={g.team ?? "all"} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="font-unbounded text-sm font-bold" style={g.team !== undefined ? { color: TEAMS[g.team].light } : undefined}>{title}</h2>
              <span className="text-sm text-show-muted">{g.matched ? `Match in Runde ${g.matched}` : `${done}/${members.length} gewählt`}</span>
            </div>
            {(own || g.team === undefined) && !g.matched && (
              <div className="flex flex-wrap gap-2.5">
                {members.map((p) => (
                  <span key={p.id} className={`relative transition ${p.picked ? "" : "opacity-60"}`}>
                    <Avatar player={p} size={40} />
                    {p.picked && <span className="fx-pop absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-show-green text-xs font-bold text-show-bg">✓</span>}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Earlier rounds of the own group, newest first: the only hint towards a common block */
export function History({ state, group, limit }: { state: LobbyView; group: Group; limit?: number }) {
  const rounds = (group.rounds ?? []).map((r, i) => ({ r, n: i + 1 })).reverse().slice(0, limit);
  return (
    <div className="flex min-h-0 flex-col gap-2 rounded-3xl border border-white/10 bg-show-panel/90 p-5 backdrop-blur-sm">
      <h2 className="font-unbounded text-sm font-bold">Bisherige Runden</h2>
      {rounds.length === 0 && <p className="text-sm text-show-muted">Erste Runde. Wählt einfach drauflos!</p>}
      <div className="flex max-h-[42vh] flex-col overflow-y-auto">
        {rounds.map(({ r, n }) => (
          <div key={n} className="flex items-center gap-3 border-t border-white/10 py-2 first:border-t-0">
            <span className="w-7 shrink-0 font-unbounded text-xs font-bold text-show-muted">R{n}</span>
            <div className="flex flex-wrap gap-2">
              {group.players.map((id) => {
                const p = playerOf(state, id);
                return (
                  <span key={id} className="flex items-center rounded-xl p-1" style={{ boxShadow: `inset 0 0 0 2px ${p?.color ?? "#fff"}` }} title={`${p?.name}: ${r[id] ? BLOCK.get(r[id])?.de : "keine Wahl"}`}>
                    {r[id] ? <BlockIcon id={r[id]} size={32} /> : <span className="grid h-8 w-8 place-items-center text-show-muted">?</span>}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Finished({ state, group }: { state: LobbyView; group: Group }) {
  const block = group.rounds?.[group.matched! - 1]?.[state.you];
  const others = state.groups.filter((g) => g !== group);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
      {block && <BlockIcon id={block} size={128} className="fx-float" />}
      <p className="text-sm font-bold tracking-[0.2em] text-show-green">MATCH IN RUNDE {group.matched}</p>
      <h1 className="font-unbounded text-3xl font-extrabold md:text-4xl">Ihr seid fertig!</h1>
      {others.map((g) => (
        <p key={g.team} className="text-show-muted">
          Team <b style={{ color: TEAMS[g.team ?? 0].light }}>{TEAMS[g.team ?? 0].name}</b> sucht noch… {g.players.filter((id) => playerOf(state, id)?.picked).length}/{g.players.length} gewählt
        </p>
      ))}
    </div>
  );
}
