"use client";

import { useCallback, useState, type CSSProperties } from "react";
import { Avatar } from "../activity/Avatar";
import { Bot, Switch, TrackObjects } from "./Art";
import { Board, DockAction, useAutoSubmit } from "./Board";
import { colorOf, me, modelsOf, type Choice, type Choices, type LobbyView, type Model, type Send } from "./types";

const SIDES: Choice[] = ["A", "B"];

export default function Moral({ state, send, now }: { state: LobbyView; send: Send; now: () => number }) {
  const { a, b, text } = state.question!;
  const self = me(state);
  const models = modelsOf(state);
  const open = state.phase === "reveal";
  const [draft, setDraft] = useState<Choices>({});
  const picks = self.locked || open ? self.choices ?? {} : draft;
  const picked = Object.keys(picks).length;
  const submit = useCallback(() => send({ t: "guess", choices: draft }), [send, draft]);
  useAutoSubmit(state, now, !self.locked && picked > 0 ? submit : null);

  const choiceOf = (id: Model) => (open ? state.answers[id]?.choice : picks[id]);
  const current = open && state.step > 0 ? models[state.step - 1] : null;
  const answer = current && state.answers[current.id];
  const upcoming = models[state.step];

  return (
    <Board state={state} now={now} className="tt-moral" dock={<>
      <div className="tt-cards" style={{ "--models": models.length } as CSSProperties}>
        {models.map((m) => {
          const truth = state.answers[m.id]?.choice;
          const right = state.players.filter((p) => truth && p.choices?.[m.id] === truth);
          return (
            <div key={m.id} className="tt-card">
              <div className="tt-card-name"><Bot id={m.id} /><b>{m.name}</b>{open && <span className={`tt-badge tt-is-${truth ?? "x"}`}>{truth ?? "?"}</span>}</div>
              {open ? (
                <div className="tt-right">
                  {!truth && <span>Dein Tipp: {picks[m.id] ?? "keiner"}</span>}
                  {truth && right.length === 0 && <span>Niemand richtig</span>}
                  {right.map((p) => <Avatar key={p.id} player={{ ...p, color: colorOf(state, p.id) }} src={p.avatar} size={24} />)}
                </div>
              ) : (
                <div className="tt-ab">
                  {SIDES.map((side) => (
                    <button
                      key={side}
                      type="button"
                      disabled={self.locked}
                      aria-pressed={picks[m.id] === side}
                      aria-label={`${m.name} wählt ${side}`}
                      onClick={() => setDraft({ ...draft, [m.id]: side })}
                      className={picks[m.id] === side ? `tt-is-${side}` : ""}
                    >{side}</button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <DockAction state={state} send={send} disabled={picked < models.length} hint={`${picked} von ${models.length} getippt`} onLock={submit}
        next={upcoming ? `${upcoming.name} aufdecken` : state.index + 1 < state.total ? "Nächste Frage" : "Zum Ergebnis"} />
    </>}>
      <div className="tt-field">
        <h1 className="tt-question">{text}</h1>
        <div className="tt-options">
          {[a, b].map((side, i) => (
            <div key={SIDES[i]}>
              <span className="tt-letter">{SIDES[i]}</span>
              <div><h2>{side.title}</h2>{side.sub && <p>{side.sub}</p>}</div>
            </div>
          ))}
        </div>
        <div className="tt-bubble-row" aria-live="polite">
          {current && answer && (
            <article key={current.id} className={`tt-bubble fx-pop ${answer.choice === "B" ? "tt-bubble-b" : ""}`}>
              <Bot id={current.id} />
              <div><h2>{current.name} sagt {answer.choice}</h2><p>{answer.why}</p></div>
            </article>
          )}
        </div>
        <div className="tt-scene">
          <Switch />
          <TrackObjects side={a} className="tt-on-a" />
          <TrackObjects side={b} className="tt-on-b" />
          {SIDES.map((side) => (
            <div key={side} className={`tt-riders tt-riders-${side}`}>
              {models.filter((m) => choiceOf(m.id) === side).map((m) => <Bot key={m.id} id={m.id} className="fx-pop" />)}
            </div>
          ))}
        </div>
      </div>
    </Board>
  );
}
