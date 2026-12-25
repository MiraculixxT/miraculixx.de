"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { fmt, fmtAnswer, me, playerOf, withUnit, type LobbyView, type Options, type Question, type Send } from "./types";

export default function Controls({ state, send, left, openResult }: { state: LobbyView; send: Send; left: number | null; openResult: () => void }) {
  const self = me(state);
  const q = state.question!;
  let content: ReactNode;

  if (state.phase === "result") {
    content = (
      <div className="pk-row">
        <button type="button" onClick={openResult} className="pk-btn">Ergebnis anzeigen</button>
        {state.you === state.host
          ? <button type="button" onClick={() => send({ t: "next" })} className="pk-btn pk-gold">Weiter</button>
          : <p>Der Host startet die nächste Runde.</p>}
      </div>
    );
  } else if (self.out) content = <p>Du hast keine Chips mehr und schaust zu.</p>;
  else if (state.phase === "answer") {
    content = self.answer === undefined
      ? <AnswerForm key={state.round} question={q} send={send} />
      : <p>Deine Antwort: <b>{withUnit(q, self.answer)}</b><br />Warte auf die anderen…</p>;
  } else if (self.folded) content = <p>{self.answered ? "Du bist in dieser Runde ausgestiegen." : "Keine Antwort, du setzt diese Runde aus."}</p>;
  else if (state.options) content = <BetForm key={`${state.round}-${state.stage}-${state.currentBet}`} state={state} options={state.options} send={send} />;
  else content = <p>{state.turn ? <><b>{playerOf(state, state.turn)?.name}</b> ist am Zug…</> : "Gleich wird aufgedeckt…"}</p>;

  return (
    <section className={`pk-controls ${state.options ? "pk-my-turn" : ""}`}>
      {left !== null && (
        <div className={`pk-time ${left <= 10 ? "pk-low" : ""}`} role="timer" aria-label={`Noch ${left} Sekunden`}>
          <span style={{ width: `${(left / state.seconds) * 100}%` }} />
        </div>
      )}
      {content}
    </section>
  );
}

const compact = new Intl.NumberFormat("de-DE", { notation: "compact", compactDisplay: "long", maximumFractionDigits: 2 });

function AnswerForm({ question, send }: { question: Question; send: Send }) {
  const [digits, setDigits] = useState("");
  const value = Number(digits);
  const label = question.year ? "Deine Jahreszahl" : `Deine Schätzung${question.unit ? ` in ${question.unit}` : ""}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (digits) send({ t: "answer", value });
  };

  return (
    <form onSubmit={submit} className="pk-row">
      <label className="pk-input">
        <small>{label}{value >= 1_000_000 && ` · ${compact.format(value)}`}</small>
        <input
          autoFocus
          inputMode="numeric"
          autoComplete="off"
          placeholder={question.year ? "z. B. 1900" : "Ganze Zahl"}
          value={digits && fmtAnswer(question, value)}
          // Only whole numbers: dots are separators, everything behind a comma is dropped
          onChange={(e) => setDigits(e.target.value.split(",")[0].replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 15))}
        />
      </label>
      <button type="submit" disabled={!digits} className="pk-btn pk-gold">Einloggen</button>
    </form>
  );
}

function BetForm({ state, options, send }: { state: LobbyView; options: Options; send: Send }) {
  const { toCall, minRaise: min, maxRaise: max } = options;
  const [to, setTo] = useState(min ?? 0);
  const callText = toCall === 0 ? "Check" : `${toCall === me(state).stack ? "All-in" : "Call"} ${fmt(toCall)}`;
  const fold = <button type="button" onClick={() => send({ t: "fold" })} className="pk-btn pk-red">Fold</button>;
  const call = <button type="button" onClick={() => send({ t: "call" })} className="pk-btn pk-green">{callText}</button>;
  if (min === undefined || max === undefined) return <div className="pk-row">{fold}{call}</div>;

  const set = (value: number) => {
    const rounded = Math.round(value / state.smallBlind) * state.smallBlind;
    setTo(value >= max ? max : Math.min(max, Math.max(min, rounded)));
  };
  const pot = (share: number) => state.currentBet + share * (state.pot + toCall);
  return (
    <>
      {min < max && (
        <div className="pk-row pk-slide">
          <button type="button" onClick={() => set(min)}>Min</button>
          <button type="button" onClick={() => set(pot(0.5))}>½ Pot</button>
          <button type="button" onClick={() => set(pot(1))}>Pot</button>
          <input type="range" min={min} max={max} value={to} onChange={(e) => set(Number(e.target.value))} aria-label="Höhe des Einsatzes" aria-valuetext={fmt(to)} />
          <button type="button" onClick={() => set(max)}>Max</button>
        </div>
      )}
      <div className="pk-row">
        {fold}
        {call}
        <button type="button" onClick={() => send({ t: "raise", to })} className="pk-btn pk-gold">{to === max ? "All-in" : state.currentBet === 0 ? "Bet" : "Raise auf"} {fmt(to)}</button>
      </div>
    </>
  );
}
