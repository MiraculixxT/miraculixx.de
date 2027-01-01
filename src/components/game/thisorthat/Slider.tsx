"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Avatar } from "../activity/Avatar";
import { Bot, Cart } from "./Art";
import { Board, DockAction, useAutoSubmit } from "./Board";
import { colorOf, lean, me, modelsOf, spread, type LobbyView, type Send } from "./types";

const TICKS = Array.from({ length: 21 }, (_, i) => i * 5);

/** Width of the 0 to 100 scale and the free space next to it, in px */
function useScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 940, margin: 170 });
  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() => setSize({ width: el.offsetWidth, margin: el.offsetLeft }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, ...size };
}

export default function Slider({ state, send, now }: { state: LobbyView; send: Send; now: () => number }) {
  const { a, b, text, topic } = state.question!;
  const self = me(state);
  const models = modelsOf(state);
  const open = state.phase === "reveal";
  const split = open && state.step > 0;
  const [draft, setDraft] = useState(50);
  const [touched, setTouched] = useState(false);
  const submit = useCallback(() => send({ t: "guess", value: draft }), [send, draft]);
  useAutoSubmit(state, now, !self.locked && touched ? submit : null);

  const { ref, width, margin } = useScale();
  const value = open ? state.average! : self.locked ? self.value ?? draft : draft;
  const apart = (at: number[], px: number) => {
    const half = px / 2;
    return spread(at, (px / width) * 100, ((half - margin) / width) * 100, ((width + margin - half) / width) * 100);
  };
  const values = models.map((m) => state.answers[m.id]?.value ?? 50);
  const spots = apart(values, width < 600 ? 62 : Math.max(84, width * 0.088));
  const tips = open ? state.players.filter((p) => p.value !== undefined) : [];
  const tipSpots = apart(tips.map((p) => p.value!), 62);

  const grow = (share: number) => ({ "--share": split ? 10 : share }) as CSSProperties;
  const own = self.value === undefined ? "Du hast nicht getippt." : `Du lagst ${Math.abs(self.value - value)} daneben: +${100 - Math.abs(self.value - value)} Punkte.`;
  let hint = "Schieb den Wagen auf den gemeinsamen Durchschnitt aller Modelle.";
  if (open) hint = own;
  else if (self.locked) hint = `Dein Tipp steht bei ${lean(value)} ${value === 50 ? "für beide" : (value < 50 ? a : b).title}.`;

  return (
    <Board state={state} now={now} className={`tt-slider ${split ? "tt-split" : ""}`} dock={<>
      <p className="tt-hint">{hint}</p>
      <DockAction state={state} send={send} hint={lean(value)} onLock={submit}
        next={!split ? "Einzelne Antworten" : state.index + 1 < state.total ? "Nächste Frage" : "Zum Ergebnis"} />
    </>}>
      <div className="tt-field">
        <div className="tt-pole-a" /><div className="tt-pole-b" />
        <h1 className="tt-question"><small>{topic}</small>{text}</h1>
        <div className="tt-shares">
          <div style={grow(100 - value)}><h2>{a.title}</h2><b>{100 - value} %</b></div>
          <div style={grow(value)}><h2>{b.title}</h2><b>{value} %</b></div>
        </div>
        <div className="tt-scene">
          <div className="tt-rope" />
          <div className="tt-rail" />
          <div ref={ref} className="tt-scale">
            {TICKS.map((t) => <i key={t} className={t % 50 === 0 ? "tt-tick-big" : t % 10 === 0 ? "tt-tick" : ""} style={{ left: `${t}%` }} />)}
            {models.map((m, i) => (
              <div key={m.id} className="tt-rider" style={{ left: split ? `${spots[i]}%` : `calc(${value}% + var(--u) * ${(i - (models.length - 1) / 2) * 5})` }}>
                {split && <span className="tt-answer fx-enter">{m.name}<b className={values[i] < 50 ? "text-show-gold" : "text-[#c9a6ff]"}>{lean(values[i])}</b></span>}
                <Bot id={m.id} />
              </div>
            ))}
            <div className="tt-cart-box" style={{ left: `${value}%` }}><Cart /></div>
            {split && (
              <svg className="tt-poles" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                {models.map((m, i) => <path key={m.id} d={`M${spots[i]} 0L${values[i]} 100`} vectorEffect="non-scaling-stroke" />)}
              </svg>
            )}
            {split && models.map((m, i) => <span key={m.id} className="tt-dot" style={{ left: `${values[i]}%` }} />)}
            {tips.map((p, i) => (
              <div key={p.id} className="tt-tip fx-pop" style={{ left: `${tipSpots[i]}%` }}>
                <Avatar player={{ ...p, color: colorOf(state, p.id) }} src={p.avatar} size={34} />
                <b>+{100 - Math.abs(p.value! - state.average!)}</b>
              </div>
            ))}
            {!open && !self.locked && (
              <input
                type="range"
                min={0}
                max={100}
                value={draft}
                onChange={(e) => { setDraft(Number(e.target.value)); setTouched(true); }}
                aria-label={`Durchschnitt aller Modelle zwischen ${a.title} und ${b.title}`}
                aria-valuetext={`${100 - draft} % ${a.title}, ${draft} % ${b.title}`}
              />
            )}
          </div>
        </div>
      </div>
    </Board>
  );
}
