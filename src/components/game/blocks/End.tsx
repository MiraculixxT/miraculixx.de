"use client";

import { Button } from "../ui";
import { Avatar } from "../activity/Avatar";
import { TEAMS } from "../activity/types";
import BlockIcon from "./BlockIcon";
import { BLOCK, playerOf, type ClientMessage, type Group, type LobbyView } from "./types";

/** Fewer rounds wins, a group without a match loses */
function winner(groups: Group[]) {
  const score = (g: Group) => g.matched ?? Infinity;
  const [a, b] = groups;
  if (!b) return a.matched ? 0 : null;
  if (score(a) === score(b)) return null;
  return score(a) < score(b) ? 0 : 1;
}

export default function EndView({ state, send }: { state: LobbyView; send: (m: ClientMessage) => void }) {
  const win = winner(state.groups);
  const vs = state.mode === "vs";
  let title;
  if (!vs) title = win === 0 ? <>Gematcht in <span className="text-show-green">{state.groups[0].matched}</span> {state.groups[0].matched === 1 ? "Runde" : "Runden"}!</> : "Kein Match. Schade!";
  else if (win === null) title = state.groups.some((g) => g.matched) ? "Unentschieden!" : "Kein Team hat gematcht";
  else title = <>Team <span style={{ color: TEAMS[win].color }}>{TEAMS[win].name}</span> gewinnt!</>;

  return (
    <div className="flex flex-1 flex-col items-center gap-8 text-center">
      <p className="text-sm font-bold tracking-[0.2em] text-show-gold">FINALE</p>
      <h1 className="fx-pop font-unbounded text-4xl font-extrabold md:text-6xl">{title}</h1>
      <div className="flex w-full flex-wrap justify-center gap-5">
        {state.groups.map((g, i) => <GroupCard key={g.team ?? "all"} state={state} group={g} winner={vs && win === i} delay={300 + i * 150} />)}
      </div>
      {state.you === state.host ? (
        <Button variant="gold" onClick={() => send({ t: "reset" })} className="rounded-2xl px-10 py-4 font-unbounded text-base">Zurück in die Lobby</Button>
      ) : <p className="text-show-muted">Der Host kann eine neue Runde starten.</p>}
    </div>
  );
}

/** The whole way to the common block, every round of every member */
function GroupCard({ state, group, winner, delay }: { state: LobbyView; group: Group; winner: boolean; delay: number }) {
  const team = group.team !== undefined ? TEAMS[group.team] : null;
  const rounds = group.rounds ?? [];
  const final = group.matched ? Object.values(rounds[group.matched - 1] ?? {})[0] : undefined;
  return (
    <div className={`fx-enter flex min-w-0 max-w-full flex-col items-center gap-4 rounded-3xl border bg-show-panel/90 p-6 backdrop-blur-sm ${winner ? "fx-winner border-show-gold" : "border-white/10"}`} style={{ animationDelay: `${delay}ms` }}>
      {team && <span className="font-unbounded text-xl font-bold" style={{ color: team.color }}>Team {team.name}</span>}
      {final ? (
        <div className="flex items-center gap-4">
          <BlockIcon id={final} size={96} className="fx-float" />
          <div className="text-left">
            <div className="font-unbounded text-xl font-bold">{BLOCK.get(final)?.de}</div>
            <div className="text-sm text-show-muted">nach {group.matched} {group.matched === 1 ? "Runde" : "Runden"}</div>
          </div>
        </div>
      ) : <span className="text-show-muted">Kein Match nach {rounds.length} Runden</span>}
      <div className="max-h-[48vh] max-w-full overflow-auto">
        <table className="border-separate border-spacing-1.5">
          <thead>
            <tr>
              <th />
              {group.players.map((id) => {
                const p = playerOf(state, id);
                return <th key={id} className="px-1">{p && <Avatar player={p} size={32} />}</th>;
              })}
            </tr>
          </thead>
          <tbody>
            {rounds.map((r, i) => (
              <tr key={i} className="fx-enter" style={{ animationDelay: `${delay + 200 + i * 60}ms` }}>
                <td className="pr-2 font-unbounded text-xs font-bold text-show-muted">R{i + 1}</td>
                {group.players.map((id) => (
                  <td key={id} className={`rounded-lg p-1 ${group.matched === i + 1 ? "bg-show-green/20" : ""}`} title={r[id] ? BLOCK.get(r[id])?.de : "Keine Wahl"}>
                    {r[id] ? <BlockIcon id={r[id]} size={32} /> : <span className="grid h-8 w-8 place-items-center text-show-muted">?</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
