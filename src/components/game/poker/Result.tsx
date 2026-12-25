"use client";

import { useEffect, useRef } from "react";
import { distance, fmt, fmtAnswer, withUnit, type LobbyView, type Player, type Send } from "./types";

/** Pot payout and every answer of the round, sorted by distance */
export default function ResultDialog({ state, send, close }: { state: LobbyView; send: Send; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  const q = state.question!;
  const { won, showdown } = state.result!;
  const order = (a: Player, b: Player) => (distance(q, a) ?? Infinity) - (distance(q, b) ?? Infinity) || 0;
  const played = state.players.filter((p) => !p.out);
  const winners = played.filter((p) => won[p.id]).sort(order);
  const rest = played.filter((p) => !won[p.id]).sort((a, b) => Number(a.folded) - Number(b.folded) || order(a, b));
  const over = played.filter((p) => p.stack > 0).length === 1;
  let title = showdown ? "Wir haben einen Sieger" : "Alle anderen sind raus";
  if (winners.length === 0) title = "Niemand hat geantwortet";
  if (winners.length > 1) title = "Der Pot wird geteilt";

  return (
    <dialog ref={dialog} onClose={close} className="pk-dialog" aria-labelledby="pk-result">
      <button type="button" onClick={close} className="pk-close" aria-label="Schließen">✕</button>
      <p className="pk-kicker">Runde {state.round} beendet</p>
      <h2 id="pk-result" className="pk-display">{title}</h2>
      <p className="pk-correct">{winners.length === 0 && "Alle Einsätze gehen zurück. "}Richtige Antwort: <b>{withUnit(q, q.answer!)}</b></p>
      <ul>
        {winners.map((p) => (
          <li key={p.id} className="pk-winner">
            <Face player={p} />
            <span><small>{showdown ? "Am nächsten dran" : "Als Einziger übrig"}</small><b className="pk-display">{p.name}</b><Guess state={state} player={p} /></span>
            <strong className="pk-amount">+{fmt(won[p.id])}</strong>
          </li>
        ))}
        {rest.map((p) => (
          <li key={p.id} className={p.folded ? "pk-folded" : ""}>
            <Face player={p} />
            <span><b>{p.name}</b><Guess state={state} player={p} /></span>
            <span className="pk-lost">{p.stack === 0 ? "Pleite" : p.folded && "Fold"}{p.total > 0 && winners.length > 0 && ` −${fmt(p.total)}`}</span>
          </li>
        ))}
      </ul>
      <div className="pk-row">
        <button type="button" onClick={close} className="pk-btn">Zurück zum Tisch</button>
        {state.you === state.host && (
          <>
            {!over && <button type="button" onClick={() => { if (window.confirm("Spiel jetzt beenden? Wer die meisten Chips hat, gewinnt.")) send({ t: "finish" }); }} className="pk-btn">Spiel beenden</button>}
            <button type="button" onClick={() => send({ t: "next" })} className="pk-btn pk-gold">{over ? "Zum Endstand" : "Nächste Runde"}</button>
          </>
        )}
      </div>
    </dialog>
  );
}

// eslint-disable-next-line @next/next/no-img-element
const Face = ({ player }: { player: Player }) => <img src={player.avatar} alt="" />;

function Guess({ state, player }: { state: LobbyView; player: Player }) {
  const q = state.question!;
  if (player.answer === undefined) return <em>Keine Antwort</em>;
  return <em>Tipp <strong>{fmtAnswer(q, player.answer)}</strong> · Δ {fmt(distance(q, player)!)}</em>;
}
